# Кандидаты входов $7000–$7FFF

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Перечислены метки C из листинга. Это кандидаты входов, а не утверждение о границах функций. Зависимости собраны статически до следующей метки C; метки J могут представлять точки входа другой процедуры. Косвенные вызовы, адреса вычислений и побочные эффекты требуют ручной проверки.

Кандидатов: 89.

| Вход | Прямые внешние цели | Адресные цели |
|---|---|---|
| [$703F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9928) | — | C6678 |
| [$7182](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10109) | GRPPRT | C475A |
| [$71A2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10128) | CHPUT | C72CD, J6E6B |
| [$71C7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10151) | — | — |
| [$71DB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10162) | — | — |
| [$723F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10219) | — | — |
| [$72A6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10295) | OUTDLP | — |
| [$72BE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10313) | — | — |
| [$72CD](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10331) | — | J6E6B |
| [$72D4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10340) | TAPIN | J72F2, J7300 |
| [$72DE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10351) | TAPOUT | J72F2, J72FF |
| [$72E9](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10363) | TAPIOF, TAPION | J72FF, J73B2 |
| [$72F8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10376) | TAPOON | — |
| [$7304](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10391) | — | C731C |
| [$731C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10409) | LPTOUT | J73B2 |
| [$7323](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10417) | — | — |
| [$7328](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10425) | — | — |
| [$7331](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10435) | CHGET, CHSNS, ISFLIO | C6625, C6821, J7338, J7343, J735A |
| [$7367](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10475) | — | C7331 |
| [$7374](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10488) | — | C6C71, J737C, J738E, J7391, J7397 |
| [$739A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10509) | — | C4601, C629A, C6D7B, J406F, J411E |
| [$73B7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10530) | — | — |
| [$73CA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10547) | WRTPSG | C475A, C521C, J73E1 |
| [$73E5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10568) | C2EDF, GETVC2, GETVCP, GICINI, STRTMS | C475A, C4C64, C6253, C67D0, C7507, C7521, J4055, J56A2, J73FD, J7413, J7439, J7446, J744C, J744D, J7497, J74D4, J74D6, J74F3, J7500, J7502 |
| [$7507](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10751) | — | — |
| [$7510](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10762) | PUTQ | J7512 |
| [$7521](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10781) | LFTQ | — |
| [$7586](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10840) | GETVC2 | J758A, J75DF |
| [$759E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10862) | GETVC2 | J75A4, J75DF |
| [$75BE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10889) | — | J758F, J75DF |
| [$75C8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10902) | GETVC2 | C475A, J75CC, J75DF |
| [$75E2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10923) | — | J75D3, J75DF, J75E6 |
| [$75EF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10931) | — | J75D3, J75DF, J75F3 |
| [$75FC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10939) | GETVC2 | J75DF, J7600, J769C |
| [$7621](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10962) | — | J75DF, J760B, J7632, J7673 |
| [$763E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10981) | C289F, C2EBE, C2F0D, C2F8A, C2FCB, C314A, GETVC2 | C475A, C56EE, C570B, C572F, C7510, C7521, J56A2, J748E, J765A, J7664, J7665, J7666, J767B, J7684, J7687, J76A9, J76C8, J76E0, J76E3, J76EA, J7716, J7721, J7741 |
| [$7758](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11179) | — | — |
| [$775B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11187) | — | J6C35, J7AAF |
| [$7766](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11197) | POSIT | C475A, C521C, C77E8, C77FE, C7C08, J4612, J777A, J778B, J7796, J779F, J77CF, J77E2 |
| [$77E8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11309) | — | C77FE |
| [$77FE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11328) | — | C6331, J4055, J631B, J632B |
| [$7810](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11340) | — | C475A, C542F, J7830, J7833, J7838 |
| [$785C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11397) | — | — |
| [$786C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11415) | C3236, CNVCHR, DSPFNK, ERAFNK, FNKSB | C475A, C4C64, C521C, C67D0, C7328, J77D4, J7877, J7891, J7899, J789B, J789E, J78A6, J78AA, J78AE, J78F5, J78FA, J7932 |
| [$7911](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11536) | C2E9A | C542F, C7C08, J7929, J7933, J7938 |
| [$7940](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11573) | GTSTCK | C521F, J7951, J7966 |
| [$794C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11583) | C2E9A, GTTRIG | C475A, C521F |
| [$795A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11593) | GTPDL | C4FCF, C521F, J7951 |
| [$7969](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11605) | GTPAD | C521F, J7951, J7957, J7966 |
| [$7980](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11623) | — | — |
| [$79CC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11675) | — | — |
| [$7A48](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11749) | FILVRM, GSPSIZ, LDIRMV, LDIRVM | C475A, C4C5F, C6627, C67D0, C7A9F, C7AA0, J6654, J77AB, J7A7D |
| [$7A9F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11811) | — | — |
| [$7AA0](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11817) | CALATR, CALPAT, GSPSIZ, RDVRM, WRTVRM | C475A, C521C, C579C, C7C08, J7AE1, J7AF9, J7B1D, J7B2F |
| [$7B37](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11921) | — | — |
| [$7B5A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11951) | — | — |
| [$7BE2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12043) | — | — |
| [$7BF5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12059) | — | — |
| [$7C08](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12073) | — | C521C, J7C73 |
| [$7C16](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12089) | — | J7C73 |
| [$7C1B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12096) | — | J7C73 |
| [$7C20](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12103) | — | J7C73 |
| [$7C25](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12110) | — | J7C73 |
| [$7C2A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12117) | — | J7C73 |
| [$7C2F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12124) | — | J7C73 |
| [$7C34](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12131) | — | J7C73 |
| [$7C39](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12138) | — | J7C73 |
| [$7C48](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12159) | — | J7C73 |
| [$7C4D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12166) | — | J7C73 |
| [$7C52](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12173) | — | J7C73 |
| [$7C57](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12180) | — | J7C73 |
| [$7C5C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12187) | — | J7C73 |
| [$7C61](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12194) | — | J7C73 |
| [$7C66](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12201) | — | J7C73 |
| [$7C6B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12208) | — | J7C73 |
| [$7C70](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12215) | — | C475A |
| [$7C76](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12221) | INIFNK, INITIO | C6287, C62E5, C7D29, C7D5D, C7D75, C7E6B, J411F |
| [$7D29](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12300) | C3412 | C6678 |
| [$7D5D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12339) | — | J7D60, J7D71 |
| [$7D75](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12363) | CALSLT, ENASLT | C7E1A, C7E2A, J7D7E, J7D82, J7D87, J7DBE, J7DE0, J7DF6, J7E09 |
| [$7E14](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12461) | — | C4601, C629A |
| [$7E1A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12468) | — | C7E1E |
| [$7E1E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12470) | RDSLT | — |
| [$7E2A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12485) | — | — |
| [$7E2D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12492) | — | — |
| [$7E4B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12519) | — | C4601, C475A, C521C, C62A7, C6C1C, C7E6B, J4055 |
| [$7E6B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12539) | — | J6275, J7E72, J7EC2, J7F2F |
| [$7FB7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12761) | — | C7FCB, J7FC8, J7FD9 |
| [$7FCB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12780) | — | — |
