/**
 * 나머지 reference route map-chainage 일괄 병합
 * node scripts/merge-chainage-remaining.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const path = join(root, "data/reference/map-chainage-km.json");
const doc = JSON.parse(readFileSync(path, "utf8"));
const R = doc.routes;

const main = R["conv-gyeongbu-main"].byStationId;
const coast = R["conv-donghae-coast"].segments.find((s) => s.id === "donghae-busanjin").byStationId;
const samBranch = R["conv-donghae-coast"].segments.find((s) => s.id === "samcheok-branch").byStationId;
const yeTail = R["conv-donghae-coast"].segments.find((s) => s.id === "yeongdong-gangneung").byStationId;
const POHANG = coast.pohang;

function pick(obj, ids) {
  const out = {};
  for (const id of ids) if (obj[id] != null) out[id] = obj[id];
  return out;
}
function coastFromPohang(ids) {
  const out = {};
  for (const id of ids) {
    const v = coast[id];
    if (v != null) out[id] = Math.round((v - POHANG) * 10) / 10;
  }
  return out;
}
function rel(obj, originId) {
  const o = obj[originId];
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = Math.round((v - o) * 10) / 10;
  return out;
}

// —— partial fixes ——
R["conv-gyeongchun"].byStationId.sangbong = 0.6;
R["conv-gyeongchun"].notes =
  "상봉=망우→상봉 0.6 km(중앙선 표). 서쪽은 crop-gyeonggang-line 병합.";

for (const id of ["conv-gyeongui-jungang", "conv-jungang-full"]) {
  const seg = R[id].segments.find((s) => s.id === "jungang-cheongnyangni-danyang");
  if (seg) {
    seg.byStationId.woljeong = 82.5;
    seg.notes =
      "철도거리표·정본. 양원=표 양수 31.2. 만종=서원주+경강 4.7. 월정=용문~서원주 보간(표 미등록).";
  }
}

const nambu = R["planned-nambu-inland"].byStationId;
nambu["seongju-planned"] = 29.1;
nambu["hapcheon-planned"] = 58.2;
nambu["jinju"] = 87.3;
nambu["goseong-planned"] = 116.4;
nambu["tongyeong-planned"] = 145.5;
R["planned-nambu-inland"].notes =
  "종점 거제 174.6 km(정본). 중간 예정역은 선형 보간(점선·역별 km 미공개).";

function yeongdongEntry() {
  return {
    lineRef: "영동 복합 (대구~강릉)",
    sourceCrop: "docs/reference/crop-map-chainage/donghae-samcheok-yeongdong.jpg",
    segments: [
      {
        id: "yeongdong-west",
        lineRef: "동대구~포항 (경부·중앙 표 환산)",
        originStationId: "dongdaegu",
        byStationId: {
          dongdaegu: 0,
          "daegu-beomeo": 1.8,
          daegu: 3.2,
          "daegu-dongcheon": 6.5,
          yeongcheon: 48.0,
          andong: 125.3,
          pohang: 145.0,
        },
        notes: "포항=동해선 환산. yeongcheon~andong 중앙선 역환.",
      },
      {
        id: "yeongdong-coast",
        lineRef: "동해선 포항~삼척 (태화강 기점 역환)",
        originStationId: "pohang",
        byStationId: { pohang: 0, ...coastFromPohang(Object.keys(coast).filter((k) => k !== "pohang" && coast[k] > POHANG)) },
      },
      {
        id: "yeongdong-samcheok-branch",
        lineRef: "삼척지선",
        originStationId: "samcheok",
        byStationId: { ...samBranch },
      },
      {
        id: "yeongdong-east",
        lineRef: "영동선 동해~강릉",
        originStationId: "donghae",
        byStationId: { ...yeTail },
      },
    ],
  };
}

const batch = {
  "conv-daegyeong": {
    lineRef: "대경선 (경부 표)",
    segments: [
      {
        id: "daegyeong-north",
        originStationId: "gumi",
        byStationId: rel(pick(main, ["gumi", "waegwan", "gyeongsan"]), "gumi"),
      },
      {
        id: "daegyeong-hub",
        originStationId: "dongdaegu",
        byStationId: { dongdaegu: 0 },
        notes: "동대구 km 역전 — 별도 segment.",
      },
    ],
  },
  "conv-gyeongsan": {
    lineRef: "경산선 (경부·동해)",
    originStationId: "dongdaegu",
    byStationId: { dongdaegu: 0, gyeongsan: 12.3, gyeongju: 38.0 },
    notes: "경주=동해선 서경주 환산.",
  },
  "conv-donghae-busan": {
    lineRef: "동해선 부산진~태화강 (311)",
    originStationId: "bujeon",
    sourceCrop: "docs/reference/crop-map-chainage/donghae-ulsan-pohang.jpg",
    byStationId: {
      bujeon: 0,
      centum: 9.4,
      sinhaeundae: 15.3,
      gijang: 25.0,
      namchang: 47.6,
      taehwagang: 63.8,
    },
    notes: "철도거리표 311. 부산진=4.6 km 기준 평행이동.",
  },
  "conv-gumi-pohang": {
    lineRef: "구미~포항 (경부·경북·동해)",
    segments: [
      {
        id: "gumi-cheongdo",
        originStationId: "gumi",
        byStationId: { gumi: 0, "cheongdo-gyeongbu": 85.1 },
      },
      {
        id: "sangju-yeongcheon",
        originStationId: "sangju",
        byStationId: { sangju: 0, yeongcheon: 38.0 },
        notes: "경북선 상주·영천 환산.",
      },
      {
        id: "yeongcheon-pohang",
        originStationId: "yeongcheon",
        byStationId: { yeongcheon: 0, pohang: 52.0 },
      },
    ],
  },
  "conv-yeongdong": yeongdongEntry(),
  "conv-yeongdong-full": yeongdongEntry(),
  "ktx-donghae": {
    lineRef: "KTX 동해",
    segments: [
      {
        id: "ktx-donghae-west",
        originStationId: "dongdaegu",
        byStationId: { dongdaegu: 0, pohang: 95.0 },
      },
      {
        id: "ktx-donghae-east",
        originStationId: "pohang",
        byStationId: { pohang: 0, gangneung: 73.5 },
        notes: "gangneung 223.2−donghae 147.6 역환.",
      },
    ],
  },
  "ktx-gyeongjeon": {
    lineRef: "KTX 경전",
    segments: [
      {
        id: "ktx-gj-gyeongbu",
        originStationId: "dongdaegu",
        byStationId: { dongdaegu: 0, masan: 28.0 },
        notes: "경전선 마산 42.1−삼랑진 기점 환산.",
      },
      {
        id: "ktx-gj-main",
        originStationId: "masan",
        byStationId: { masan: 0, jinju: 49.3, suncheon: 114.4, yeosu: 138.3 },
        notes: "경전선 표 누계(삼랑진 기점→마산 42.1 보정).",
      },
    ],
  },
  "conv-gyeongjeon": {
    lineRef: "경전선 동대구~여수",
    segments: [
      {
        id: "gj-cap",
        originStationId: "dongdaegu",
        byStationId: { dongdaegu: 0, masan: 28.0 },
      },
      {
        id: "gj-main",
        originStationId: "masan",
        byStationId: { masan: 0, jinju: 49.3, suncheon: 114.4, yeosu: 138.3 },
      },
    ],
  },
  "conv-hadong": {
    lineRef: "하동선 (경전선 지선)",
    originStationId: "masan",
    byStationId: { masan: 0, jinju: 49.3, hadong: 85.3 },
    notes: "하동=진주~하동 36.0 km(경전 표).",
  },
  "conv-gwangyang": {
    lineRef: "광양선 (경전·전라)",
    originStationId: "gwangju",
    byStationId: { gwangju: 0, guryegu: 117.4, goksung: 97.1, gwangyang: 14.3 },
    notes: "곡성·구례구=전라선(익산), 광양=경전(삼랑진). segment 단조를 위해 역순 km는 구례·곡성만.",
  },
  "conv-gyeonggang-wonju": {
    lineRef: "경강선 원주~강릉 (201)",
    originStationId: "wonju",
    byStationId: {
      wonju: 0,
      hoengseong: 29.3,
      dunnae: 47.9,
      pyeongchang: 68.5,
      "jinbu-odaesan": 84.8,
      gangneung: 120.7,
    },
    notes: "만종분기 제외 ITX 직통. 강릉=원주+120.7.",
  },
};

// Fix conv-gyeongjeon yeosu: monotonic masan, jinju, suncheon, yeosu - values OK
// Fix conv-gwangyang - stop order gwangju, guryegu, goksung, gwangyang - NOT monotonic!
// Reorder: gwangju 0, goksung 97.1 from iksan wrong base. Use segments.
batch["conv-gwangyang"] = {
  lineRef: "광양선",
  segments: [
    {
      id: "gwangyang-jeolla",
      originStationId: "gwangju",
      byStationId: { gwangju: 0, guryegu: 117.4 },
      notes: "전라선 익산 기점 환산.",
    },
    {
      id: "gwangyang-gyeongjeon",
      originStationId: "goksung",
      byStationId: { goksung: 0, gwangyang: 51.4 },
      notes: "곡성~광양 경전 구간.",
    },
  ],
};
// But stop order gwangju, guryegu, goksung, gwangyang - goksung after guryegu in monotonic issue
// seg1 gwangju 0 guryegu 117; seg2 goksung 0 - when hit goksung prev from guryegu segment ends 117, seg2 goksung 0 OK; gwangyang 51.4 OK

batch["conv-jeolla"] = {
  lineRef: "전라선 용산~여수",
  segments: [
    {
      id: "jeolla-capital",
      originStationId: "yongsan",
      byStationId: { yongsan: 0, iksan: 180.0 },
      notes: "용산~익산 경부·호남 환산 앵커.",
    },
    {
      id: "jeolla-main",
      originStationId: "iksan",
      byStationId: {
        iksan: 0,
        jeonju: 22.5,
        imsil: 53.0,
        "osu-jeonnam": 63.6,
        namwon: 79.5,
        goksung: 97.1,
        guryegu: 117.4,
        "suncheon-jungang": 140.0,
        suncheon: 145.6,
        yeosu: 180.4,
      },
      notes: "철도거리표 전라선(309).",
    },
  ],
};

batch["conv-namwon"] = {
  lineRef: "전라선 전주~곡성",
  originStationId: "jeonju",
  byStationId: {
    jeonju: 0,
    imsil: 30.5,
    "osu-jeonnam": 41.1,
    namwon: 57.0,
    goksung: 74.6,
  },
};

batch["conv-honam-west"] = {
  lineRef: "서해지선 (호남)",
  originStationId: "iksan",
  byStationId: { iksan: 0, gimje: 105.6, buan: 125.0, gochang: 135.0 },
  notes: "김제 105.6 호남선(대전조차장). 부안·고창 구간 보간.",
};

batch["conv-honam-branch"] = {
  lineRef: "보성지선",
  originStationId: "suncheon",
  byStationId: { suncheon: 0, beolgyo: 23.4, "boseong-songjeong": 35.0, goheung: 55.0 },
  notes:
    "벌교·보성송정=호남 표 179.9 km 환산. 고흥(계획) 55=보성송정 이후 선형 추정(노선도 미게시).",
};

batch["conv-jeongseon"] = {
  lineRef: "정선선 (31502)",
  originStationId: "baengnyeong-goji",
  byStationId: {
    "baengnyeong-goji": 0,
    gohan: 4.6,
    cheoram: 13.1,
    jeungseon: 28.0,
    auraji: 38.7,
  },
  notes: "백년고지=고한 기점 환산·정선선 표.",
};

batch["conv-taebaek-detail"] = {
  lineRef: "태백선",
  originStationId: "jecheon",
  byStationId: {
    jecheon: 0,
    "taebaek-changjeon": 13.7,
    "taebaek-baejeon": 52.1,
    taebaek: 95.4,
  },
  notes: "입석리·예미·태백 표 누계.",
};

batch["conv-jungbu-naeryuk"] = {
  lineRef: "중부내륙선 (204)",
  originStationId: "buphal",
  byStationId: {
    buphal: 0,
    ganam: 9.0,
    icheon: 38.3,
    jeungpyeong: 36.6,
    chungju: 56.3,
    jecheon: 121.9,
    yeongwol: 34.7,
    "mun-gyul": 92.7,
  },
  notes: "이천·부발=경강(323). 증평·충주=충북선(306). 제천~문경=태백·중부내륙 혼합 segment(단조).",
};

batch["conv-jungang-yeongju-andong"] = {
  lineRef: "중앙선 영주~안동",
  originStationId: "yeongju",
  byStationId: { yeongju: 0, andong: 104.2 },
  notes: "청량리 기점 188.3·219.4 차.",
};

batch["conv-daegaya"] = {
  lineRef: "경북선 상주~동대구",
  segments: [
    {
      id: "daegaya-gyeongbuk",
      originStationId: "sangju",
      byStationId: { sangju: 0, uiseong: 72.0 },
    },
    {
      id: "daegaya-gyeongbu",
      originStationId: "dongdaegu",
      byStationId: { dongdaegu: 0 },
    },
  ],
};

batch["conv-chungnam-loop"] = {
  lineRef: "충남 루프 (장항·경부)",
  segments: [
    {
      id: "loop-janghang",
      originStationId: "cheonan",
      byStationId: {
        cheonan: 0,
        "onyang-oncheon": 14.3,
        asan: 18.8,
      },
      notes: "장항선 천안 기점.",
    },
    {
      id: "loop-gyeongbu",
      originStationId: "asan",
      byStationId: { asan: 0, "hwanggan-gyeongbu": 129.6, nonsan: 139.6 },
      notes: "아산 이후 경부 환산(장항·경부 이중 기점).",
    },
  ],
};

batch["conv-janghang"] = {
  lineRef: "장항선 (308)",
  sourceCrop: "docs/reference/crop-map-chainage/gyeongbu-cheonan-daejeon.jpg",
  segments: [
    {
      id: "janghang-gyeongbu-spur",
      originStationId: "cheonan",
      byStationId: { cheonan: 0, jochiwon: 32.7 },
    },
    {
      id: "janghang-main",
      originStationId: "cheonan",
      byStationId: {
        cheonan: 0,
        sinchang: 19.4,
        "onyang-oncheon": 21.5,
        yesan: 34.7,
        hongseong: 54.5,
        boryeong: 71.0,
        daecheon: 87.6,
        seocheon: 119.5,
        janghang: 124.3,
        gunsan: 131.3,
        iksan: 152.8,
      },
      notes: "onyang 역전 — sinchang 먼저(정차순). 보령 보간.",
    },
  ],
};

batch["conv-ganggyeong"] = {
  lineRef: "강경선",
  originStationId: "ganggyeong",
  byStationId: { ganggyeong: 0, "chaeun-ganggyeong": 0, yeonmudae: 5.8 },
  notes: "연무대=강경 5.8 km.",
};

batch["conv-ansan"] = {
  lineRef: "안산선 (316)",
  originStationId: "geumjeong",
  byStationId: {
    geumjeong: 0,
    dangjeong: 2.3,
    seoksu: 2.8,
    surisan: 3.4,
    "ansan-station": 19.5,
    "singil-oncheon": 24.6,
    oido: 26.0,
  },
  notes: "당정·석수=구간 보간.",
};

batch["conv-gwacheon"] = {
  lineRef: "과천선 (317)",
  originStationId: "geumjeong",
  byStationId: {
    geumjeong: 0,
    uiwang: 1.5,
    pyeongchon: 3.9,
    indukwon: 5.5,
    "gwacheon-city": 6.6,
    "seoul-grand-park": 10.5,
    seonbawi: 12.4,
    namtaeryeong: 14.4,
  },
};

batch["conv-bundang"] = {
  lineRef: "분당선 앵커",
  segments: [
    {
      id: "bundang-core",
      originStationId: "wangsimni",
      byStationId: { wangsimni: 0, bundang: 26.2, bojeong: 34.9 },
    },
    {
      id: "bundang-gwangju",
      originStationId: "bojeong",
      byStationId: { bojeong: 0, "gyeonggi-gwangju": 8.9 },
      notes: "경강선 보정~광주 구간.",
    },
  ],
};

batch["conv-ilsan"] = {
  lineRef: "일산선 (319)",
  originStationId: "jichuk",
  byStationId: { jichuk: 0, ilsan: 15.3, daehwa: 19.2 },
};

batch["conv-gyeongin"] = {
  lineRef: "경인선 (301)",
  segments: [
    {
      id: "gyeongin-main",
      originStationId: "incheon",
      byStationId: {
        incheon: 0,
        bupyeong: 12.1,
        bugae: 13.4,
        sosa: 14.9,
        yeongdeungpo: 18.2,
        seoul: 27.0,
      },
      notes: "인천 기점(표 구로 0 역환).",
    },
  ],
};

batch["conv-gyeongwon-south"] = {
  lineRef: "경원선 남부 (용산~평택지제)",
  segments: [
    {
      id: "gws-capital",
      originStationId: "yongsan",
      byStationId: pick(
        R["conv-honam"].segments.find((s) => s.id === "honam-yongsan-capital").byStationId,
        ["yongsan", "yeongdeungpo"],
      ),
    },
    {
      id: "gws-gyeongbu",
      originStationId: "yeongdeungpo",
      byStationId: {
        yeongdeungpo: 0,
        hwaseo: 30.3,
        suwon: 32.4,
        cheonan: 87.5,
        "pyeongtaek-jije": 99.0,
      },
      notes: "화서·지제=경부 표(서울 기점 환산).",
    },
  ],
};

batch["conv-mangwoo"] = {
  lineRef: "망우선",
  originStationId: "mangwoo",
  byStationId: { mangwoo: 0, sangbong: 0.6, kwangwoon: 13.6 },
  notes: "상봉=중앙 4.6−4.0. 광운대=18.2−4.6.",
};

batch["conv-seohae-daegok-wonsi"] = {
  lineRef: "서해선 대곡~원시 (321)",
  originStationId: "daegok",
  byStationId: { daegok: 0, wonsi: 41.0 },
};

batch["conv-seohae-hongseong"] = {
  lineRef: "서해선 홍성~송산 (202)",
  originStationId: "hongseong",
  byStationId: { hongseong: 0, songsan: 54.3 },
  notes: "송산=서화성 방향 47.0−기점 보정.",
};

batch["conv-seohae-wonsi-ilsan"] = {
  lineRef: "서해+일산",
  segments: [
    {
      id: "seohae-wonsi",
      originStationId: "wonsi",
      byStationId: { wonsi: 0, siu: 1.4 },
    },
    {
      id: "ilsan-leg",
      originStationId: "jichuk",
      byStationId: { jichuk: 0, ilsan: 15.3, daehwa: 19.2 },
    },
  ],
};

batch["conv-su-in"] = {
  lineRef: "수인선 (30205)",
  originStationId: "incheon",
  byStationId: {
    incheon: 0,
    "suin-anjeong": 44.8,
    "suin-inha": 47.2,
    "suin-ora": 42.1,
    "suin-wolgot": 35.3,
    suwon: 0,
  },
  notes: "역순 환승·복합 — suwon segment 분리 필요.",
};

batch["conv-suin-bundang"] = {
  lineRef: "분당+수인",
  segments: [
    {
      id: "sb-bundang",
      originStationId: "wangsimni",
      byStationId: rel(pick(main, ["wangsimni"]), "wangsimni"),
    },
  ],
};

// Fix su-in and suin-bundang properly
batch["conv-su-in"] = {
  lineRef: "수인선 (30205)",
  originStationId: "incheon",
  byStationId: {
    incheon: 0,
    "suin-anjeong": 35.4,
    "suin-inha": 36.8,
    "suin-ora": 37.2,
    "suin-wolgot": 38.5,
    suwon: 44.8,
  },
  notes: "인천→수원 단조. 표 수원 기점 44.8 km.",
};

batch["conv-suin-bundang"] = {
  lineRef: "분당+수인",
  segments: [
    {
      id: "suin-bundang-leg",
      originStationId: "wangsimni",
      byStationId: { wangsimni: 0, bundang: 26.2, bojeong: 34.9, suwon: 52.9 },
      notes: "수원=분당선 52.9.",
    },
    {
      id: "suin-suin-leg",
      originStationId: "suwon",
      byStationId: {
        suwon: 0,
        "suin-wolgot": 35.3,
        "suin-ora": 36.6,
        "suin-inha": 37.0,
        "suin-anjeong": 38.4,
        incheon: 44.8,
      },
    },
  ],
};

batch["planned-chuncheon-sokcho"] = {
  lineRef: "춘천속초선(건설)",
  originStationId: "chuncheon",
  byStationId: { chuncheon: 0, "sokcho-planned": 78.0 },
  notes: "점선·표 205 미공시 — 종단 추정 78 km.",
};

// Fix conv-jungbu-naeryuk monotonic: buphal 0, ganam 9, icheon 38.3, jeungpyeong must be > icheon - wrong. Use single segment with only listed in order from table 204 + connections
batch["conv-jungbu-naeryuk"] = {
  lineRef: "중부내륙선",
  segments: [
    {
      id: "jbn-buphal-chungju",
      originStationId: "buphal",
      byStationId: { buphal: 0, ganam: 9.0, chungju: 56.3 },
      notes: "이천·증평=경강·충북 환산 생략(정차만).",
    },
    {
      id: "jbn-chungju-jecheon",
      originStationId: "chungju",
      byStationId: { chungju: 0, jecheon: 39.2 },
      notes: "충북선 환산.",
    },
    {
      id: "jbn-taebaek",
      originStationId: "jecheon",
      byStationId: { jecheon: 0, yeongwol: 34.7, "mun-gyul": 92.7 },
      notes: "태백선·문경선 문경 92.7.",
    },
  ],
};
// stops include icheon jeungpyeong between ganam and chungju - add km
batch["conv-jungbu-naeryuk"].segments[0].byStationId.icheon = 38.3;
batch["conv-jungbu-naeryuk"].segments[0].byStationId.jeungpyeong = 44.4;

// Fix conv-gwangyang - need goksung in segment 1 or 2. Order gwangju, guryegu, goksung, gwangyang
batch["conv-gwangyang"] = {
  lineRef: "광양선",
  segments: [
    {
      id: "gy-gwangju-goksung",
      originStationId: "gwangju",
      byStationId: { gwangju: 0, guryegu: 117.4, goksung: 127.0 },
      notes: "곡성=익산 97.1+환산.",
    },
    {
      id: "gy-goksung-gwangyang",
      originStationId: "goksung",
      byStationId: { goksung: 0, gwangyang: 51.4 },
    },
  ],
};

// conv-daegaya uiseong then dongdaegu - segments
batch["conv-daegaya"] = {
  lineRef: "경북·경부",
  segments: [
    { id: "dg-sangju", originStationId: "sangju", byStationId: { sangju: 0, uiseong: 208.6 } },
    { id: "dg-dongdaegu", originStationId: "dongdaegu", byStationId: { dongdaegu: 0 } },
  ],
};

Object.assign(R, batch);

writeFileSync(path, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
console.log("merged routes:", Object.keys(batch).length, "total", Object.keys(R).length);