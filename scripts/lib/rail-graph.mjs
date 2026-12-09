import { haversineKm, nodeKey } from "./geo.mjs";

/**
 * @param {import("geojson").FeatureCollection} collection
 * @param {{ bridgeKm?: number }} [opts]
 */
export function buildRailGraph(collection, opts = {}) {
  /** @type {Map<string, { lng: number, lat: number, id: number }>} */
  const keyToNode = new Map();
  /** @type {{ u: number, v: number, dist: number, coords: [number, number][] }[]} */
  const edges = [];
  /** @type {Map<number, { lng: number, lat: number, neighbors: { id: number, dist: number, edgeIndex: number }[] }>} */
  const nodes = new Map();
  let nextId = 0;

  function getNodeId(lng, lat) {
    const key = nodeKey(lng, lat);
    let n = keyToNode.get(key);
    if (!n) {
      n = { lng, lat, id: nextId++ };
      keyToNode.set(key, n);
      nodes.set(n.id, { lng, lat, neighbors: [] });
    }
    return n.id;
  }

  function addEdge(a, b, coords) {
    const u = getNodeId(a[0], a[1]);
    const v = getNodeId(b[0], b[1]);
    if (u === v) return;
    const dist = haversineKm(a, b);
    const edgeIndex = edges.length;
    edges.push({ u, v, dist, coords: coords.length >= 2 ? coords : [a, b] });
    nodes.get(u).neighbors.push({ id: v, dist, edgeIndex });
    nodes.get(v).neighbors.push({ id: u, dist, edgeIndex });
  }

  for (const f of collection.features ?? []) {
    const g = f.geometry;
    if (!g) continue;
    const lines =
      g.type === "LineString"
        ? [g.coordinates]
        : g.type === "MultiLineString"
          ? g.coordinates
          : [];
    for (const line of lines) {
      for (let i = 0; i < line.length - 1; i++) {
        const a = /** @type {[number, number]} */ (line[i]);
        const b = /** @type {[number, number]} */ (line[i + 1]);
        addEdge(a, b, [a, b]);
      }
    }
  }

  connectNearbyNodes(nodes, edges, opts.bridgeKm ?? 0.12);

  return { nodes, edges };
}

/** 끊긴 OSM way 접합 — 인접 정점에 짧은 연결 */
function connectNearbyNodes(nodes, edges, thresholdKm) {
  const cell = thresholdKm / 111;
  /** @type {Map<string, number[]>} */
  const grid = new Map();
  for (const [id, n] of nodes) {
    const gx = Math.floor(n.lng / cell);
    const gy = Math.floor(n.lat / cell);
    const key = `${gx}:${gy}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(id);
  }

  function addBridge(u, v, dist) {
    if (u === v) return;
    const edgeIndex = edges.length;
    const a = [nodes.get(u).lng, nodes.get(u).lat];
    const b = [nodes.get(v).lng, nodes.get(v).lat];
    edges.push({ u, v, dist, coords: [a, b] });
    nodes.get(u).neighbors.push({ id: v, dist, edgeIndex });
    nodes.get(v).neighbors.push({ id: u, dist, edgeIndex });
  }

  /** @type {Map<number, number>} */
  const bridgeCount = new Map();
  const maxBridges = 4;

  for (const [id, n] of nodes) {
    if ((bridgeCount.get(id) ?? 0) >= maxBridges) continue;
    const gx = Math.floor(n.lng / cell);
    const gy = Math.floor(n.lat / cell);
    let best = null;
    let bestD = thresholdKm;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const bucket = grid.get(`${gx + dx}:${gy + dy}`);
        if (!bucket) continue;
        for (const other of bucket) {
          if (other === id) continue;
          if ((bridgeCount.get(other) ?? 0) >= maxBridges) continue;
          const d = haversineKm(
            [n.lng, n.lat],
            [nodes.get(other).lng, nodes.get(other).lat],
          );
          if (d > 0 && d < bestD) {
            bestD = d;
            best = other;
          }
        }
      }
    }
    if (best != null) {
      addBridge(id, best, bestD);
      bridgeCount.set(id, (bridgeCount.get(id) ?? 0) + 1);
      bridgeCount.set(best, (bridgeCount.get(best) ?? 0) + 1);
    }
  }
}

function nearestNode(nodes, point, maxKm) {
  const [lng, lat] = point;
  let best = null;
  let bestD = maxKm;
  for (const [id, n] of nodes) {
    const d = haversineKm([lng, lat], [n.lng, n.lat]);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

function dijkstra(nodes, start, end) {
  if (start == null || end == null || start === end) {
    const n = start ?? end;
    return n != null ? [[nodes.get(n).lng, nodes.get(n).lat]] : [];
  }

  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const prevEdge = new Map();
  /** @type {number[]} */
  const heap = [start];

  while (heap.length) {
    heap.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const u = heap.shift();
    if (u === end) break;
    const du = dist.get(u) ?? Infinity;
    for (const { id: v, dist: w, edgeIndex } of nodes.get(u).neighbors) {
      const alt = du + w;
      if (alt < (dist.get(v) ?? Infinity)) {
        dist.set(v, alt);
        prev.set(v, u);
        prevEdge.set(v, edgeIndex);
        if (!heap.includes(v)) heap.push(v);
      }
    }
  }

  if (!prev.has(end) && start !== end) return null;

  /** @type {number[]} */
  const edgeIndices = [];
  let cur = end;
  while (prev.has(cur)) {
    edgeIndices.unshift(prevEdge.get(cur));
    cur = prev.get(cur);
  }

  /** @type {[number, number][]} */
  const path = [[nodes.get(start).lng, nodes.get(start).lat]];
  for (const ei of edgeIndices) {
    const e = edgeList[ei];
    if (!e) continue;
    const last = path[path.length - 1];
    const forward =
      haversineKm(last, e.coords[0]) <=
      haversineKm(last, e.coords[e.coords.length - 1]);
    const segment = forward ? e.coords.slice(1) : [...e.coords].reverse().slice(1);
    path.push(...segment);
  }
  return path;
}

/** @type {{ u: number, v: number, dist: number, coords: [number, number][] }[]} */
let edgeList = [];

function routeLeg(nodes, a, b, snapRadii, steinerStepKm, depth = 0) {
  if (depth > 6) return null;
  for (const snapKm of snapRadii) {
    const start = nearestNode(nodes, a, snapKm);
    const end = nearestNode(nodes, b, snapKm);
    const leg = dijkstra(nodes, start, end);
    if (leg && leg.length >= 2) return leg;
  }

  const mids = /** @type {[number, number][]} */ ([a]);
  const dist = haversineKm(a, b);
  const steps = Math.max(1, Math.ceil(dist / steinerStepKm));
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    mids.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  mids.push(b);

  /** @type {[number, number][]} */
  const chain = [];
  for (let i = 0; i < mids.length - 1; i++) {
    const leg = routeLeg(
      nodes,
      mids[i],
      mids[i + 1],
      snapRadii,
      steinerStepKm,
      depth + 1,
    );
    if (!leg || leg.length < 2) {
      const midDist = haversineKm(mids[i], mids[i + 1]);
      if (midDist > 5 && steinerStepKm > 0.5 && depth < 4) {
        const finer = routeLeg(
          nodes,
          mids[i],
          mids[i + 1],
          snapRadii,
          Math.max(0.4, steinerStepKm / 2),
          depth + 1,
        );
        if (finer && finer.length >= 2) {
          if (chain.length) finer.shift();
          chain.push(...finer);
          continue;
        }
      }
      chain.push(mids[i], mids[i + 1]);
      continue;
    }
    if (chain.length) leg.shift();
    chain.push(...leg);
  }
  return chain.length >= 2 ? chain : null;
}

/**
 * @param {{ nodes: Map<number, any>, edges: any[] }} graph
 * @param {[number, number][]} waypoints
 * @param {{ snapKm?: number, snapRadii?: number[], steinerStepKm?: number }} opts
 */
export function pathAlongRails(graph, waypoints, opts = {}) {
  const snapRadii = opts.snapRadii ?? [6, 12, 22, 40];
  const steinerStepKm = opts.steinerStepKm ?? 7;
  edgeList = graph.edges;

  /** @type {[number, number][]} */
  const out = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const leg = routeLeg(graph.nodes, a, b, snapRadii, steinerStepKm);
    if (!leg || leg.length < 2) {
      out.push(a, b);
      continue;
    }
    if (out.length) leg.shift();
    out.push(...leg);
  }
  if (!out.length && waypoints.length) out.push(waypoints[0]);
  return out;
}