# Кандидаты входов $268C–$392D

Источник [basic1.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Перечислены метки C из листинга. Это кандидаты входов, а не утверждение о границах функций. Зависимости собраны статически до следующей метки C; метки J могут представлять точки входа другой процедуры. Косвенные вызовы, адреса вычислений и побочные эффекты требуют ручной проверки.

Кандидатов: 145.

| Вход | Прямые внешние цели | Адресные цели |
|---|---|---|
| [$268C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L118) | — | J26A0 |
| [$2697](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L130) | — | C2EEF |
| [$269A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L136) | J4067 | C273C, C2759, C276B, C27A3, C27DB, C2F05, J26C1, J26F7 |
| [$26FA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L196) | J4067 | C273C, C2797, J270C, J2716, J272D, J2E7D |
| [$273C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L244) | — | — |
| [$2741](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L251) | J4067 | — |
| [$2759](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L275) | — | — |
| [$2761](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L283) | — | — |
| [$276B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L297) | — | J2774 |
| [$2797](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L332) | — | — |
| [$279A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L338) | — | — |
| [$27A3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L350) | — | J27E2 |
| [$27DB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L400) | — | J27CF, J27DE |
| [$27E6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L412) | J4067 | C2E71, J280C, J2E7D |
| [$282E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L460) | — | C26FA, C2761, C288A, C2EFE, J284A, J2852, J2858, J285D, J2863, J2871 |
| [$288A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L520) | — | J2890 |
| [$289F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L540) | J4058, J4067 | C2761, C279A, C2EFE, J2883, J28C6, J28C9, J28E6, J28F4, J28F6, J2904, J2925, J295F, J2964, J2973, J297C, J2981, J2985, J2E7D |
| [$2993](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L703) | — | C2C32, C2C3B, C2E8D, J29B2 |
| [$29AC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L717) | — | C268C, C2C3B, C2C4D, C2C50, C2C5C, C2C80, C2C88, C2CCC, C2CE1, C30CF, J29EC, J29F5 |
| [$29FB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L751) | J4067 | C289F, C2993, C29AC, C2C6F, C2CCC, C2CDC |
| [$2A14](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L765) | — | C268C, C289F, C2A3C, C2C4D, C2C5C, C2C80 |
| [$2A3C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L785) | — | C289F, C2A6C, C2C2C, C2C32, C2C3B, C2C47, C2C6F, C2CCC, C2CDC |
| [$2A6C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L806) | — | C2C88 |
| [$2A72](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L813) | C475A | C269A, C27E6, C289F, C2C2C, C2C32, C2C38, C2C3B, C2C47, C2C6F, C2CA3, C2CCC, C2CDC, C2E71, C2FCB, C3042, J2A92 |
| [$2AFF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L873) | C475A | C269A, C289F, C2C3B, C2C4D, C2C59, C2CC7, C2CCC, C2CDC, C2CE1, C2E71, J2B23 |
| [$2B4A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L910) | J4067 | C268C, C269A, C289F, C2C32, C2C3B, C2C47, C2C4D, C2C50, C2C5C, C2C67, C2C6F, C2C88, C2C9A, C2CC7, C2CCC, C2CDC, C2CE1, C2F8A, C303A, C304F, J2B6D, J2B70, J2B90, J2BD1 |
| [$2BDF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L977) | — | C26FA, C282E, C2C50, C2C5C, C2C67, C2C6A, C2E71, C2EF7, J2C15 |
| [$2C24](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1007) | — | C2C6A |
| [$2C2C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1015) | — | C269A, C2C50 |
| [$2C32](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1022) | — | C268C, C2C50 |
| [$2C38](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1029) | — | — |
| [$2C3B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1035) | — | C27E6, C289F, C2C50 |
| [$2C47](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1052) | — | C2C50, C2F5C |
| [$2C4D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1059) | — | — |
| [$2C50](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1065) | — | C2C6A |
| [$2C59](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1080) | — | — |
| [$2C5C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1086) | — | C2FCB, J2C53 |
| [$2C67](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1102) | — | — |
| [$2C6A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1108) | — | C2EF7 |
| [$2C6F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1115) | — | C2C59, C2CCC, C2CDC |
| [$2C80](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1127) | — | C2E8D |
| [$2C88](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1136) | — | C27E6, C2C9A, C2CCC, C2CDC |
| [$2C9A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1147) | — | C2C38 |
| [$2CA3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1157) | — | C269A, C2C3B, C2C50, C2C5C, C2C67, J2CB1 |
| [$2CC7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1183) | — | J2CCF |
| [$2CCC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1190) | — | J2CD2 |
| [$2CDC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1207) | — | J2CE4 |
| [$2CE1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1214) | — | J2CE7 |
| [$2E71](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1286) | — | — |
| [$2E82](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1309) | — | C2EA1 |
| [$2E86](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1316) | J406D | J322B |
| [$2E8D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1324) | — | — |
| [$2E97](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1336) | — | C2EA1 |
| [$2E9A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1342) | — | C2F99 |
| [$2EA1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1352) | J406D | C2E71 |
| [$2EAB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1361) | — | J2E78 |
| [$2EB1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1371) | — | — |
| [$2EBE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1385) | — | C2EDF |
| [$2EC1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1391) | — | — |
| [$2ECC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1403) | — | — |
| [$2ED6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1414) | — | — |
| [$2EDF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1428) | — | — |
| [$2EE1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1435) | — | — |
| [$2EE6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1445) | — | — |
| [$2EE8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1453) | — | — |
| [$2EEB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1460) | — | C2EF7 |
| [$2EEF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1468) | — | — |
| [$2EF2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1474) | — | — |
| [$2EF3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1480) | — | — |
| [$2EF7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1487) | — | — |
| [$2EFE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1500) | — | — |
| [$2F05](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1512) | — | — |
| [$2F08](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1518) | — | J2F13 |
| [$2F0D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1526) | — | — |
| [$2F10](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1533) | — | — |
| [$2F21](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1546) | — | C2E71, C2F3B |
| [$2F3B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1569) | — | — |
| [$2F4D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1592) | — | J2E78, J2E79, J2F59 |
| [$2F5C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1607) | — | C2E71, J2F80 |
| [$2F83](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1635) | — | C2F5C, J2E77 |
| [$2F8A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1643) | J406D | — |
| [$2F92](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1652) | J4067 | C305D |
| [$2F99](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1662) | — | — |
| [$2F9C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1670) | — | — |
| [$2FA2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1680) | — | C2F21, C2F99 |
| [$2FB2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1692) | J406D | C2741, C2FC8, C3053, C3752 |
| [$2FC8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1709) | — | — |
| [$2FCB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1715) | J66A7 | C2E8D, C3053, C3221, J2FF6, J3010, J301F, J3023, J3024, J302A |
| [$303A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1797) | J406D | C2FC8 |
| [$3042](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1806) | — | — |
| [$304F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1816) | — | J3055 |
| [$3053](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1824) | — | J2F9E |
| [$3058](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1832) | J406D | — |
| [$305D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1840) | — | C3221, J3074, J3087, J3088, J30B6 |
| [$30BE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1922) | — | C2E71, C2E86, C2E8D, C30CF |
| [$30CF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L1934) | J406D | C269A, C2F99, C324E, J2E7D, J30E0, J3100, J310C, J311E, J3127, J3129 |
| [$314A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2015) | J601D | J3154, J3161, J3164 |
| [$3167](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2039) | — | C3221, J3175 |
| [$3172](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2052) | — | C2EB1, C2FCB, C324E, J2FAF |
| [$3193](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2080) | — | C2E8D, C2EB1, C2F99, C2FCB, C3215, C325C, J31A5, J31B0, J31BF, J31C7, J31C9, J31D8, J321D |
| [$31E6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2139) | J4058 | C3215, C3221, J31B5, J31FD, J3205, J3206 |
| [$3215](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2175) | — | C321C |
| [$321C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2185) | — | C2F99 |
| [$3221](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2193) | — | C2F99, C3221 |
| [$3236](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2213) | — | J2FCC |
| [$323A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2220) | — | C2EDF, C2F9C, C31E6, J321D |
| [$324E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2242) | — | C269A, C3042, C3280 |
| [$3257](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2250) | — | C2E8D, C324E |
| [$325C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2257) | — | C27E6, C3042, C3280 |
| [$3267](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2268) | — | C289F, C3042, C3280 |
| [$3280](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2284) | — | — |
| [$3293](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2298) | — | — |
| [$3295](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2305) | — | — |
| [$3299](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2315) | C4EB8, C4F47 | C273C, C2E86, C2F99, C2FA2, C334C, C3377, J32B3, J32C2, J32D4, J32DD, J32DE, J32F5, J32F6, J3302, J3314, J3318, J331E, J3334, J3347, J334F, J3362, J3370, J3371, J3386 |
| [$334C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2428) | J4067 | C3377, J32B3, J331E, J335F |
| [$3377](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2460) | — | C2FB2, C2FC8, C303A, C3377, J32B3, J3393, J339D, J33C6, J33CC, J33CE, J33D1, J33E3, J33F4, J3406 |
| [$340A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2569) | C6678 | — |
| [$3412](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2578) | — | C2F99, J3441 |
| [$3425](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2593) | — | — |
| [$3426](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2598) | — | C2E86, C2EA1, C36DB, C375F, J342F, J3441, J34A1, J34EF, J34F7 |
| [$345D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2630) | — | C2EE6, C368E, C36B3, C3752, J3477, J348F, J3492, J349A, J34B9, J34C8, J34F0 |
| [$34D6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2706) | — | C27DB, C2E71, C2EE6, C2FC8, C3293, C3295, C3425, C345D, C34D6, C3666, C366E, C3674, C367A, C3686, C368E, C36A0, C36A3, C36B3, C36DB, C3752, C377B, C37A2, J34E2, J34E4, J3513, J351C, J3525, J352A, J352B, J3557, J3559, J355F, J3566, J3581, J35A6, J35B1, J35CB, J35DC, J35E6, J35EF, J35F5, J3628, J362F, J3654, J365D |
| [$3666](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2958) | — | J3667 |
| [$366E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2969) | — | C3674, C36A0 |
| [$3674](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2977) | — | J3670 |
| [$367A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L2986) | — | J367F |
| [$3686](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3000) | — | — |
| [$368E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3010) | — | J3697, J36A1 |
| [$36A0](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3026) | — | J36AB |
| [$36A3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3033) | — | — |
| [$36B3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3050) | — | C36A0, C3752, J36C0, J36CD, J36CE, J370A |
| [$36DB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3084) | — | C36A0, J36E1, J36F4 |
| [$371A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3134) | — | J3724 |
| [$371E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3141) | — | J3724 |
| [$3722](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3148) | C5439 | J372F, J374A |
| [$3752](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3189) | — | — |
| [$375F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3201) | — | C2C5C, C303A |
| [$377B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3221) | — | C2741, C27DB, C3752, C37B4, J378B, J379C |
| [$37A2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3253) | — | C3752 |
| [$37B4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3269) | — | C3752, J37C5 |
| [$37C8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3288) | — | C2C6F, C2CC7, C2CDC, C3042, C3280 |
| [$37D7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3298) | — | C27E6, C2A72, C2B4A, C2C59, C2C5C, C2C67, C2C6F, C2CCC, C2CDC, C304F, C391A, J3826, J382A, J3843, J384D, J385A, J3894 |
| [$383F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3351) | J4058, J4067 | C289F, C2C3B, C2C4D, C2C59, C2C5C, C2C67, C2CCC, C2CE1, C2F99, C2FCB, C303A, C3042, C3221, C390D, J3849, J3854, J3857, J385A, J3869, J3877, J3894, J38A6, J38C3, J38DE, J38F0, J3901 |
| [$390D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3476) | — | C3193 |
| [$391A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic1.asm#L3489) | — | C2C59, C2CC7, C2CDC, C2F5C, C305D, C30CF |
