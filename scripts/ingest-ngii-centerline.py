#!/usr/bin/env python3
"""국토지리정보원 국가기본도 철도중심선 SHP(CP949) → EPSG:5179 GeoJSON stdout.

NGII_DIR=... python3 scripts/ingest-ngii-centerline.py
"""
import json
import os
import struct
import sys
from pathlib import Path


def read_dbf(path: Path):
    data = path.read_bytes()
    nrec = struct.unpack_from("<I", data, 4)[0]
    hlen = struct.unpack_from("<H", data, 8)[0]
    rlen = struct.unpack_from("<H", data, 10)[0]
    fields = []
    pos = 32
    while data[pos] != 0x0D:
        name = data[pos : pos + 11].split(b"\x00", 1)[0].decode("ascii")
        flen = data[pos + 16]
        fields.append((name, flen))
        pos += 32

    def field(rec, key):
        start = 1
        for name, length in fields:
            if name == key:
                return rec[start : start + length]
            start += length
        return b""

    rows = []
    off = hlen
    for i in range(nrec):
        rec = data[off + i * rlen : off + (i + 1) * rlen]
        deleted = not rec or rec[:1] == b"*"
        rows.append(
            {
                "deleted": deleted,
                "name": field(rec, "rlway_nm").decode("cp949", "replace").strip(),
                "rlroadSe": field(rec, "rlroad_se").decode("ascii", "replace").strip(),
                "rlwtySe": field(rec, "rlwty_se").decode("ascii", "replace").strip(),
                "nfId": field(rec, "nf_id").decode("ascii", "replace").strip(),
            }
        )
    return rows


def read_shp_lines(path: Path):
    data = path.read_bytes()
    pos = 100
    geoms = []
    while pos + 8 <= len(data):
        _rec, content_len = struct.unpack_from(">II", data, pos)
        pos += 8
        body = data[pos : pos + content_len * 2]
        pos += content_len * 2
        if len(body) < 44:
            geoms.append([])
            continue
        shape_type = struct.unpack_from("<i", body, 0)[0]
        if shape_type not in (3, 13, 23):
            geoms.append([])
            continue
        nparts, npts = struct.unpack_from("<2i", body, 36)
        parts = list(struct.unpack_from(f"<{nparts}i", body, 44)) if nparts else []
        pts_off = 44 + 4 * nparts
        coords = []
        for i in range(npts):
            x, y = struct.unpack_from("<2d", body, pts_off + 16 * i)
            coords.append([x, y])
        lines = []
        for i, start in enumerate(parts):
            end = parts[i + 1] if i + 1 < len(parts) else npts
            if end - start >= 2:
                lines.append(coords[start:end])
        geoms.append(lines)
    return geoms


def main():
    root = Path(os.environ.get("NGII_DIR", "")).expanduser()
    if not root.is_dir():
        print(f"NGII_DIR is not a directory: {root}", file=sys.stderr)
        sys.exit(1)

    features = []
    for shp in sorted(root.rglob("*.shp")):
        dbf = shp.with_suffix(".dbf")
        if not dbf.exists():
            continue
        province = shp.parent.name
        rows = read_dbf(dbf)
        geoms = read_shp_lines(shp)
        n = min(len(rows), len(geoms))
        if len(rows) != len(geoms):
            print(
                f"{province}: dbf {len(rows)} shp {len(geoms)} — using {n}",
                file=sys.stderr,
            )
        kept = 0
        for row, lines in zip(rows[:n], geoms[:n]):
            if row["deleted"] or not lines:
                continue
            geometry = (
                {"type": "LineString", "coordinates": lines[0]}
                if len(lines) == 1
                else {"type": "MultiLineString", "coordinates": lines}
            )
            features.append(
                {
                    "type": "Feature",
                    "properties": {
                        "name": row["name"],
                        "rlroadSe": row["rlroadSe"],
                        "rlwtySe": row["rlwtySe"],
                        "nfId": row["nfId"],
                        "province": province,
                    },
                    "geometry": geometry,
                }
            )
            kept += 1
        print(f"{province}: {kept} lines", file=sys.stderr)

    json.dump({"type": "FeatureCollection", "features": features}, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
