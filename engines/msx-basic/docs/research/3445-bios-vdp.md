# Прямые обращения bios-vdp

Источник [basic2.asm](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), ревизия `69710da4868c601c8166aea775df78a451bd6967`. Поиск охватывает прямые CALL/JP/RST по именам, ближайшая предыдущая адресная метка служит ориентиром. Косвенные вызовы, хуки и обращения через другие модули требуют отдельного анализа.

| Ближайшая метка | Команда | Цель | Строка |
|---|---|---|---|
| J7196 | JP | GRPPRT | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10124) |
| J71C3 | JP | CHPUT | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10147) |
| J779F | CALL | POSIT | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11236) |
| C7A48 | CALL | FILVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11777) |
| J7A7D | CALL | LDIRVM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11784) |
| J7A84 | CALL | LDIRMV | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11804) |
| C7AA0 | CALL | CALPAT | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11823) |
| J7AB6 | CALL | CALATR | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11842) |
| J7AB6 | CALL | WRTVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11851) |
| J7AE1 | CALL | WRTVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11860) |
| J7AE1 | CALL | RDVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11863) |
| J7AE1 | CALL | WRTVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11866) |
| J7AF9 | CALL | RDVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11887) |
| J7AF9 | CALL | WRTVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11890) |
| J7B2F | CALL | WRTVRM | [листинг](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11913) |
