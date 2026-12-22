# Кандидаты входов $6000–$6FFF

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Перечислены метки C из листинга. Это кандидаты входов, а не утверждение о границах функций. Зависимости собраны статически до следующей метки C; метки J могут представлять точки входа другой процедуры. Косвенные вызовы, адреса вычислений и побочные эффекты требуют ручной проверки.

Кандидатов: 107.

| Вход | Прямые внешние цели | Адресные цели |
|---|---|---|
| [$6246](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7074) | — | — |
| [$6250](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7086) | — | C6267 |
| [$6253](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7092) | — | J6256 |
| [$625E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7107) | — | — |
| [$6267](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7118) | — | C4253, J406F, J6275 |
| [$6286](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7141) | — | — |
| [$6287](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7147) | — | C6439 |
| [$629A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7162) | — | — |
| [$62A1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7171) | — | — |
| [$62A7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7178) | C2C24 | C62E5, C636E, C63C9, C6C1C |
| [$62E5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7208) | — | C4AFF, C7304, J6329, J6338, J634F |
| [$6331](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7269) | — | J6362 |
| [$633E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7284) | — | J6348, J634F |
| [$6358](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7319) | — | J6360, J6362 |
| [$636E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7343) | — | — |
| [$6389](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7365) | — | C625E, C6331, C6358, J47CF, J63A1, J63A6, J63A8 |
| [$63C9](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7414) | — | C4295, C4769, J481C, J63DD |
| [$63E3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7434) | — | J77A5 |
| [$63E6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7442) | — | J63F4 |
| [$63EA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7450) | — | C6C1C, C7304, C7323, J40FD, J411E, J6414 |
| [$6424](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7484) | — | J406F |
| [$6438](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7498) | — | — |
| [$6439](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7505) | — | — |
| [$643E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7513) | C2EF3 | C475A, C5EA4, J406D, J6474 |
| [$6477](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7553) | — | C5EA4, C6477, J648F |
| [$64A7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7596) | — | — |
| [$64A8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7602) | — | — |
| [$64AF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7612) | — | C4601, C4756, C475A, C542F, C62A1, C7E6B, J4055, J6275, J64E5, J64EC |
| [$6527](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7696) | — | — |
| [$652A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7702) | C2697, C2ED6, C2EDF, C2EE8, C2EEF, C2F08, C2F10, C2F21, C2F4D, C2F5C, C3172, C324E, J2E79 | C3FE2, C4601, C5EA4, C652A, C67D0, C67D7, J405B, J4067, J45FD, J6549, J656B, J6594, J65A5, J65B6, J65DE |
| [$65F5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7840) | C371E | J6607 |
| [$65FA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7848) | C3722 | J6607 |
| [$65FF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7856) | C371A | J6607 |
| [$6604](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7863) | C3425 | C6635, C67D3 |
| [$6611](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7873) | — | C662A, C668E, C67C7 |
| [$6625](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7892) | — | — |
| [$6627](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7898) | — | C668E |
| [$662A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7904) | — | — |
| [$6635](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7918) | — | — |
| [$6636](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7924) | — | — |
| [$6638](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7930) | — | — |
| [$6639](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7936) | — | C4666, C662A, J663C, J6648 |
| [$6658](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7966) | C2EF3 | J406F |
| [$6678](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7991) | — | C6635 |
| [$667B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L7997) | C2EE1 | C67D3, C7331, J6682 |
| [$668E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8013) | — | J406F, J66A9 |
| [$66B6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8045) | C2EDF | C6743, J66E1, J66F4, J66FA, J6719, J671A, J6742, J6763 |
| [$6743](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8129) | C3058 | C4DC7, C6253, C6627, C67BF, C67D6, C67D7, J406F, J6654, J66B9 |
| [$67BF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8224) | — | — |
| [$67C7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8237) | — | J67C8 |
| [$67D0](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8250) | C3058 | — |
| [$67D3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8256) | — | — |
| [$67D6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8262) | — | — |
| [$67D7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8268) | — | C67EE, J67EC |
| [$67EE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8289) | — | — |
| [$67FF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8305) | — | — |
| [$6803](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8312) | — | C67D0 |
| [$680B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8323) | — | — |
| [$680F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8330) | — | C475A, C6803 |
| [$681B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8344) | — | C521F, C6625 |
| [$6821](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8351) | — | C4C64, C521C, C521F, C680F, C684D, J6654, J6841, J6844 |
| [$6848](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8385) | — | C521F |
| [$684D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8392) | — | C6627, J6825 |
| [$6861](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8410) | — | C68E3 |
| [$6868](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8415) | — | C662A, C668E, C67C7, C67D7, J6654, J6870 |
| [$6891](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8448) | — | C68E3, J6865 |
| [$689A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8459) | — | C475A, C68E6, C69E4 |
| [$68BB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8488) | C3299 | C4FCF, C6803 |
| [$68E3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8521) | — | — |
| [$68E6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8529) | C2EF3, C3058 | C475A, C4C5F, C4C62, C4C64, C521C, C521F, C5EA4, C6611, C67D0, C67D6, C69E4, J6906, J695A, J695D, J6966, J6993, J69C3 |
| [$69E4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8738) | — | C521C, J69EF |
| [$69F2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8752) | — | C66B6, C67D3, J4FC1 |
| [$6A0E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8768) | — | C4C64, C67D0, C6F15, J6A29, J6A3B, J6A47, J6A4A, J6A4D, J6A61, J6E6B |
| [$6A6A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8835) | — | C521F |
| [$6A6D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8841) | — | J6A99, J6E7D, J6E80 |
| [$6A9E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8880) | — | C4666, C521C |
| [$6AAA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8892) | — | C6A6D, J6E77 |
| [$6AB7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8902) | — | C4666, C521C, C6A0E, J6ADC, J6AE3, J6AE4, J6E7D |
| [$6AFA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8951) | — | C6A6D, C6F8F, J4055, J6E6E, J6E80 |
| [$6B24](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L8982) | — | C6A6D, C6CEA, C6F8F, J6B30, J6B41, J6B4A, J6CF3, J6E80 |
| [$6B5D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9024) | — | — |
| [$6B5E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9030) | — | C6287, C6A0E, C6AAA, C6AFA, J4134, J6B76, J6BD4 |
| [$6BA3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9076) | — | C4666, C521C, C522E, C6A0E, C6AFA, J6BB7, J6BC2, J6BCE, J6BEA, J6C02, J6E6B |
| [$6C14](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9166) | — | J6BE7 |
| [$6C1C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9174) | — | J6BE7 |
| [$6C2A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9186) | — | — |
| [$6C2F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9193) | — | C475A, C6A9E, C6F8F, J6C41, J6E6B |
| [$6C48](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9215) | — | C6C62, C6F8F, J6C57, J6E6B, J72FF |
| [$6C62](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9235) | — | — |
| [$6C71](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9250) | CHGET, CKCNTC | C475A, C521C, C6627, C6A9E, C6C62, C6C71, C6F8F, J6654, J6C7F, J6CB0, J6CB3, J6CC4, J6CD0, J6CE2, J6E80, J6E83, J7300 |
| [$6CEA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9332) | — | C6CF5, C6CFB |
| [$6CF5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9343) | — | — |
| [$6CFB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9353) | — | — |
| [$6D03](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9362) | — | C6A6A, J6D2B, J6D30, J6D36 |
| [$6D14](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9374) | — | C6A6A, J6D2B, J6D30, J6D36 |
| [$6D25](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9386) | — | C6A6A, C6F8F, J6E77, J6E80 |
| [$6D39](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9398) | ISFLIO | C6A6A, C6B24, J4640, J6D30, J6D36, J6E71 |
| [$6D55](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9419) | — | — |
| [$6D57](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9425) | — | C521B, C6AAA, J6D76, J6D79, J6E7D |
| [$6D7B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9453) | C3058, C3299 | C5EA4, C6638, C6B24, C6C62, C6C71, C6D55, C6E61, C6F8F, J6DA3, J6DA6, J6DB4, J6DC6, J6DCB, J6DDC, J6DFC, J6E08, J6E0D, J6E16, J6E27, J6E30, J6E3C, J6E41, J6E53, J6E80, J6E83 |
| [$6E61](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9585) | — | J406F, J6E42 |
| [$6E92](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9632) | — | C6A0E, C6F0B, J6E6B, J6EB9, J6FD7 |
| [$6EC6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9669) | — | C6A0E, C6B24, C6F0B, J6E6B, J6EE3, J6EE8, J6F06, J7014 |
| [$6F0B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9720) | — | C4C64, C5439 |
| [$6F15](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9731) | — | C4EA9, J55F8, J6E6B, J6F24, J6F2E, J6F37, J6F3D, J6F4A, J6F59, J6F63, J6F67 |
| [$6F8F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9817) | — | J564A |
| [$6FB7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9851) | — | — |
