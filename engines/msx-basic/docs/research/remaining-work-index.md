# Сверка оставшихся работ MSX BASIC — рабочий документ

Источник требований: [ТЗ](../SPEC.md); существующие карточки [#3438](http://localhost:8080/work_packages/3438), [#3441](http://localhost:8080/work_packages/3441), [#3443](http://localhost:8080/work_packages/3443)–[#3446](http://localhost:8080/work_packages/3446). Это незавершённая сверка, не полный перечень процедур.

## Подтверждённое состояние

- Предварительные разборы существуют для 70 плановых блоков; полностью принятых блоков нет. Блоки не равны процедурам. [Карта](completion-overview.md).
- В диапазонах переносов числится 15 776 из 16 384 адресов. Это пересечение адресов с реестром, а не процент проверенных функций. `node scripts/rom-progress.mjs`.
- 684 классифицированных байта данных сопоставлены с отображением PAL ROM в WebMSX; проверка значения не доказывает назначение или использование. [Данные](../rom-data.md).
- [Начальный реестр процедур](../rom-inventory.md) прямо указывает, что не содержит всех процедур. В отдельной [таблице диапазонов](../rom-addresses.md) статус часто указан для группы, а не каждого внутреннего входа.
- `node scripts/rom-contract-audit.mjs`: 6 691 адрес кода не пересекается с адресными полями контрактов. Это диагностический показатель полей реестра, а не количество недописанного кода.
- [BIOS и устройства](completion-bios.md): выборочный перечень; косвенные вызовы, RST, некоторые адреса и хуки требуют сверки. Граф вызовов не считается полным.

- Предварительные индексы вызовов содержат 364 метки C, но метки J, перекрывающиеся входы и данные требуют отдельного разбора; это не итоговое число процедур.
- В OpenProject инвентаризация уже распределена: #3443–#3446 предшествуют #3438, затем следуют #3439 и #3441. Статус карточки сам по себе не доказывает наличие или отсутствие реализации.

## Начальные проверенные записи

| Процедура | Исходник / перенос | Свидетельство | Необходимо завершить | Карточка |
|---|---|---|---|---|
| `$3193–$31E5`, `$3215–$3220` — IMULT | [JS](../../src/rom/basic-integer-multiply.mjs) | [128 случаев и 6 выражений](integer-multiply-3193.md), WebMSX | Полный путь переполнения, пограничные сочетания, пересечения стека, слоты и прерывания | [#3707](http://localhost:8080/work_packages/3707) |
| `$3265–$327F` — подготовка деления | [JS](../../src/rom/basic-single-binary-setup.mjs) | [40 прямых случаев](../../tests/oracle/basic-single-division-setup-check.mjs), [две программы](../../tests/oracle/basic-source-runtime-divide-check.mjs) | Переполнение, ноль и прочие границы в полном контексте | [#3446](http://localhost:8080/work_packages/3446), [#3450](http://localhost:8080/work_packages/3450) |


## Сверка PLAY: страница `$7500–$75FF`

Сверены [листинг и границы](accept-7500.md), [реестр диапазонов](../rom-addresses.md), код и имеющиеся тесты. Внутренние J-входы и границы общих процедур ещё требуют поштучной проверки; перечисление ниже не является полным списком функций.

| Диапазон / роль | Перенос и свидетельство | Остаток и зависимости |
|---|---|---|
| `$7507–$752D` — подготовка и опрос очереди | [basic-play-start.mjs](../../src/rom/basic-play-start.mjs); 360 сравнений этапов WebMSX | BIOS PUTQ/LFTQ, IFF2, прерывания и полная очередь: [#3489](http://localhost:8080/work_packages/3489) |
| `$7586–$759D`, `$75BE–$75FB` — громкость, длина, темп, октава | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs); ранее 280 поэтапных и [360 связанных случаев V/M/S/L/T/O](../../tests/oracle/basic-play-parameter-connected-check.mjs) | Ошибки в полном контексте, очередь и звук: [#3483](http://localhost:8080/work_packages/3483), [#3489](http://localhost:8080/work_packages/3489) |
| `$759E–$75BD`, `$75FC–$763D` — огибающая, пауза, выбор ноты | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs); 200 поэтапных сравнений, часть входит в связный тест выше | Реальные BIOS-вызовы, очередь и воспроизведение: [#3483](http://localhost:8080/work_packages/3483), [#3489](http://localhost:8080/work_packages/3489) |
| `$752E–$755E`, `$755F–$7585` — таблицы PLAY, индексы и периоды | [Данные ROM](../rom-data.md); байты сверены с отображаемым PAL ROM | Проверить назначение и применение всех записей, конечную запись и звук; данные не считать процедурами |


## Сверка входов `$4000–$40FF`

Сопоставлены [листинг и аудит](accept-4000.md), реестр диапазонов, код и существующие отчёты WebMSX. Границы пересекающихся входов ещё уточняются; количество диапазонов здесь не равно числу процедур. Указанные проверки ранее выполнены, в ходе этой сверки не повторялись.

| Вход / роль | Перенос и свидетельство | Остаток / зависимости |
|---|---|---|
| `$3FE2–$4000`, поиск кадра FOR | [basic-find-for-frame.mjs](../../src/rom/basic-find-for-frame.mjs); 120 поисков и 8 указателей | DCOMPR и все состояния стека; `$4000` — байт инструкции, не самостоятельный вход |
| `$4001–$400A`, INP | [basic-small-entries.mjs](../../src/rom/basic-small-entries.mjs); [192 случая](../../tests/oracle/basic-inp-address-flow-check.mjs), порт перехвачен | Настоящие устройства и полный разбор адреса: [#3472](http://localhost:8080/work_packages/3472) |
| `$400B–$4015`, аргументы OUT/WAIT | [basic-port-arguments.mjs](../../src/rom/basic-port-arguments.mjs); 80 поэтапных случаев до зависимостей | `$542F`, `$521C`, SYNCHR, полное вычисление и ошибки: [#3472](http://localhost:8080/work_packages/3472) |
| `$4016–$4038`, OUT/WAIT | [basic-out-wait.mjs](../../src/rom/basic-out-wait.mjs); [48 случаев OUT](../../tests/oracle/basic-out-port-flow-check.mjs), порт перехвачен | Реальные устройства, CKCNTC и цикл WAIT: [#3472](http://localhost:8080/work_packages/3472) |
| `$4039–$406E`, END и входы ошибок | [basic-program-end-error-entry.mjs](../../src/rom/basic-program-end-error-entry.mjs); 48 случаев до очистки/ошибки | H_PRGE, очистка и полный путь ошибки: [#3469](http://localhost:8080/work_packages/3469), [#3470](http://localhost:8080/work_packages/3470) |
| `$406F–$409A`, `$409E–$40A3`, начало ошибки | [basic-error-entry.mjs](../../src/rom/basic-error-entry.mjs); 96 случаев и [54 перекрытия](../../tests/oracle/basic-error-restore-alias-check.mjs) до `$62F0` | Нестандартный H_ERRO, слоты, прерывания и продолжение: [#3469](http://localhost:8080/work_packages/3469) |
| `$409B–$40A3`, тёплый запуск | [basic-warm-restart.mjs](../../src/rom/basic-warm-restart.mjs), reset-basic-stack; часть 72 проверок до приглашения | Реальная конфигурация слотов и непрерывный запуск: [#3443](http://localhost:8080/work_packages/3443) |
| `$40A4–$40D2`, выбор обработчика | [basic-error-handler-select.mjs](../../src/rom/basic-error-handler-select.mjs); 192 случая и 6 программ ON ERROR | Полный пользовательский обработчик и побочные эффекты: [#3469](http://localhost:8080/work_packages/3469) |
| `$40D3–$40F0`, `$7323–$7327`, вывод ошибки | [basic-error-output.mjs](../../src/rom/basic-error-output.mjs); 272 случая до newline/H_ERRP/поиска сообщения | Настоящие хуки и экран: [#3469](http://localhost:8080/work_packages/3469), [#3508](http://localhost:8080/work_packages/3508) |
| `$40F1–$40FF`, поиск сообщения | [find-basic-error-message.mjs](../../src/rom/find-basic-error-message.mjs); 40 случаев до H_ERRF | Продолжение `$4100–$410F`, BIOS TOTEXT и H_CHRG: [#3469](http://localhost:8080/work_packages/3469) |

`$4010` и `$4028` — параметры SYNCHR; `$4009` — байт адреса перехода, не отдельный SYNCHR. [Реестр данных](../rom-data.md).

## Сверка видеодоступа `$7B00–$7BFF`

| Вход / роль | Перенос и свидетельство | Остаток / зависимости |
|---|---|---|
| `$7AF9–$7B36`, продолжение PUT SPRITE | [basic-put-sprite-tail.mjs](../../src/rom/basic-put-sprite-tail.mjs); 288 этапов до вызовов | CALATR, GSPSIZ, RDVRM/WRTVRM, связность с `$7AAF`, ошибки и VRAM: [#3485](http://localhost:8080/work_packages/3485) |
| `$7B37`, `$7B47`, оператор и функция VDP | [basic-vdp-access.mjs](../../src/rom/basic-vdp-access.mjs); 384 этапа и отдельный программный случай VDP(7) | WRTVDP, остальные регистры, ошибки и контексты выражения: [#3479](http://localhost:8080/work_packages/3479) |
| `$7B5A–$7BA2`, BASE | [basic-base-statement.mjs](../../src/rom/basic-base-statement.mjs); 252 этапа до вызовов | Таблица масок, SETTXT/SETGRP/SETMLT, режимы и ошибки: [#3432](http://localhost:8080/work_packages/3432) |
| `$7BA3–$7BCA`, таблица масок | [Данные ROM](../rom-data.md); 20 значений проверены в PAL ROM | Применение всех масок в работающей команде не установлено; данные не считать процедурами |
| `$7BCB–$7BE1`, функция BASE | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); 320 общих этапов BASE/VPOKE/VPEEK | Полный разбор аргумента и ошибки: [#3432](http://localhost:8080/work_packages/3432) |
| `$7BE2–$7BF4`, VPOKE | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); [6 связанных случаев](../../tests/oracle/basic-vpoke-address-boundaries-check.mjs), включая RAM, VRAM и VDP | Другие границы, ошибки, тайминги и кадр: [#3479](http://localhost:8080/work_packages/3479) |
| `$7BF5–$7C07`, VPEEK и проверка адреса | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); [4 случая](../../tests/oracle/basic-vpeek-js-bios-vram-flow-check.mjs) с заранее подготовленным адресом | Полный разбор и ошибки, DCOMPR и RDVRM: [#3479](http://localhost:8080/work_packages/3479) |

Параметры SYNCHR `$7B1E`, `$7B3E`, `$7B63`, `$7BEB` — данные внутри кода; `$7B56` и `$7BFC` — байты адресов, не SYNCHR.

## Критерий для каждой следующей записи

Подтвердить границы и классификацию по листингу и ROM; указать входы, выходы, изменяемое состояние, прямые и косвенные зависимости, ссылку на JS и фактически выполненный тест WebMSX. Непроверенные ветви, устройства, заглушки и расхождения перечислять отдельно, связывать с существующими задачами. Отсутствие ссылки или результата не считать подтверждением отсутствия переноса или проверки.
