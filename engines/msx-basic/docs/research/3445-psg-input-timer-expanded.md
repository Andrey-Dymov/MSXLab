# Обращения к BIOS и устройствам — psg-input-timer

Статический поиск в basic1 и basic2 по именованным целям CALL/JP/JR/RST. Предыдущая метка C указана как ориентир, принадлежность вызова проверяется вручную. Косвенные переходы, адресные вызовы и цепочки через вспомогательные процедуры не входят в этот перечень.

| Файл и строка | Ближайшая C-метка | Команда | Цель |
|---|---|---|---|
| [basic2.asm:9308](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9308) | C6C71 | CALL | CHGET |
| [basic2.asm:10456](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10456) | C7331 | CALL | CHSNS |
| [basic2.asm:10458](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10458) | C7331 | CALL | CHGET |
| [basic2.asm:10559](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10559) | C73CA | JP | WRTPSG |
| [basic2.asm:10742](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10742) | C73E5 | CALL | GICINI |
| [basic2.asm:11576](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11576) | C7940 | CALL | GTSTCK |
| [basic2.asm:11586](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11586) | C794C | CALL | GTTRIG |
| [basic2.asm:11598](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11598) | C795A | CALL | GTPDL |
| [basic2.asm:11609](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11609) | C7969 | CALL | GTPAD |

## Ссылки на системные хуки

Поиск H_* по тексту команд. Само упоминание не доказывает вызов или его момент.

| Файл и строка | Метка | Хук |
|---|---|---|
| [basic2.asm:936](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L936) | J4039 | H_PRGE |
| [basic2.asm:972](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L972) | J406F | H_ERRO |
| [basic2.asm:1034](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1034) | J40D3 | H_ERRP |
| [basic2.asm:1053](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1053) | J40FD | H_ERRF |
| [basic2.asm:1087](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1087) | J411F | H_READ |
| [basic2.asm:1096](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1096) | J4134 | H_MAIN |
| [basic2.asm:1154](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1154) | J419F | H_DIRD |
| [basic2.asm:1251](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1251) | J4237 | H_FINI |
| [basic2.asm:1257](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1257) | J4237 | H_FINE |
| [basic2.asm:1369](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1369) | C42B2 | H_CRUN |
| [basic2.asm:1462](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1462) | J4336 | H_CRUS |
| [basic2.asm:1489](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1489) | J4366 | H_ISRE |
| [basic2.asm:1514](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1514) | J43A3 | H_NTFN |
| [basic2.asm:1721](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1721) | J44EB | H_NOTR |
| [basic2.asm:1864](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1864) | J45C2 | H_SNGF |
| [basic2.asm:1899](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1899) | C4601 | H_NEWS |
| [basic2.asm:1938](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1938) | J4646 | H_GONE |
| [basic2.asm:1961](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1961) | C4666 | H_CHRG |
| [basic2.asm:2321](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2321) | C4821 | H_RETU |
| [basic2.asm:2717](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2717) | J4A2E | H_PRTF |
| [basic2.asm:2744](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2744) | J4A94 | H_COMP |
| [basic2.asm:2807](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2807) | C4AFF | H_FINP |
| [basic2.asm:2846](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2846) | J4B4D | H_TRMN |
| [basic2.asm:3056](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3056) | C4C67 | H_FRME |
| [basic2.asm:3087](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3087) | J4CA0 | H_NTPL |
| [basic2.asm:3265](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3265) | C4DC7 | H_EVAL |
| [basic2.asm:3502](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3502) | C4F2A | H_OKNO |
| [basic2.asm:3511](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3511) | J4F3B | H_FING |
| [basic2.asm:4012](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4012) | J51AD | H_ISMI |
| [basic2.asm:4021](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4021) | C51C9 | H_WIDT |
| [basic2.asm:4117](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4117) | C522E | H_LIST |
| [basic2.asm:4301](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4301) | J532A | H_BUFL |
| [basic2.asm:4516](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4516) | C5439 | H_FRQI |
| [basic2.asm:4681](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4681) | J5509 | H_SCNE |
| [basic2.asm:5502](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5502) | C593C | H_DOGR |
| [basic2.asm:6439](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6439) | J5EA9 | H_PTRG |
| [basic2.asm:7162](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7162) | C629A | H_RUNC |
| [basic2.asm:7171](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7171) | C62A1 | H_CLEA |
| [basic2.asm:7181](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7181) | C62A7 | H_LOPD |
| [basic2.asm:7220](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7220) | J62F0 | H_STKE |
| [basic2.asm:8289](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8289) | C67EE | H_FRET |
| [basic2.asm:8866](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8866) | C6A6D | H_GETP |
| [basic2.asm:8895](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8895) | C6AAA | H_SETF |
| [basic2.asm:8944](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8944) | J6AE4 | H_NOFO |
| [basic2.asm:8965](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8965) | C6AFA | H_NULO |
| [basic2.asm:8993](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8993) | J6B30 | H_NTFL |
| [basic2.asm:9033](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9033) | C6B5E | H_MERG |
| [basic2.asm:9077](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9077) | C6BA3 | H_SAVE |
| [basic2.asm:9105](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9105) | J6BCE | H_BINS |
| [basic2.asm:9108](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9108) | J6BD4 | H_BINL |
| [basic2.asm:9193](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9193) | C6C2F | H_FILE |
| [basic2.asm:9203](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9203) | J6C35 | H_DGET |
| [basic2.asm:9221](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9221) | C6C48 | H_FILO |
| [basic2.asm:9255](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9255) | I6C79 | H_INDS |
| [basic2.asm:9319](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9319) | J6CD0 | H_RSLF |
| [basic2.asm:9362](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9362) | C6D03 | H_SAVD |
| [basic2.asm:9367](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9367) | C6D03 | H_LOC |
| [basic2.asm:9374](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9374) | C6D14 | H_SAVD |
| [basic2.asm:9379](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9379) | C6D14 | H_LOF |
| [basic2.asm:9386](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9386) | C6D25 | H_SAVD |
| [basic2.asm:9391](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9391) | J6D30 | H_EOF |
| [basic2.asm:9398](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9398) | C6D39 | H_SAVD |
| [basic2.asm:9402](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9402) | C6D39 | H_FPOS |
| [basic2.asm:9554](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9554) | J6E30 | H_BAKU |
| [basic2.asm:9731](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9731) | C6F15 | H_PARD |
| [basic2.asm:9751](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9751) | J6F2E | H_NODE |
| [basic2.asm:9754](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9754) | J6F37 | H_POSD |
| [basic2.asm:9817](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9817) | C6F8F | H_GEND |
| [basic2.asm:10425](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10425) | C7328 | H_CRDO |
| [basic2.asm:10488](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10488) | C7374 | H_DSKC |
| [basic2.asm:10568](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10568) | C73E5 | H_PLAY |
| [basic2.asm:11340](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11340) | C7810 | H_ONGO |
| [basic2.asm:11675](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11675) | C79CC | H_SCRE |
| [basic2.asm:12089](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12089) | C7C16 | H_DSKO |
| [basic2.asm:12096](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12096) | C7C1B | H_SETS |
| [basic2.asm:12103](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12103) | C7C20 | H_NAME |
| [basic2.asm:12110](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12110) | C7C25 | H_KILL |
| [basic2.asm:12117](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12117) | C7C2A | H_IPL |
| [basic2.asm:12124](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12124) | C7C2F | H_COPY |
| [basic2.asm:12131](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12131) | C7C34 | H_CMD |
| [basic2.asm:12138](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12138) | C7C39 | H_DSKF |
| [basic2.asm:12145](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12145) | J7C3E | H_DSKI |
| [basic2.asm:12152](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12152) | J7C43 | H_ATTR |
| [basic2.asm:12159](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12159) | C7C48 | H_LSET |
| [basic2.asm:12166](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12166) | C7C4D | H_RSET |
| [basic2.asm:12173](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12173) | C7C52 | H_FIEL |
| [basic2.asm:12180](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12180) | C7C57 | H_MKI |
| [basic2.asm:12187](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12187) | C7C5C | H_MKS |
| [basic2.asm:12194](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12194) | C7C61 | H_MKD |
| [basic2.asm:12201](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12201) | C7C66 | H_CVI |
| [basic2.asm:12208](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12208) | C7C6B | H_CVS |
| [basic2.asm:12215](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12215) | C7C70 | H_CVD |
| [basic2.asm:12223](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12223) | C7C76 | H_KEYI |
| [basic2.asm:12224](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12224) | C7C76 | H_KEYI |
