# Перенесённые адреса ROM MSX BASIC 1.0

Эталон — MSX1 PAL BIOS, SHA-1 `e998f0c441f4f1800ef44e42cd1659150206cf79`. Перечислены точки входа, а не все байты их тел. Подробные контракты и неперенесённые области — в [реестре](rom-inventory.md). Сверка проводится с WebMSX; полное совпадение всего ROM и аппаратных вариантов Z80 не утверждается.

| Адрес | JavaScript | Состояние проверки |
|---|---|---|
| `$2EC1` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | 1024 случая для пары $2EC1/$2ECC, регистры и RAM. Все 32-битные входы не исчерпаны. |
| `$2ECC` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | То же, проверка чтения DAC. |
| `$2EE6` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `$3293` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024 случая, A/F/HL, регистры и RAM. |
| `$3295` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `$4EA9` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `$4EAA` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `$4F91` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `$4F9B` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `$4FA5` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `$4FB3` | [equivalence-byte.mjs](../src/rom/equivalence-byte.mjs) | 8192 H/D/F, регистры и RAM. |
| `$4FB7` | [implication-word.mjs](../src/rom/implication-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `$52FB` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `$5305` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `$5583` | [store-token.mjs](../src/rom/store-token.mjs) | Часть 2048 случаев совместного теста с $5597, регистры, стек и RAM. |
| `$5597` | [value-type.mjs](../src/rom/value-type.mjs) | Часть 2048 случаев совместного теста с $5583, все флаги WebMSX, регистры и RAM. Физические варианты Z80 для F3/F5 не проверены. |
| `$55A3` | [value-type.mjs](../src/rom/value-type.mjs) | 1024 случая, A/F, регистры и RAM. |
| `$5E42` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `$5E46` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `$6438` | [trace-on.mjs](../src/rom/trace-on.mjs) | 20 случаев, регистры и RAM. |
| `$6439` | [trace-off.mjs](../src/rom/trace-off.mjs) | 20 случаев, регистры и RAM. |
| `$64A7` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `$64A8` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
