# Обращения к BIOS и устройствам — bios-vdp

Статический поиск в basic1 и basic2 по именованным целям CALL/JP/JR/RST. Предыдущая метка C указана как ориентир, принадлежность вызова проверяется вручную. Косвенные переходы, адресные вызовы и цепочки через вспомогательные процедуры не входят в этот перечень.

| Файл и строка | Ближайшая C-метка | Команда | Цель |
|---|---|---|---|
| [basic2.asm:1117](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L1117) | C401C | CALL | PINLIN |
| [basic2.asm:2832](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2832) | C4B0E | CALL | INLIN |
| [basic2.asm:2891](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2891) | C4B7B | CALL | QINLIN |
| [basic2.asm:2928](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L2928) | C4B9F | CALL | QINLIN |
| [basic2.asm:4834](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4834) | C55A8 | CALL | CALSLT |
| [basic2.asm:4896](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4896) | C55A8 | CALL | CALSLT |
| [basic2.asm:4939](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L4939) | C55A8 | JP | CALSLT |
| [basic2.asm:5234](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5234) | C57EA | CALL | SETC |
| [basic2.asm:5246](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5246) | C57EA | CALL | FETCHC |
| [basic2.asm:5265](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5265) | C57EA | CALL | READC |
| [basic2.asm:5436](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5436) | C589B | CALL | FETCHC |
| [basic2.asm:5550](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5550) | C593C | CALL | SETC |
| [basic2.asm:5679](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5679) | C59C5 | CALL | FETCHC |
| [basic2.asm:5750](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5750) | C5ACE | CALL | FETCHC |
| [basic2.asm:5785](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L5785) | C5AED | CALL | FETCHC |
| [basic2.asm:6050](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L6050) | C5C48 | CALL | SETC |
| [basic2.asm:10124](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10124) | C7182 | JP | GRPPRT |
| [basic2.asm:10147](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10147) | C71A2 | JP | CHPUT |
| [basic2.asm:10307](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10307) | C72A6 | JP | OUTDLP |
| [basic2.asm:10409](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L10409) | C731C | CALL | LPTOUT |
| [basic2.asm:11236](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11236) | C7766 | CALL | POSIT |
| [basic2.asm:11777](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11777) | C7A48 | CALL | FILVRM |
| [basic2.asm:11784](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11784) | C7A48 | CALL | LDIRVM |
| [basic2.asm:11804](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11804) | C7A48 | CALL | LDIRMV |
| [basic2.asm:11823](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11823) | C7AA0 | CALL | CALPAT |
| [basic2.asm:11842](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11842) | C7AA0 | CALL | CALATR |
| [basic2.asm:11851](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11851) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11860](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11860) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11863](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11863) | C7AA0 | CALL | RDVRM |
| [basic2.asm:11866](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11866) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11887](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11887) | C7AA0 | CALL | RDVRM |
| [basic2.asm:11890](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11890) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:11913](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L11913) | C7AA0 | CALL | WRTVRM |
| [basic2.asm:12261](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12261) | C7C76 | CALL | INITIO |
| [basic2.asm:12389](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12389) | C7D75 | CALL | CALSLT |
| [basic2.asm:12446](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12446) | C7D75 | CALL | ENASLT |
| [basic2.asm:12473](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm#L12473) | C7E1E | CALL | RDSLT |
