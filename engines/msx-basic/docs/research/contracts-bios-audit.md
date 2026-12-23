# BIOS DCOMPR: сравнение слов для BASIC

Исследована служба BIOS MSX1 PAL, используемая BASIC для поиска строк и кадров FOR. Эталон — локальный PAL ROM SHA-1 `e998f0c441f4f1800ef44e42cd1659150206cf79`; [листинг BASIC](https://github.com/apoloval/msx-system/blob/69710da4868c601c8166aea775df78a451bd6967/base/1.0/basic2.asm), [реализация JavaScript](../../src/core/bios-dcompr.mjs) и [проверка WebMSX](../../tests/oracle/bios-dcompr-check.mjs). Это служба BIOS, а не тело BASIC ROM.

| Диапазон | Контракт |
|---|---|
| `0020–0022` | Публичный вход DCOMPR: `JP $146A`. Входные HL и DE — сравниваемые 16-битные слова; SP указывает на двухбайтовый адрес возврата. |
| `146A–146F` | Сначала вычисляет A = H − D командой `SUB D`. При ненулевом результате сразу возвращается; иначе вычисляет A = L − E командой `SUB E` и возвращается. Z означает равенство слов, C — HL меньше DE при беззнаковом сравнении. Остальные флаги соответствуют последнему 8-битному вычитанию; A содержит его результат, а не результат полного 16-битного вычитания. HL, DE и BC не изменяются; SP увеличивается на два, PC получает адрес возврата со стека. Сама процедура не записывает память. |

Пример потребителя: поиск номера строки BASIC `$4295–$42B3` передаёт номер найденной строки в HL, искомый — в DE; после `RST $20` использует Z и C для выбора совпадения или продолжения поиска. Это не доказывает корректность всего поиска на повреждённой памяти.

Проверка воспроизведена: **48 случаев** (12 пар слов, четыре начальных значения флагов), сравнение PC, SP, A, F, BC, DE, HL, IX/IY и всей RAM `$C000–$FFFF` с WebMSX; обе области оригинального кода проверены побайтно. Прерывания отключены; другие версии BIOS, произвольные адреса стека вне тестовой RAM и все 2³² пары значений не проверены. Отдельно проверялась только процедура до возврата, а не полноценное выполнение всех её вызывающих процедур.

```sh
export MSX_BASIC_ROM_PATH="$HOME/Documents/Development/MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios"
export MSX_BASIC_WEBMSX_PATH="$HOME/Documents/Development/MSXProjects/engines/webmsx-6.0.8/wmsx.js"
export MSX_BASIC_PLAYWRIGHT_PATH="$HOME/Documents/Development/MSXLab/node_modules/playwright/index.mjs"
export MSX_BASIC_CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
node tests/oracle/bios-dcompr-check.mjs
```
