# Исследование MSX BASIC 1.0

Отдельный прикладной интерпретатор: [каталог команд для аудита](application-basic-standards-catalog.md), [первичный ограниченный прогон программ](application-basic-corpus-results.json), [незавершённые вопросы](application-basic-open-issues.md). Совпадение имени или успешный запуск до остановки не означает полной совместимости.

[Каталог проверки команд прикладного BASIC](application-basic-standards-catalog.md): список MSX1 и Disk BASIC, ссылки на описание и поисковые ориентиры в исходниках и тестах; подтверждение поведения ведётся отдельно.

[Рабочий список сверки процедур и остатка](remaining-work-index.md): промежуточные доказательства и ограничения.

Исследовательские материалы первоначально собраны в ветке `task/msx-basic-research` и перенесены в основную ветку; основное ТЗ — [SPEC.md](../SPEC.md). Реестр процедур ведётся отдельно в `docs/rom-inventory.md`.

Каталог внешних справочников и локальных копий: [источники по ROM и BIOS](../reference-catalog.md). Грубые оценки по десяти направлениям: [глобальный прогресс](../global-progress.md).

[Конечная карта остатка ROM](completion-overview.md): 70 плановых блоков, статус приёмки и ограничения подсчёта.

[Аудит связи диапазонов с контрактами](rom-contract-audit.md): воспроизводимое сопоставление адресных полей и ограничения такой проверки.

[Подключение устройств существующего WebMSX](webmsx-devices.md): проверка портов VDP и PSG без исполнения Z80 и оставшиеся границы интеграции.

[Инициализация шрифта SCREEN](screen-init-font-boundary.md): исследованные вызовы и ещё не перенесённые продолжения.

Проверенные контракты: [OUT и WAIT](contracts-4000-batch.md), [DEF USR](contracts-5000-batch.md), [вход CHPUT](contracts-chput-batch.md).

Продолжение проверки контрактов: [ошибки BASIC](contracts-4000-next.md), [DEF FN](contracts-5000-next.md), [кассета и GRP/CRT](contracts-7000-next.md).

Дополнительные контракты: [строки и токенизация](contracts-4000-third.md), [вызов FN](contracts-5000-third.md), [стек и события](contracts-6000-third.md).

Следующая сверка: [FOR](contracts-4500-next.md), [PEEK/POKE и RENUM](contracts-5400-next.md), [строки, FRE и имя файла](contracts-6800-next.md).

Контракты [чтения символа и числовых токенов](contracts-4600-next.md) и [графических координат и LINE](contracts-5600-next.md).

Контракты [логических операций](contracts-4700-next.md), [графических операторов](contracts-5700-next.md) и [ввода файлов](contracts-6d00-next.md).

Контракты [сравнений и double](contracts-4800-next.md), [DRAW](contracts-5a00-next.md) и [BLOAD/BSAVE и устройств](contracts-6e00-next.md).

Контракты [арифметики и USR](contracts-4900-next.md), [строковых функций](contracts-6500-next.md) и [подготовки голосов PLAY](contracts-7000-more.md): отдельные входы и ограничения проверок.

Проверены [связанные сравнения строк](string-compare-connected.md) и [граничные координаты LINE BF](contracts-graphics-boundary-flow.md).

Проверены переходы рантайма к BIOS для [STICK/TRIG](stick-trig-runtime-bios.md) и [INKEY$](inkey-runtime-bios.md).

Новые частичные контракты: [сравнение строк](contracts-strings-audit.md), [заполнение LINE BF](contracts-graphics-audit.md), [сравнение слов BIOS DCOMPR](contracts-bios-audit.md).

Дополнительные исследования: [границы запуска BASIC и BIOS](basic-init-boundaries.md), [родственный Microsoft BASIC 6502 и C-порт](microsoft-6502-cport.md).

## Состояние десяти шагов

| Шаги | Материалы | Состояние |
|---|---|---|
| 1–2. Эталон ROM и запуск BASIC | [Эталон](3435-reference.md) | Хеш, параметры, загрузка и программа STARS.BAS проверены. Отображение WebMSX отличается на 21 байт BIOS. |
| 3–6. Четыре диапазона BASIC `$4000–$7FFF` | [Обзор](3435-3446-observations.md), `4000-4fff*.md`, `5000-5fff*.md`, `6000-6fff*.md`, `7000-7fff*.md` | Составлены индексы адресных меток, предполагаемых входов, прямых целей и явных обращений к памяти. Контракты и косвенные вызовы исследованы частично. |
| 7. Таблицы `$392E–$3FFF` | [Таблицы](392e-3fff.md), [слова и обработчики](3444-keyword-handlers.md), [токенизатор](3443-tokenizer-42b2.md) | Проверены 136 указателей, 163 слова, таблицы операторов и сообщений. Для 17 строк выполнены пробы кодирования. Полная семантика вычислителя и токенизатора остаётся открытой. |
| 8. Математика и строки ниже `$392E` | [Обзор](3435-3446-observations.md), `268c-392d*.md`, [ветвь `$268C`](3446-double-sub-zero.md), [строковый дескриптор](3446-string-descriptor.md) | Составлены индексы. На эталоне проверены ветви с нулевыми ARG и DAC. Контракты других ветвей и форматы чисел исследованы частично. |
| 9–10. BIOS, VDP, PSG, клавиатура и таймер | [Внешние вызовы и хуки](3445-all-externals.md), [системные символы](3445-system-symbols.md), [граница устройств](3445-hardware-boundary.md), [обзор](3435-3446-observations.md) | Найдены прямые ссылки и описана цепочка INTERVAL/BIOS. Косвенные вызовы и поведение устройств требуют дополнительного исследования. |

Указатели C/J и ближайших C-меток в автоматических отчётах — ориентиры из листинга. Нельзя считать их точными границами процедур без ручного анализа.

## Проверки

Из корня репозитория выполняются тесты исследовательских инструментов:

```sh
python3 -B -m unittest discover -s engines/msx-basic/docs/research/tools -p 'test_*.py'
```

Для `tools/compare_webmsx.cjs`, `tools/verify_basic_boot.cjs`, `tools/probe_tokenizer.mjs`, `tools/probe_double_sub_zero.mjs`, `tools/probe_double_dac_zero.mjs`, `tools/probe_string_descriptor.mjs` нужны локальные пути в переменных `MSX_BASIC_ROM_PATH`, `MSX_BASIC_WEBMSX_PATH`, `MSX_BASIC_PLAYWRIGHT_PATH`, `MSX_BASIC_CHROME_PATH`. Сценарии загрузки и выполнения также используют `MSX_BASIC_TEST_DISK_PATH`, указывающий на `STARS.DSK`. Сценарии работают с изолированной копией машины и читают носитель в память. `verify_basic_boot.cjs` не требует отдельный путь ROM, поскольку запускает встроенный ROM WebMSX.

Исходные PAL ROM, WebMSX, аннотированные листинги и тестовый диск в Git не включены. Конкретные пути и контрольные суммы указаны в [описании эталона](3435-reference.md) и [ТЗ](../SPEC.md). Исследовательские тесты с реальными файлами требуют наличия локальных материалов.

- [Начальный образ рабочей области $7F27–$7FB6](rom-workarea-image.md): код, данные и копирование в RAM.
- [Сопоставление с Microsoft BASIC 6502 и C-портом](microsoft-6502-comparison.md): отличия и сценарии проверки MSX.

- [Эксперимент с C-версией BASIC 6502: классификация и план](../../src/experiments/basic-6502/README.md).

- [Прикладной BASIC: отдельный интерпретатор и план](../../src/experiments/application-basic/README.md).
