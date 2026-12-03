# 고속 7노선 vs 일반 경부 궤적

| routeId | pathIds 요약 | 일반선 혼동 방지 |
|---------|----------------|------------------|
| `ktx-gyeongbu` | 서울–광명–천안아산–**오송**–대전–김천구미–동대구–신경주–울산–부산 | `via-chungju-corridor`로 오송–대전; **conv-gyeongbu-main**과 nodeIds 분리 |
| `ktx-honam` / `ktx-jeolla` / `ktx-gyeongjeon` / `ktx-donghae` | `high-speed.ts` pathIds | `densify: false`, 스냅 키 분리 |
| `srt-gyeongbu` / `srt-honam` | 수서발 고속 | KTX와 동일 원칙 |

검증: `npm run report:gaps` → 고속 섹션 **osm-*·일반선 역 혼입** 0건 유지.  
경부 **재래역**(구포·밀양·옥천 등)은 `conv-gyeongbu-main`만; KTX 정차는 `ktx-gyeongbu` nodeIds만.