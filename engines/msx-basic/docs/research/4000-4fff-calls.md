# Кандидаты входов $4000–$4FFF

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Перечислены метки C из листинга. Это кандидаты входов, а не утверждение о границах функций. Зависимости собраны статически до следующей метки C; метки J могут представлять точки входа другой процедуры. Косвенные вызовы, адреса вычислений и побочные эффекты требуют ручной проверки.

Кандидатов: 72.

| Вход | Прямые внешние цели | Адресные цели |
|---|---|---|
| [$4001](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L882) | — | C4FCF, C5439 |
| [$400B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L892) | — | C521C, C542F |
| [$4016](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L904) | — | C400B |
| [$401C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L912) | C340A, C3412, CKCNTC, ISFLIO, PINLIN, TOTEXT | C400B, C41ED, C4295, C42B2, C4514, C4769, C485D, C521C, C6678, C6D7B, C7304, C7323, C7374, J402C, J402F, J404C, J4055, J406F, J4087, J4096, J409E, J40C0, J40D3, J40EC, J40EE, J40F1, J4110, J4134, J415B, J415F, J4170, J4173, J4184, J4195, J419F, J41B4, J41C2, J41D7, J41DB, J41EA, J41F4, J4237, J4620, J481C, J62F0, J6401, J6D48 |
| [$41ED](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1196) | — | C4257, C5405, C54EA, C6250, C629A, J4134, J41E7, J41F3, J422E, J4237 |
| [$4253](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1266) | — | — |
| [$4257](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1273) | — | C4257, C466A, J425F, J4261, J4272 |
| [$4279](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1304) | — | C475F, J4055, J4288, J4291 |
| [$4293](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1323) | — | — |
| [$4295](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1330) | — | — |
| [$4298](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1336) | — | C4298 |
| [$42B2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1366) | C3299 | C44DE, C44E0, C4514, C4769, C4EA9, C4EAA, C4EB8, C64A8, J42C2, J42C6, J42D9, J42E9, J42F3, J4301, J4307, J430C, J4316, J4318, J4321, J4326, J4336, J4365, J4366, J4398, J4399, J43A2, J43A3, J43AB, J43C4, J43C6, J43DD, J43E0, J43E5, J43F6, J4406, J441D, J442C, J443A, J4449, J444B, J4450, J4457, J447F, J4493, J4494, J44A2, J44A5, J44B4, J44CC, J44D0, J44D2, J44EB, J44FA, J4509 |
| [$44DE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1706) | — | — |
| [$44E0](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1712) | — | C4EA9, J406F, J43C8, J43CC, J4509, J4511 |
| [$4514](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1749) | — | C4514 |
| [$4524](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1764) | C2E71, C2EAB, C2ECC, C2EF3, C2F10, C2F8A, C2FB2, C303A | C3FE6, C485B, C4880, C4C64, C4C65, C520E, C625E, J406D, J4538, J4554, J458B, J45B2, J45C2, J45E8, J45E9, J45EF, J45F4 |
| [$4601](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1899) | C3412, ISCNTC | C4880, C6389, J4039, J4055, J463F, J4640, J51AD, J55A7 |
| [$4666](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1961) | — | — |
| [$466A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1968) | C2EF7 | C4666, C466A, C46E8, J4683, J469A, J469F, J46AE, J46BB, J46C0, J46DB, J46E0 |
| [$46E8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2053) | C2F08, C3236 | J46FF, J4702, J4712 |
| [$4718](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2082) | — | — |
| [$471B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2089) | — | — |
| [$471E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2096) | — | — |
| [$4721](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2103) | — | C64A7, J4723, J473D, J4748 |
| [$4755](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2144) | — | — |
| [$4756](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2150) | — | C520F |
| [$475A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2157) | — | J406F |
| [$475F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2164) | — | C4666 |
| [$4769](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2173) | — | — |
| [$476A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2179) | — | C4771 |
| [$4771](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2188) | — | C4666, J4780, J479B |
| [$479E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2225) | — | C629A, C62A1, J47AA, J47E7, J6B5B |
| [$47B2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2238) | — | C4769, C47EB, C625E, J4620 |
| [$47E8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2280) | — | C4769 |
| [$47EB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2286) | — | C4295, C4298, C485D, C5583, J4055, J406F, J481C |
| [$4821](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2321) | — | C3FE2, C47E8, C633E, J406F, J4831, J4845 |
| [$485B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2364) | — | — |
| [$485D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2371) | — | J4861, J4864, J4865, J4892 |
| [$4880](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2407) | C2EF3 | C4C64, C517A, C5EA4, C6611, C67EE, J48A1, J48AB, J48D1, J48D2, J48DA, J48DE |
| [$48E4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2466) | — | C4293, C4769, C476A, C521C, C7810, C785C, J4055, J4096, J4646, J481C, J48FB, J490D, J4917, J492E, J4943, J494F, J4950 |
| [$495D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2555) | — | C4769, C47EB, C485B, J4064, J496C, J4985, J4989, J498E, J49A2 |
| [$49AA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2606) | — | C475A, C521C, J406F |
| [$49B5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2616) | — | C475A, C475F, C4769, J4055, J4134, J49D1, J49D2 |
| [$49E5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2645) | C2EA1 | C4666, C47E8, C485B, C4C64, J4646, J49F5, J49FC, J4A0C, J4A0E |
| [$4A1D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2682) | — | J4A29 |
| [$4A24](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2690) | C3425, ISFLIO | C4AFF, C4C64, C521B, C6635, C667B, C6D57, C7328, C7331, J4A29, J4A2E, J4A77, J4A81, J4A89, J4A8D, J4A94, J4AB1, J4AB9, J4ABF, J4AC6, J4AEC, J4AEF, J4AF3, J4AFA, J60B1 |
| [$4AFF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2807) | — | — |
| [$4B0E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2821) | C3058, INLIN | C4B7B, C5EA4, C6638, C6678, C6D55, J404F, J4892, J4B9B, J58A7, J63FE, J6D8F |
| [$4B6C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2865) | TOTEXT | J4B62 |
| [$4B7B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2879) | QINLIN | C6636, C667B, J485A, J4BA4, J63FE |
| [$4B9F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2908) | C3299, ISFLIO, QINLIN | C5EA4, C6639, J485A, J4893, J4B4D, J4BAA, J4BD1, J4BEB, J4BEE, J4BFD, J4C0E, J4C2B, J4C40, J63DE, J63FE, J6D83 |
| [$4C25](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2994) | — | C485B, C4AFF, C6678, J406F, J4BD1, J4C40, J4C57 |
| [$4C5F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3024) | — | — |
| [$4C62](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3033) | — | — |
| [$4C64](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3040) | — | — |
| [$4C65](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3047) | — | — |
| [$4C67](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3053) | C2EB1, C2EC1, C2ECC, C2F0D, C2F8A, C2FB2, C2FCB, C303A | C4C67, C4DC7, C625E, J4055, J406D, J4C93, J4CB3, J4CD5, J4CDD, J4CE4, J4CE6, J4CFD, J4D08, J4D38, J4D50, J4D60, J4D63, J4D6E, J4D73, J4D79, J4D87, J4D9A, J4D9D, J4D9F, J4DA4, J6787 |
| [$4DB8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3246) | C2EB1, C2FCB, J3265 | — |
| [$4DC7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3258) | C2F99, C3236, C3299 | C475A, C4DC7, C4E9B, C4EB8, C4FCF, C521B, C5F5D, C64A8, C6636, C6A6D, J406A, J46B8, J4E07, J4E15, J4E53, J4E56, J4E64, J4E8D, J4EFC, J4F63, J4FD5, J5040, J5803, J6829, J68EB, J6C87, J7347, J7900, J790A, J791B, J7A84, J7B47, J7BCB, J7C3E, J7C43 |
| [$4E87](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3373) | C2E86 | C4C62, C4C67 |
| [$4E9B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3390) | C2F08 | C5EA4 |
| [$4EA9](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3405) | — | — |
| [$4EAA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3411) | — | C4769 |
| [$4EB8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3428) | C2F99, C3058 | C4C62, C4E87, C4EAA, C521C, J4055, J4067, J4ED5, J4EE5, J4EF7, J4F21, J4F37, J4F3B |
| [$4F2A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3501) | C303A | J4F37 |
| [$4F41](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3517) | — | — |
| [$4F47](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3530) | C2E9A, C2F8A, C31E6, C323A | C4C67, J4C76, J4F75, J4F97, J4FA1, J4FAB, J4FB7 |
| [$4FB3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3624) | C3236 | — |
| [$4FC7](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3649) | — | C4FCF |
| [$4FCC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3657) | — | — |
| [$4FCF](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3663) | C2F99 | C4E87, C4FF4, C67D3 |
| [$4FF4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3699) | — | C4FF4, C542F, J5007 |
