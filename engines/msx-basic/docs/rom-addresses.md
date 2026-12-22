# Перенесённые адреса ROM MSX BASIC 1.0

Эталон — MSX1 PAL BIOS, SHA-1 `e998f0c441f4f1800ef44e42cd1659150206cf79`. Указаны входы и диапазоны инструкций их тел включительно. Условные выходы и переходы отмечены общим диапазоном, несмежные участки перечислены отдельно. Перекрытия сохраняются, поскольку разные входы могут использовать общий код. Подробные контракты и неперенесённые области — в [реестре](rom-inventory.md). Сверка проводится с WebMSX; полное совпадение всего ROM и аппаратных вариантов Z80 не утверждается.

| Диапазон ROM | JavaScript | Состояние проверки |
|---|---|---|
| `2EC1–2ECB` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | 1024 случая для пары $2EC1/$2ECC, регистры и RAM. Все 32-битные входы не исчерпаны. |
| `2ECC–2ED5` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | То же, проверка чтения DAC. |
| `2EE6–2EE7` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `3293–3294` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024 случая, A/F/HL, регистры и RAM. |
| `3295–3296` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `46E0–46E5` | [numeric-token-character.mjs](../src/rom/numeric-token-character.mjs) | 256 байтов × 4 варианта F, регистры и RAM. Верхняя граница символа задаётся вызывающим кодом. |
| `4EA9–4EB2` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `4EAA–4EB2` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `4F91–4F96` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4F9B–4FA0` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4FA5–4FAA` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4FB3–4FB6` | [equivalence-byte.mjs](../src/rom/equivalence-byte.mjs) | 8192 H/D/F, регистры и RAM. |
| `4FB7–4FC0` | [implication-word.mjs](../src/rom/implication-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `52FB–5304` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5305–530B, 5300–5304` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5583–558B` | [store-token.mjs](../src/rom/store-token.mjs) | Часть 2048 случаев совместного теста с $5597, регистры, стек и RAM. |
| `5597–55A6` | [value-type.mjs](../src/rom/value-type.mjs) | Часть 2048 случаев совместного теста с $5583, все флаги WebMSX, регистры и RAM. Физические варианты Z80 для F3/F5 не проверены. |
| `55A3–55A6` | [value-type.mjs](../src/rom/value-type.mjs) | 1024 случая, A/F, регистры и RAM. |
| `588E–5897` | [exchange-graphics-y.mjs](../src/rom/exchange-graphics-y.mjs) | 120 сочетаний DE/GYPOS/F, регистры и RAM. Перекрытие стека с GYPOS проверено локально. |
| `5E42–5E45, 5E48–5E4C` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5E46–5E4C` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `63DE–63E2` | [data-pointer.mjs](../src/rom/data-pointer.mjs) | 20 сочетаний памяти/F. Значения HL/DE фиксированы. |
| `6438–643D` | [trace-on.mjs](../src/rom/trace-on.mjs) | 20 случаев, регистры и RAM. |
| `6439–643D` | [trace-off.mjs](../src/rom/trace-off.mjs) | 20 случаев, регистры и RAM. |
| `64A7–64AE` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `64A8–64AE` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `6CFB–6D02` | [channel-position.mjs](../src/rom/channel-position.mjs) | 36 случаев, включая переполнение и половинный перенос, регистры и RAM. |
| `6D79–6D7A` | [channel-byte.mjs](../src/rom/channel-byte.mjs) | 256 байтов × 4 варианта F, регистры и RAM. |
| `7343–7346` | [tty-position.mjs](../src/rom/tty-position.mjs) | 20 сочетаний A/F, регистры и RAM. |
