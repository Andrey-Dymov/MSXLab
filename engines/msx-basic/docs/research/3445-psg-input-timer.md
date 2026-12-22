# Прямые обращения psg-input-timer

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Поиск охватывает прямые CALL/JP/RST по именам, ближайшая предыдущая адресная метка служит ориентиром. Косвенные вызовы, хуки и обращения через другие модули требуют отдельного анализа.

| Ближайшая метка | Команда | Цель | Строка |
|---|---|---|---|
| J6CC4 | CALL | CHGET | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L9308) |
| J7347 | CALL | CHSNS | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10456) |
| J7347 | CALL | CHGET | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10458) |
| J73E1 | JP | WRTPSG | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10559) |
| J7502 | CALL | GICINI | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10742) |
| C7940 | CALL | GTSTCK | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11576) |
| J7951 | CALL | GTTRIG | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11586) |
| C795A | CALL | GTPDL | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11598) |
| C7969 | CALL | GTPAD | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11609) |
