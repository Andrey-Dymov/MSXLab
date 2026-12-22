# Полный индекс прямых вызовов EXTERN и ссылок на хуки

Автоматический поиск по basic1.asm и basic2.asm. Указаны все прямые CALL/JP/JR/RST на символы, объявленные EXTERN в том же файле, а также ссылки H_* в текстах команд. Ближайшая C-метка — ориентир, её принадлежность проверять вручную. RST-векторы, косвенные вызовы, числовые адреса и не объявленные внешние символы требуют отдельного анализа.

| Источник | Предыдущая C-метка | Команда | Цель |
|---|---|---|---|
| [basic1.asm:185](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L185) | C269A | JP | J4067 |
| [basic1.asm:237](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L237) | C26FA | JP | J4067 |
| [basic1.asm:266](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L266) | C2741 | JP | J4067 |
| [basic1.asm:432](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L432) | C27E6 | JP | J4067 |
| [basic1.asm:542](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L542) | C289F | JP | J4058 |
| [basic1.asm:564](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L564) | C289F | JP | J4067 |
| [basic1.asm:759](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L759) | C29FB | JP | J4067 |
| [basic1.asm:814](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L814) | C2A72 | JP | C475A |
| [basic1.asm:815](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L815) | C2A72 | JP | C475A |
| [basic1.asm:875](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L875) | C2AFF | JP | C475A |
| [basic1.asm:927](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L927) | C2B4A | JP | J4067 |
| [basic1.asm:971](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L971) | C2B4A | JP | J4067 |
| [basic1.asm:1318](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1318) | C2E86 | JP | J406D |
| [basic1.asm:1353](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1353) | C2EA1 | JP | J406D |
| [basic1.asm:1646](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1646) | C2F8A | JP | J406D |
| [basic1.asm:1653](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1653) | C2F92 | JP | J4067 |
| [basic1.asm:1695](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1695) | C2FB2 | JP | J406D |
| [basic1.asm:1726](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1726) | C2FCB | JP | J66A7 |
| [basic1.asm:1799](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1799) | C303A | JP | J406D |
| [basic1.asm:1834](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1834) | C3058 | JP | J406D |
| [basic1.asm:1939](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1939) | C30CF | JP | J406D |
| [basic1.asm:2022](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2022) | C314A | JP | J601D |
| [basic1.asm:2028](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2028) | C314A | JP | J601D |
| [basic1.asm:2141](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2141) | C31E6 | JP | J4058 |
| [basic1.asm:2323](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2323) | C3299 | JP | C4EB8 |
| [basic1.asm:2370](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2370) | C3299 | CALL | C4F47 |
| [basic1.asm:2428](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2428) | C334C | JP | J4067 |
| [basic1.asm:2571](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2571) | C340A | CALL | C6678 |
| [basic1.asm:3150](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3150) | C3722 | CALL | C5439 |
| [basic1.asm:3363](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3363) | C383F | JP | J4058 |
| [basic1.asm:3465](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3465) | C383F | JP | J4067 |
| [basic2.asm:925](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L925) | C401C | CALL | CKCNTC |
| [basic2.asm:1055](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1055) | C401C | CALL | TOTEXT |
| [basic2.asm:1071](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1071) | C401C | CALL | C340A |
| [basic2.asm:1084](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1084) | C401C | CALL | TOTEXT |
| [basic2.asm:1106](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1106) | C401C | CALL | C3412 |
| [basic2.asm:1115](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1115) | C401C | CALL | ISFLIO |
| [basic2.asm:1117](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1117) | C401C | CALL | PINLIN |
| [basic2.asm:1131](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1131) | C401C | CALL | ISFLIO |
| [basic2.asm:1626](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1626) | C42B2 | CALL | C3299 |
| [basic2.asm:1813](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1813) | C4524 | CALL | C2F8A |
| [basic2.asm:1822](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1822) | C4524 | CALL | C2EAB |
| [basic2.asm:1825](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1825) | C4524 | CALL | C303A |
| [basic2.asm:1831](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1831) | C4524 | CALL | C2F10 |
| [basic2.asm:1841](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1841) | C4524 | CALL | C303A |
| [basic2.asm:1842](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1842) | C4524 | CALL | C2E71 |
| [basic2.asm:1852](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1852) | C4524 | CALL | C2EF3 |
| [basic2.asm:1857](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1857) | C4524 | CALL | C2FB2 |
| [basic2.asm:1858](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1858) | C4524 | CALL | C2ECC |
| [basic2.asm:1871](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1871) | C4524 | CALL | C2FB2 |
| [basic2.asm:1872](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1872) | C4524 | CALL | C2ECC |
| [basic2.asm:1873](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1873) | C4524 | CALL | C2E71 |
| [basic2.asm:1901](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1901) | C4601 | CALL | ISCNTC |
| [basic2.asm:1929](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1929) | C4601 | CALL | C3412 |
| [basic2.asm:2028](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2028) | C466A | CALL | C2EF7 |
| [basic2.asm:2067](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2067) | C46E8 | JP | C3236 |
| [basic2.asm:2076](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2076) | C46E8 | JP | C2F08 |
| [basic2.asm:2457](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2457) | C4880 | CALL | C2EF3 |
| [basic2.asm:2655](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2655) | C49E5 | CALL | C2EA1 |
| [basic2.asm:2712](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2712) | C4A24 | CALL | C3425 |
| [basic2.asm:2718](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2718) | C4A24 | CALL | ISFLIO |
| [basic2.asm:2748](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2748) | C4A24 | CALL | ISFLIO |
| [basic2.asm:2781](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2781) | C4A24 | CALL | ISFLIO |
| [basic2.asm:2829](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2829) | C4B0E | CALL | C3058 |
| [basic2.asm:2832](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2832) | C4B0E | CALL | INLIN |
| [basic2.asm:2869](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2869) | C4B6C | CALL | TOTEXT |
| [basic2.asm:2891](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2891) | C4B7B | CALL | QINLIN |
| [basic2.asm:2928](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2928) | C4B9F | CALL | QINLIN |
| [basic2.asm:2939](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2939) | C4B9F | CALL | ISFLIO |
| [basic2.asm:2968](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2968) | C4B9F | JP | C3299 |
| [basic2.asm:2985](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2985) | C4B9F | CALL | ISFLIO |
| [basic2.asm:3133](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3133) | C4C67 | CALL | C2F8A |
| [basic2.asm:3195](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3195) | C4C67 | CALL | C303A |
| [basic2.asm:3196](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3196) | C4C67 | CALL | C2F0D |
| [basic2.asm:3203](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3203) | C4C67 | CALL | C2EC1 |
| [basic2.asm:3204](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3204) | C4C67 | CALL | C303A |
| [basic2.asm:3221](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3221) | C4C67 | CALL | C2F0D |
| [basic2.asm:3230](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3230) | C4C67 | CALL | C2FB2 |
| [basic2.asm:3237](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3237) | C4C67 | CALL | C2EB1 |
| [basic2.asm:3238](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3238) | C4C67 | CALL | C2FCB |
| [basic2.asm:3239](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3239) | C4C67 | CALL | C2ECC |
| [basic2.asm:3248](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3248) | C4DB8 | CALL | C2FCB |
| [basic2.asm:3250](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3250) | C4DB8 | CALL | C2EB1 |
| [basic2.asm:3251](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3251) | C4DB8 | CALL | C2FCB |
| [basic2.asm:3252](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3252) | C4DB8 | JP | J3265 |
| [basic2.asm:3260](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3260) | C4DC7 | JP | C3299 |
| [basic2.asm:3303](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3303) | C4DC7 | CALL | C3236 |
| [basic2.asm:3350](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3350) | C4DC7 | CALL | C2F99 |
| [basic2.asm:3382](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3382) | C4E87 | CALL | C2E86 |
| [basic2.asm:3395](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3395) | C4E9B | CALL | C2F08 |
| [basic2.asm:3462](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3462) | C4EB8 | CALL | C2F99 |
| [basic2.asm:3480](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3480) | C4EB8 | CALL | C3058 |
| [basic2.asm:3506](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3506) | C4F2A | CALL | C303A |
| [basic2.asm:3554](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3554) | C4F47 | CALL | C2E9A |
| [basic2.asm:3559](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3559) | C4F47 | CALL | C2F8A |
| [basic2.asm:3577](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3577) | C4F47 | CALL | C2F8A |
| [basic2.asm:3581](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3581) | C4F47 | JP | C323A |
| [basic2.asm:3583](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3583) | C4F47 | JP | C31E6 |
| [basic2.asm:3642](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3642) | C4FB3 | JP | C3236 |
| [basic2.asm:3666](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3666) | C4FCF | JP | C2F99 |
| [basic2.asm:3808](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3808) | C501D | CALL | C2F10 |
| [basic2.asm:3831](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3831) | C501D | CALL | C2F08 |
| [basic2.asm:4076](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4076) | C5212 | CALL | C2F8A |
| [basic2.asm:4132](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4132) | C522E | CALL | ISFLIO |
| [basic2.asm:4133](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4133) | C522E | CALL | ISCNTC |
| [basic2.asm:4150](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4150) | C522E | CALL | C3412 |
| [basic2.asm:4350](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4350) | C5305 | JP | C371E |
| [basic2.asm:4352](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4352) | C5305 | JP | C3722 |
| [basic2.asm:4354](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4354) | C5305 | JP | C3425 |
| [basic2.asm:4517](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4517) | C5439 | CALL | C2E71 |
| [basic2.asm:4519](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4519) | C5439 | CALL | C2FB2 |
| [basic2.asm:4522](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4522) | C5439 | CALL | C2F21 |
| [basic2.asm:4526](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4526) | C5439 | CALL | C2F21 |
| [basic2.asm:4530](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4530) | C5439 | JP | C324E |
| [basic2.asm:4711](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4711) | C54F6 | CALL | C3412 |
| [basic2.asm:4716](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4716) | C54F6 | CALL | C340A |
| [basic2.asm:4834](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4834) | C55A8 | CALL | CALSLT |
| [basic2.asm:4896](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4896) | C55A8 | CALL | CALSLT |
| [basic2.asm:4939](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4939) | C55A8 | JP | CALSLT |
| [basic2.asm:4948](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4948) | C55A8 | CALL | C2EDF |
| [basic2.asm:5140](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5140) | C575A | CALL | C2F8A |
| [basic2.asm:5231](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5231) | C57EA | CALL | SCALXY |
| [basic2.asm:5233](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5233) | C57EA | CALL | MAPXYC |
| [basic2.asm:5234](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5234) | C57EA | CALL | SETC |
| [basic2.asm:5246](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5246) | C57EA | CALL | FETCHC |
| [basic2.asm:5261](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5261) | C57EA | CALL | SCALXY |
| [basic2.asm:5264](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5264) | C57EA | CALL | MAPXYC |
| [basic2.asm:5265](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5265) | C57EA | CALL | READC |
| [basic2.asm:5268](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5268) | C57EA | CALL | C2F99 |
| [basic2.asm:5281](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5281) | C57EA | CALL | STOREC |
| [basic2.asm:5311](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5311) | C5850 | CALL | SETATR |
| [basic2.asm:5420](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5420) | C589B | CALL | SCALXY |
| [basic2.asm:5422](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5422) | C589B | CALL | SCALXY |
| [basic2.asm:5431](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5431) | C589B | CALL | MAPXYC |
| [basic2.asm:5436](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5436) | C589B | CALL | FETCHC |
| [basic2.asm:5440](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5440) | C589B | CALL | NSETCX |
| [basic2.asm:5443](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5443) | C589B | CALL | STOREC |
| [basic2.asm:5444](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5444) | C589B | CALL | DOWNC |
| [basic2.asm:5503](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5503) | C593C | CALL | SCALXY |
| [basic2.asm:5505](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5505) | C593C | CALL | SCALXY |
| [basic2.asm:5537](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5537) | C593C | CALL | MAPXYC |
| [basic2.asm:5550](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5550) | C593C | CALL | SETC |
| [basic2.asm:5610](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5610) | C59C5 | CALL | PNTINI |
| [basic2.asm:5616](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5616) | C59C5 | CALL | MAPXYC |
| [basic2.asm:5636](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5636) | C59C5 | CALL | CKCNTC |
| [basic2.asm:5650](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5650) | C59C5 | CALL | STOREC |
| [basic2.asm:5657](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5657) | C59C5 | CALL | TUPC |
| [basic2.asm:5660](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5660) | C59C5 | CALL | TDOWNC |
| [basic2.asm:5679](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5679) | C59C5 | CALL | FETCHC |
| [basic2.asm:5691](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5691) | C59C5 | CALL | STOREC |
| [basic2.asm:5721](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5721) | C59C5 | CALL | LEFTC |
| [basic2.asm:5750](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5750) | C5ACE | CALL | FETCHC |
| [basic2.asm:5770](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5770) | C5ADC | CALL | SCANR |
| [basic2.asm:5785](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5785) | C5AED | CALL | FETCHC |
| [basic2.asm:5790](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5790) | C5AED | CALL | STOREC |
| [basic2.asm:5795](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5795) | C5AED | CALL | SCANL |
| [basic2.asm:5823](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5823) | C5B11 | CALL | C2F99 |
| [basic2.asm:5824](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5824) | C5B11 | CALL | C2FB2 |
| [basic2.asm:5827](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5827) | C5B11 | CALL | C325C |
| [basic2.asm:5828](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5828) | C5B11 | CALL | C2F8A |
| [basic2.asm:5867](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5867) | C5B11 | CALL | GTASPC |
| [basic2.asm:5880](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5880) | C5B11 | CALL | C2FB2 |
| [basic2.asm:5881](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5881) | C5B11 | CALL | C2E71 |
| [basic2.asm:5888](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5888) | C5B11 | CALL | C3267 |
| [basic2.asm:5891](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5891) | C5B11 | CALL | C325C |
| [basic2.asm:5892](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5892) | C5B11 | CALL | C2F8A |
| [basic2.asm:5898](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5898) | C5B11 | CALL | CKCNTC |
| [basic2.asm:6047](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6047) | C5C48 | CALL | SCALXY |
| [basic2.asm:6049](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6049) | C5C48 | CALL | MAPXYC |
| [basic2.asm:6050](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6050) | C5C48 | CALL | SETC |
| [basic2.asm:6163](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6163) | C5D17 | CALL | C2FB2 |
| [basic2.asm:6177](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6177) | C5D17 | CALL | C325C |
| [basic2.asm:6180](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6180) | C5D17 | CALL | C2EB1 |
| [basic2.asm:6185](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6185) | C5D17 | CALL | C2F99 |
| [basic2.asm:6186](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6186) | C5D17 | CALL | C2FB2 |
| [basic2.asm:6189](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6189) | C5D17 | CALL | C325C |
| [basic2.asm:6190](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6190) | C5D17 | CALL | C2F8A |
| [basic2.asm:6203](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6203) | C5D63 | CALL | C2F21 |
| [basic2.asm:6398](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6398) | C5E87 | CALL | SETATR |
| [basic2.asm:6408](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6408) | C5E91 | CALL | SCALXY |
| [basic2.asm:6674](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6674) | C5F5D | JP | J3297 |
| [basic2.asm:6710](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6710) | C5F5D | CALL | C314A |
| [basic2.asm:6756](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6756) | C5F5D | CALL | C314A |
| [basic2.asm:6786](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6786) | C5F5D | CALL | C3058 |
| [basic2.asm:6980](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6980) | C5F5D | CALL | C3426 |
| [basic2.asm:7043](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7043) | C5F5D | CALL | C3058 |
| [basic2.asm:7185](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7185) | C62A7 | CALL | C2C24 |
| [basic2.asm:7517](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7517) | C643E | CALL | C2EF3 |
| [basic2.asm:7540](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7540) | C643E | CALL | C2EF3 |
| [basic2.asm:7543](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7543) | C643E | CALL | C2EF3 |
| [basic2.asm:7722](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7722) | C652A | CALL | C2F08 |
| [basic2.asm:7728](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7728) | C652A | CALL | C2ED6 |
| [basic2.asm:7729](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7729) | C652A | CALL | C324E |
| [basic2.asm:7731](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7731) | C652A | CALL | C2EE8 |
| [basic2.asm:7733](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7733) | C652A | CALL | C2EDF |
| [basic2.asm:7735](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7735) | C652A | CALL | C2F21 |
| [basic2.asm:7751](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7751) | C652A | CALL | C3172 |
| [basic2.asm:7767](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7767) | C652A | CALL | C2F4D |
| [basic2.asm:7771](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7771) | C652A | CALL | C2EDF |
| [basic2.asm:7779](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7779) | C652A | CALL | C2697 |
| [basic2.asm:7781](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7781) | C652A | CALL | C2F10 |
| [basic2.asm:7783](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7783) | C652A | CALL | C2EEF |
| [basic2.asm:7785](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7785) | C652A | CALL | C2F5C |
| [basic2.asm:7833](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7833) | C652A | JP | J2E79 |
| [basic2.asm:7840](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7840) | C65F5 | CALL | C371E |
| [basic2.asm:7848](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7848) | C65FA | CALL | C3722 |
| [basic2.asm:7856](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7856) | C65FF | CALL | C371A |
| [basic2.asm:7863](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7863) | C6604 | CALL | C3425 |
| [basic2.asm:7971](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7971) | C6658 | CALL | C2EF3 |
| [basic2.asm:7998](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7998) | C667B | CALL | C2EE1 |
| [basic2.asm:8105](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8105) | C66B6 | CALL | C2EDF |
| [basic2.asm:8196](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8196) | C6743 | CALL | C3058 |
| [basic2.asm:8250](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8250) | C67D0 | CALL | C3058 |
| [basic2.asm:8507](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8507) | C68BB | CALL | C3299 |
| [basic2.asm:8553](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8553) | C68E6 | CALL | C3058 |
| [basic2.asm:8649](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8649) | C68E6 | CALL | C3058 |
| [basic2.asm:8668](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8668) | C68E6 | CALL | C2EF3 |
| [basic2.asm:9308](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9308) | C6C71 | CALL | CHGET |
| [basic2.asm:9310](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9310) | C6C71 | CALL | CKCNTC |
| [basic2.asm:9409](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9409) | C6D39 | CALL | ISFLIO |
| [basic2.asm:9469](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9469) | C6D7B | CALL | C3058 |
| [basic2.asm:9575](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9575) | C6D7B | CALL | C3299 |
| [basic2.asm:9577](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9577) | C6D7B | CALL | C3299 |
| [basic2.asm:10124](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10124) | C7182 | JP | GRPPRT |
| [basic2.asm:10147](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10147) | C71A2 | JP | CHPUT |
| [basic2.asm:10307](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10307) | C72A6 | JP | OUTDLP |
| [basic2.asm:10343](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10343) | C72D4 | CALL | TAPIN |
| [basic2.asm:10355](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10355) | C72DE | CALL | TAPOUT |
| [basic2.asm:10367](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10367) | C72E9 | CALL | TAPION |
| [basic2.asm:10369](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10369) | C72E9 | CALL | TAPIOF |
| [basic2.asm:10380](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10380) | C72F8 | CALL | TAPOON |
| [basic2.asm:10409](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10409) | C731C | CALL | LPTOUT |
| [basic2.asm:10435](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10435) | C7331 | CALL | ISFLIO |
| [basic2.asm:10456](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10456) | C7331 | CALL | CHSNS |
| [basic2.asm:10458](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10458) | C7331 | CALL | CHGET |
| [basic2.asm:10559](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10559) | C73CA | JP | WRTPSG |
| [basic2.asm:10583](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10583) | C73E5 | CALL | C2EDF |
| [basic2.asm:10593](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10593) | C73E5 | CALL | GETVCP |
| [basic2.asm:10640](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10640) | C73E5 | CALL | GETVCP |
| [basic2.asm:10657](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10657) | C73E5 | CALL | GETVC2 |
| [basic2.asm:10678](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10678) | C73E5 | CALL | GETVCP |
| [basic2.asm:10704](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10704) | C73E5 | CALL | GETVC2 |
| [basic2.asm:10731](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10731) | C73E5 | CALL | STRTMS |
| [basic2.asm:10742](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10742) | C73E5 | CALL | GICINI |
| [basic2.asm:10767](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10767) | C7510 | CALL | PUTQ |
| [basic2.asm:10784](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10784) | C7521 | CALL | LFTQ |
| [basic2.asm:10849](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10849) | C7586 | CALL | GETVC2 |
| [basic2.asm:10870](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10870) | C759E | CALL | GETVC2 |
| [basic2.asm:10908](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10908) | C75C8 | CALL | GETVC2 |
| [basic2.asm:10951](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10951) | C75FC | CALL | GETVC2 |
| [basic2.asm:11006](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11006) | C763E | CALL | GETVC2 |
| [basic2.asm:11032](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11032) | C763E | CALL | GETVC2 |
| [basic2.asm:11053](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11053) | C763E | CALL | C314A |
| [basic2.asm:11055](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11055) | C763E | CALL | C2FCB |
| [basic2.asm:11056](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11056) | C763E | CALL | C2F0D |
| [basic2.asm:11058](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11058) | C763E | CALL | C2EBE |
| [basic2.asm:11059](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11059) | C763E | CALL | C289F |
| [basic2.asm:11060](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11060) | C763E | CALL | C2F8A |
| [basic2.asm:11130](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11130) | C763E | CALL | GETVC2 |
| [basic2.asm:11236](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11236) | C7766 | CALL | POSIT |
| [basic2.asm:11424](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11424) | C786C | CALL | CNVCHR |
| [basic2.asm:11431](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11431) | C786C | CALL | CNVCHR |
| [basic2.asm:11452](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11452) | C786C | JP | DSPFNK |
| [basic2.asm:11455](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11455) | C786C | JP | ERAFNK |
| [basic2.asm:11508](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11508) | C786C | CALL | FNKSB |
| [basic2.asm:11519](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11519) | C786C | CALL | C3236 |
| [basic2.asm:11559](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11559) | C7911 | CALL | C2E9A |
| [basic2.asm:11576](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11576) | C7940 | CALL | GTSTCK |
| [basic2.asm:11586](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11586) | C794C | CALL | GTTRIG |
| [basic2.asm:11587](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11587) | C794C | JP | C2E9A |
| [basic2.asm:11598](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11598) | C795A | CALL | GTPDL |
| [basic2.asm:11609](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11609) | C7969 | CALL | GTPAD |
| [basic2.asm:11764](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11764) | C7A48 | CALL | GSPSIZ |
| [basic2.asm:11777](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11777) | C7A48 | CALL | FILVRM |
| [basic2.asm:11784](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11784) | C7A48 | CALL | LDIRVM |
| [basic2.asm:11795](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11795) | C7A48 | CALL | GSPSIZ |
| [basic2.asm:11804](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11804) | C7A48 | CALL | LDIRMV |
| [basic2.asm:11823](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11823) | C7AA0 | CALL | CALPAT |
| [basic2.asm:11842](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11842) | C7AA0 | CALL | CALATR |
| [basic2.asm:11851](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11851) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11860](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11860) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11863](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11863) | C7AA0 | CALL | RDVRM |
| [basic2.asm:11866](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11866) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11887](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11887) | C7AA0 | CALL | RDVRM |
| [basic2.asm:11890](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11890) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11903](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11903) | C7AA0 | CALL | GSPSIZ |
| [basic2.asm:11913](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11913) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:12235](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12235) | C7C76 | CALL | INIFNK |
| [basic2.asm:12261](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12261) | C7C76 | CALL | INITIO |
| [basic2.asm:12331](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12331) | C7D29 | CALL | C3412 |
| [basic2.asm:12389](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12389) | C7D75 | CALL | CALSLT |
| [basic2.asm:12446](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12446) | C7D75 | CALL | ENASLT |
| [basic2.asm:12473](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12473) | C7E1E | CALL | RDSLT |

## Ссылки на хуки

| Источник | Предыдущая адресная метка | Хук |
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
