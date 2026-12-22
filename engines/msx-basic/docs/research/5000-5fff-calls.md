# Кандидаты входов $5000–$5FFF

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Перечислены метки C из листинга. Это кандидаты входов, а не утверждение о границах функций. Зависимости собраны статически до следующей метки C; метки J могут представлять точки входа другой процедуры. Косвенные вызовы, адреса вычислений и побочные эффекты требуют ручной проверки.

Кандидатов: 96.

| Вход | Прямые внешние цели | Адресные цели |
|---|---|---|
| [$501D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3738) | C2F08, C2F10 | C475A, C485B, C4C5F, C4C64, C517A, C518E, C5193, C51A1, C5EA4, C625E, C6611, C6658, J4055, J4061, J489E, J500E, J5033, J5069, J50AD, J50E9, J50F4, J5156 |
| [$517A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3946) | — | C4F41 |
| [$518E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3966) | — | J5189 |
| [$5193](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3975) | — | J406F |
| [$51A1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L3989) | — | J4055, J51C6, J5EA9, J696E, J77B1, J77BF |
| [$51C9](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4020) | — | C521C |
| [$520E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4063) | — | — |
| [$520F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4069) | — | C4C64 |
| [$5212](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4075) | C2F8A | — |
| [$521B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4087) | — | — |
| [$521C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4093) | — | C4C64 |
| [$521F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4099) | — | C475A, C5212 |
| [$5229](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4110) | — | — |
| [$522E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4117) | C3412, ISCNTC, ISFLIO | C4279, C527B, C5284, C7328, J411E, J411F, J5236, J526D |
| [$527B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4167) | — | C7367 |
| [$5281](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4176) | — | C527B |
| [$5284](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4183) | — | J528F, J5293, J52AE, J52BE, J52C0, J52F8, J530C, J531A, J5361 |
| [$52FB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4265) | — | — |
| [$5305](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4275) | C3425, C371E, C3722 | C46E8, C52FB, C5305, J5293, J52F8, J5300, J5323, J532A, J5336, J5337, J533A, J534E, J5350, J538F, J539A, J53A9, J53AF, J66A7 |
| [$53AE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4390) | — | J53D4 |
| [$53B5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4401) | — | J5293, J53AF, J53C8, J53D0, J53DC |
| [$53E2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4434) | — | C4279, C4295, C475A, C54EA, C6678, J53F7 |
| [$5405](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4459) | — | J5409 |
| [$541C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4479) | — | C4FCF, C5439 |
| [$5423](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4488) | — | C521C, C542F |
| [$542F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4501) | — | C4C64, C5439 |
| [$5439](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4512) | C2E71, C2F21, C2FB2, C324E | J4067 |
| [$5468](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4536) | — | C4295, C475A, C475F, C4769, J4055, J547D, J5496, J54BD |
| [$54C4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4604) | — | C54F6, J54AF, J54CE, J54D5, J54F1 |
| [$54EA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4641) | — | J54F7 |
| [$54F6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4654) | C340A, C3412 | C4295, C4771, C6678, C7323, J54FF, J5508, J5509, J552F, J5537, J5556, J5558, J556A, J557C |
| [$5583](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4745) | — | — |
| [$558C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4759) | — | C4666, J4055 |
| [$5597](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4771) | — | J55A3 |
| [$55A8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4789) | C2EDF, CALSLT | C475A, C4C64, C4EA9, C56EE, C570B, C571C, C64A8, C67D0, C7E1A, C7E2A, C7E2D, C7FB7, J4055, J55BE, J55C3, J55D5, J55D8, J55DB, J5600, J5617, J561A, J561D, J568C, J569F, J56AC, J56B9, J56DC, J56DF, J56E0, J56E2, J5709, J6E6B, J7494 |
| [$56E8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5024) | — | C56EE, J56AE |
| [$56EE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5034) | — | J56EF, J5709 |
| [$570B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5058) | — | — |
| [$5719](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5073) | — | C56E8 |
| [$571C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5081) | — | C5719, C572F, J577A |
| [$572F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5095) | — | C56EE, C570B, J5732, J5773 |
| [$575A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5123) | C2F8A | C475A, C4E9B, C56E8, C575A, C64A8, J5773, J5776 |
| [$5782](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5144) | — | C575A, C625E, J5679 |
| [$579C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5165) | — | C4666, J57C1 |
| [$57AB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5178) | — | C4666, C520F, J57CA, J57DB |
| [$57E5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5217) | — | J57ED |
| [$57EA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5225) | C2F99, FETCHC, MAPXYC, READC, SCALXY, SETC, STOREC | C57AB, C5850, J5801, J5831 |
| [$584D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5291) | — | — |
| [$5850](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5297) | SETATR | C466A, C475A, C521C, C59BC, J5863 |
| [$5871](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5322) | — | — |
| [$587B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5335) | — | — |
| [$5883](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5350) | — | J587A |
| [$588E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5365) | — | — |
| [$5898](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5378) | — | C588E |
| [$589B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5386) | DOWNC, FETCHC, MAPXYC, NSETCX, SCALXY, STOREC | C579C, C57AB, C584D, C5871, C5883, C588E, C5898, C589B, C58FC, J58E0, J5912 |
| [$58FC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5460) | — | C58FC, C593C |
| [$593C](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5502) | MAPXYC, SCALXY, SETC | C5871, C587B, C5883, C5898, C59B4, J595C, J5970, J597F, J5993, J5997, J599A |
| [$59B4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5573) | — | — |
| [$59BC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5588) | — | C475A |
| [$59C5](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5597) | CKCNTC, FETCHC, LEFTC, MAPXYC, PNTINI, STOREC, TDOWNC, TUPC | C475A, C521C, C579C, C584D, C587B, C5AC2, C5ACE, C5AD3, C5ADC, C5AED, C5E91, J59DA, J5A08, J5A0A, J5A1F, J5A26, J5A35, J5A38, J5A69, J5A7A, J5AA4, J5AAF, J5ABF |
| [$5AC2](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5738) | — | — |
| [$5ACE](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5749) | FETCHC | — |
| [$5AD3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5757) | — | C625E |
| [$5ADC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5770) | SCANR | — |
| [$5AED](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5785) | FETCHC, SCANL, STOREC | — |
| [$5B0B](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5806) | — | C587B |
| [$5B11](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5816) | C2E71, C2F8A, C2F99, C2FB2, C325C, C3267, CKCNTC, GTASPC | C475A, C4C64, C520F, C579C, C584D, C59B4, C5C06, C5D17, C5D63, J5A08, J5B66, J5B85, J5BA3, J5BAF, J5BBD, J5BDA, J5BF2 |
| [$5BFA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5948) | — | C5CEB |
| [$5C06](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5963) | — | C587B, C5B0B, C5BFA, C5C48 |
| [$5C48](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5996) | MAPXYC, SCALXY, SETC | C5B0B, C5CCD, C5CDC, J5C4A, J5C70, J5C78, J5C80, J5C86, J5C90, J5C96, J5C9A, J5CAA |
| [$5CCD](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6078) | — | C593C |
| [$5CDC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6090) | — | — |
| [$5CEB](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6107) | — | C5D0A, J5CF6 |
| [$5D0A](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6137) | — | J5D14 |
| [$5D17](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6152) | C2EB1, C2F8A, C2F99, C2FB2, C325C | C475A, C4C64, C5D63, J5D3A |
| [$5D63](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6201) | C2F21 | — |
| [$5D6E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6212) | — | C475A, J566C |
| [$5DB1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6253) | — | C5B0B |
| [$5DB4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6254) | — | J5DFF |
| [$5DB9](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6263) | — | C5B0B |
| [$5DBC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6264) | — | J5DFF |
| [$5DC3](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6269) | — | C5B0B |
| [$5DC6](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6270) | — | J5DFF |
| [$5DCA](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6274) | — | C5B0B, J5DFF |
| [$5DD1](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6279) | — | C5B0B, J5DCC |
| [$5DD8](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6284) | — | C475A, C56E8, C570B, C5719, C587B, C5B0B, C5CCD, C5CDC, C5E66, J5DE6, J5E16, J5E1F, J5E22, J5E31, J5E3D |
| [$5E42](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6343) | — | J5E48 |
| [$5E46](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6346) | — | — |
| [$5E4E](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6352) | — | C5E59 |
| [$5E59](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6359) | — | C475A |
| [$5E66](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6373) | — | C59B4, J5E6E, J5E79 |
| [$5E87](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6396) | SETATR | C475A, C5E59 |
| [$5E91](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6407) | SCALXY | C475A |
| [$5E9F](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6423) | — | — |
| [$5EA4](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6436) | — | C64A7, C64A8, J4055, J5EBC, J5EBD, J5EC5, J5EE0, J5F08, J5F23, J5F36, J5F3A, J5F52, J5F66, J5FA4, J5FBA, J5FE8 |
| [$5F5D](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6543) | C3058, C314A, C3426, J3297 | C4755, C475A, C4AFF, C4C64, C4C65, C5EA4, C6246, C6250, C625E, C6267, C6678, C667B, C67D6, C6868, C7328, J4055, J405E, J406F, J5F61, J5F96, J5FA7, J5FB8, J5FC0, J5FDC, J5FEE, J6005, J601D, J6023, J6043, J604A, J6064, J607D, J6082, J60A5, J60AA, J60AD, J60BF, J60C7, J60D2, J60DC, J60EE, J60F2, J60F6, J60F9, J6136, J613D, J6141, J6144, J615E, J6169, J6173, J6192, J61A9, J61AE, J61CC, J61DC, J61DD, J61F5, J61F9, J61FE, J6209, J620D, J6210, J6211, J623F, J6275 |
