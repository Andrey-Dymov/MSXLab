# Сверка оставшихся работ MSX BASIC — рабочий документ

Источник требований: [ТЗ](../SPEC.md); существующие карточки [#3438](http://localhost:8080/work_packages/3438), [#3441](http://localhost:8080/work_packages/3441), [#3443](http://localhost:8080/work_packages/3443)–[#3446](http://localhost:8080/work_packages/3446). Это незавершённая сверка, не полный перечень процедур.

## Подтверждённое состояние

- Предварительные разборы существуют для 70 плановых блоков; полностью принятых блоков нет. Блоки не равны процедурам. [Карта](completion-overview.md).
- В диапазонах переносов числится 15 776 из 16 384 адресов. Это пересечение адресов с реестром, а не процент проверенных функций. `node scripts/rom-progress.mjs`.
- 757 классифицированных байтов данных сопоставлены с отображением PAL ROM в WebMSX: 684 в основном диапазоне `$4000–$7FFF` и 73 в нижней области для SIN. Проверка значения не доказывает назначение или использование. [Данные](../rom-data.md). В основном диапазоне 76 адресов данных пересекаются с диапазонами JavaScript, а 608 находятся вне них. Объединение диапазонов кода и записанных данных покрывает 16 384 адреса основного ROM; это учёт, не доказательство корректной классификации или готовности.
- [Начальный реестр процедур](../rom-inventory.md) прямо указывает, что не содержит всех процедур. В отдельной [таблице диапазонов](../rom-addresses.md) статус часто указан для группы, а не каждого внутреннего входа.
- `node scripts/rom-contract-audit.mjs`: 6 691 адрес кода не пересекается с адресными полями контрактов. Это диагностический показатель полей реестра, а не количество недописанного кода.
- [BIOS и устройства](completion-bios.md): выборочный перечень; косвенные вызовы, RST, некоторые адреса и хуки требуют сверки. Граф вызовов не считается полным.

- Предварительные индексы вызовов содержат 364 метки C, но метки J, перекрывающиеся входы и данные требуют отдельного разбора; это не итоговое число процедур.
- В OpenProject инвентаризация уже распределена: #3443–#3446 предшествуют #3438, затем следуют #3439 и #3441. Статус карточки сам по себе не доказывает наличие или отсутствие реализации.

## Остаток текущей сверки

1. **Эталон и результаты:** [#3435](http://localhost:8080/work_packages/3435), [#3441](http://localhost:8080/work_packages/3441). Для каждой группы свидетельств указать ROM, конфигурацию и границы; где версия WebMSX прежнего запуска не подтверждена — отметить это. Завершение: нет неподписанных утверждений о полной проверке.
2. **Входы и контракты:** [#3443](http://localhost:8080/work_packages/3443), [#3446](http://localhost:8080/work_packages/3446), затем [#3438](http://localhost:8080/work_packages/3438). Сопоставить каждую установленную процедуру и важный отдельный вход с контрактом, JS и тестом либо явно указать «не установлено». Завершение: записи содержат назначение, входы, выходы, состояние, вызовы и ошибки или конкретное неизвестное; внутренние метки классифицированы без автоматического объявления процедурами.
3. **Данные и потребители:** [#3444](http://localhost:8080/work_packages/3444). Сверить таблицы, встроенные параметры и пересечения с кодом; указать известных потребителей и неизвестные косвенные обращения. Завершение: каждому выявленному диапазону назначена роль или открыт конкретный вопрос.
4. **BIOS и устройства:** [#3445](http://localhost:8080/work_packages/3445), затем [#3439](http://localhost:8080/work_packages/3439). Найти RST, числовые и косвенные переходы, определить границу BASIC/BIOS/устройств и отметить проверки либо неизвестные места. Завершение: каждый выявленный вызов привязан к контракту, допустимому сервису или конкретному остатку.
5. **Итог без дублей:** [#3438](http://localhost:8080/work_packages/3438), [#3441](http://localhost:8080/work_packages/3441). Для каждой записи собрать конкретный остаток и существующую карточку с зависимостями; проверяемые показатели разделить по учёту, реализации и тестам. Завершение: нет неподтверждённых «готово», дублирующих задач и неразобранных противоречий. Приёмка самого готового BASIC [#3516](http://localhost:8080/work_packages/3516) — отдельная последующая цель, не условие завершения этой сверки.

## Начальные проверенные записи

| Процедура | Исходник / перенос | Свидетельство | Необходимо завершить | Карточка |
|---|---|---|---|---|
| `$3193–$31E5`, `$3215–$3220` — IMULT | [JS](../../src/rom/basic-integer-multiply.mjs) | [128 случаев и 6 выражений](integer-multiply-3193.md), WebMSX | Полный путь переполнения, пограничные сочетания, пересечения стека, слоты и прерывания | [#3707](http://localhost:8080/work_packages/3707) |
| `$3265–$327F` — подготовка деления | [JS](../../src/rom/basic-single-binary-setup.mjs) | [40 прямых случаев](../../tests/oracle/basic-single-division-setup-check.mjs), [две программы](../../tests/oracle/basic-source-runtime-divide-check.mjs) | Переполнение, ноль и прочие границы в полном контексте | [#3446](http://localhost:8080/work_packages/3446), [#3450](http://localhost:8080/work_packages/3450) |


## Сверка PLAY: страница `$7500–$75FF`

Сверены [листинг и границы](accept-7500.md), [реестр диапазонов](../rom-addresses.md), код и имеющиеся тесты. Внутренние J-входы и границы общих процедур ещё требуют поштучной проверки; перечисление ниже не является полным списком функций.

| Диапазон / роль | Перенос и свидетельство | Остаток и зависимости |
|---|---|---|
| `$7507–$752D` — подготовка и опрос очереди | [basic-play-start.mjs](../../src/rom/basic-play-start.mjs); 360 сравнений этапов WebMSX | BIOS PUTQ/LFTQ, IFF2, прерывания и полная очередь: [#3489](http://localhost:8080/work_packages/3489); [#3483](http://localhost:8080/work_packages/3483) |
| `$7586–$759D`, `$75BE–$75FB` — громкость, длина, темп, октава | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs); ранее 280 поэтапных и [360 связанных случаев V/M/S/L/T/O](../../tests/oracle/basic-play-parameter-connected-check.mjs) | Ошибки в полном контексте, очередь и звук: [#3483](http://localhost:8080/work_packages/3483), [#3489](http://localhost:8080/work_packages/3489) |
| `$759E–$75BD`, `$75FC–$763D` — огибающая, пауза, выбор ноты | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs); 200 поэтапных сравнений, часть входит в связный тест выше | Реальные BIOS-вызовы, очередь и воспроизведение: [#3483](http://localhost:8080/work_packages/3483), [#3489](http://localhost:8080/work_packages/3489) |
| `$752E–$755E`, `$755F–$7585` — таблицы PLAY, индексы и периоды | [Данные ROM](../rom-data.md); байты сверены с отображаемым PAL ROM | Проверить назначение и применение всех записей, конечную запись и звук; данные не считать процедурами |


## Сверка входов `$4000–$40FF`

Сопоставлены [листинг и аудит](accept-4000.md), реестр диапазонов, код и существующие отчёты WebMSX. Границы пересекающихся входов ещё уточняются; количество диапазонов здесь не равно числу процедур. Указанные проверки ранее выполнены, в ходе этой сверки не повторялись.

| Вход / роль | Перенос и свидетельство | Остаток / зависимости |
|---|---|---|
| `$3FE2–$4000`, поиск кадра FOR | [basic-find-for-frame.mjs](../../src/rom/basic-find-for-frame.mjs); 120 поисков и 8 указателей | DCOMPR и все состояния стека; `$4000` — байт инструкции, не самостоятельный вход; [#3446](http://localhost:8080/work_packages/3446), [#3468](http://localhost:8080/work_packages/3468) |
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
| `$7B37–$7B59`, оператор и функция VDP | [basic-vdp-access.mjs](../../src/rom/basic-vdp-access.mjs); 384 этапа и отдельный программный случай VDP(7) | WRTVDP, остальные регистры, ошибки и контексты выражения: [#3479](http://localhost:8080/work_packages/3479) |
| `$7B5A–$7BA2`, BASE | [basic-base-statement.mjs](../../src/rom/basic-base-statement.mjs); 252 этапа до вызовов | Таблица масок, SETTXT/SETGRP/SETMLT, режимы и ошибки: [#3432](http://localhost:8080/work_packages/3432) |
| `$7BA3–$7BCA`, таблица масок | [Данные ROM](../rom-data.md); 20 значений проверены в PAL ROM | Применение всех масок в работающей команде не установлено; данные не считать процедурами |
| `$7BCB–$7BE1`, функция BASE | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); 320 общих этапов BASE/VPOKE/VPEEK | Полный разбор аргумента и ошибки: [#3432](http://localhost:8080/work_packages/3432) |
| `$7BE2–$7BF4`, VPOKE | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); [6 связанных случаев](../../tests/oracle/basic-vpoke-address-boundaries-check.mjs), включая RAM, VRAM и VDP | Другие границы, ошибки, тайминги и кадр: [#3479](http://localhost:8080/work_packages/3479) |
| `$7BF5–$7C07`, VPEEK и проверка адреса | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs); [4 случая](../../tests/oracle/basic-vpeek-js-bios-vram-flow-check.mjs) с заранее подготовленным адресом | Полный разбор и ошибки, DCOMPR и RDVRM: [#3479](http://localhost:8080/work_packages/3479) |

Параметры SYNCHR `$7B1E`, `$7B3E`, `$7B63`, `$7BEB` — данные внутри кода; `$7B56` и `$7BFC` — байты адресов, не SYNCHR.


## Косвенные переходы

[Десять явных `JP (HL)/(IX)` в листингах](indirect-transfers.md) сопоставлены с назначением, известным JS/тестом и существующими задачами. Это текстовый поиск, а не полный граф: возвраты через стек, косвенные вызовы через слоты и изменяемый код требуют отдельного учёта.

## Необходимые BIOS-сервисы: первые проверенные связи

Это выборка из [карты BIOS](completion-bios.md), а не полный перечень: связь с BASIC, косвенные обращения и хуки продолжают проверяться. Внешние устройства и разрешённые границы определяются [ТЗ](../SPEC.md).

| Вход / роль | Перенос и свидетельство | Остаток / зависимости |
|---|---|---|
| `$0020 → $146A–$146F`, DCOMPR | [bios-dcompr.mjs](../../src/core/bios-dcompr.mjs); [48 случаев](../../tests/oracle/bios-dcompr-check.mjs), регистры и 16 КБ RAM | Полный набор входов, стек и прерывания: [#3445](http://localhost:8080/work_packages/3445) |
| `$0018 → $1B45`, маршрутизация OUTDO | [bios-outdo-route.mjs](../../src/core/bios-outdo-route.mjs); [проверка маршрута](../../tests/oracle/bios-outdo-route-check.mjs) с RET-хуками | Проверка останавливается перед CHPUT, файлом или принтером; реальный вывод и хуки: [#3473](http://localhost:8080/work_packages/3473), [#3503](http://localhost:8080/work_packages/3503) |
| `$004A/$004D`, RDVRM/WRTVRM | [bios-vram.mjs](../../src/core/bios-vram.mjs); [проверка портов и VRAM](../../tests/oracle/bios-vram-check.mjs), отдельные связанные VPOKE/VPEEK | Тайминг, прерывания и отображаемый кадр: [#3475](http://localhost:8080/work_packages/3475), [#3479](http://localhost:8080/work_packages/3479) |
| `$0093 → $1102`, WRTPSG | [bios-psg-write.mjs](../../src/core/bios-psg-write.mjs); [проверка регистров и записи портов](../../tests/oracle/bios-psg-write-check.mjs) | В этом тесте нет модели PSG и доставленных прерываний; звук и время проверяются отдельно: [#3487](http://localhost:8080/work_packages/3487), [#3489](http://localhost:8080/work_packages/3489) |

Уже существующий WebMSX также используется как источник устройств VDP/PSG через [адаптер портов](../../src/core/webmsx-device-ports.mjs); это не запускает BASIC на процессоре WebMSX. Проверка с тем же устройством не является независимым доказательством аппаратной точности. [Протокол и ограничения](webmsx-devices.md).


## Сверка главного цикла `$4100–$41FF`

Сопоставлены [аудит](accept-4100.md), листинг, реестры и существующие проверки; результаты не перезапускались. Границы и перекрытия требуют уточнения.

| Вход / роль | Перенос и свидетельство | Остаток / зависимость |
|---|---|---|
| `$4100–$410F`, подготовка ошибки | [basic-error-display-prepare.mjs](../../src/rom/basic-error-display-prepare.mjs); 64 прямых и 40 связанных случая до TOTEXT | Настоящий BIOS, хуки и полный вывод: [#3469](http://localhost:8080/work_packages/3469) |
| `$4110–$411E`, вывод ошибки | [basic-error-print.mjs](../../src/rom/basic-error-print.mjs); 64 случая до внешних вызовов | Реальный вывод: [#3469](http://localhost:8080/work_packages/3469), [#3477](http://localhost:8080/work_packages/3477) |
| `$411E–$4133`, приглашение | [basic-prompt.mjs](../../src/rom/basic-prompt.mjs); часть 72 составных проверок | Экран, принтер, закрытие файла и H_READ: [#3462](http://localhost:8080/work_packages/3462) |
| `$4134–$4172`, вход главного цикла | [basic-main-loop-entry.mjs](../../src/rom/basic-main-loop-entry.mjs); 72 случая до BIOS/следующего этапа | Реальная клавиатура и файловый канал, отмена и H_MAIN: [#3462](http://localhost:8080/work_packages/3462) |
| `$4173–$41B3`, подготовка строки | [basic-main-loop-line.mjs](../../src/rom/basic-main-loop-line.mjs), [basic-input-line-flow.mjs](../../src/rom/basic-input-line-flow.mjs); 336 этапов и 48 связанных случаев | Все ветви токенизации и реальные источники ввода: [#3457](http://localhost:8080/work_packages/3457), [#3462](http://localhost:8080/work_packages/3462) |
| `$41B4–$41DD`, подготовка изменения программы | [basic-program-line-prepare.mjs](../../src/rom/basic-program-line-prepare.mjs); 240 случаев | Переполнение и состояние памяти: [#3459](http://localhost:8080/work_packages/3459) |
| `$41DE–$41F9`, выбор изменения строки | [basic-program-line-decision.mjs](../../src/rom/basic-program-line-decision.mjs); 160 отдельных и 240 связанных случаев | Повреждённые списки и ошибки: [#3459](http://localhost:8080/work_packages/3459) |
| `$41FA–$4217`, редактирование | [basic-program-line-edit.mjs](../../src/rom/basic-program-line-edit.mjs); выборка 480 случаев от `$41B4` до нескольких границ, включая `$6250`; сколько случаев дошло до этого входа, не указано | Полный цикл и память: [#3459](http://localhost:8080/work_packages/3459) |

## Сверка READ и выражений `$4C00–$4CFF`

Источники: [аудит](accept-4c00.md), листинг и реестры; существующие тесты не повторялись. Часть границ пересекает соседние страницы.

| Вход / роль | Перенос и свидетельство | Остаток / зависимость |
|---|---|---|
| `$4BAA–$4C2E`, INPUT/READ | [basic-input-assignment.mjs](../../src/rom/basic-input-assignment.mjs); 352 этапа и READ с подготовленными DATA | Реальные файлы, клавиатура и ошибки: [#3467](http://localhost:8080/work_packages/3467), [#3477](http://localhost:8080/work_packages/3477) |
| `$4C2F–$4C3F`, сообщение | [Данные ROM](../rom-data.md), байты сверены | Все пути вывода не доказаны; это данные, не процедура |
| `$4C40–$4C5E`, поиск DATA | [basic-read-scan.mjs](../../src/rom/basic-read-scan.mjs); 120 этапов и 30 связанных случаев | Повреждённые цепочки и устройства: [#3467](http://localhost:8080/work_packages/3467) |
| `$4C5F–$4C63`, входы выражения | [basic-parenthesized-expression.mjs](../../src/rom/basic-parenthesized-expression.mjs); 24 и 84 случая на границах | Контексты и хуки; `$4C60/$4C63` — данные SYNCHR с перекрывающимися входами: [#3463](http://localhost:8080/work_packages/3463) |
| `$4C64–$4C72`, начало выражения | [basic-expression-start.mjs](../../src/rom/basic-expression-start.mjs), [basic-stack-words-check.mjs](../../src/rom/basic-stack-words-check.mjs); 72 случая со штатным H_FRME | Нестандартные хуки и переполнение стека: [#3463](http://localhost:8080/work_packages/3463) |
| `$4C73–$4C92`, классификация оператора | [basic-expression-operator-classify.mjs](../../src/rom/basic-expression-operator-classify.mjs); 512 случаев классификации | Выполнение операций и ошибки проверяются отдельно: [#3463](http://localhost:8080/work_packages/3463) |
| `$4C93–$4CE3`, приоритет и операнд | [basic-expression-precedence.mjs](../../src/rom/basic-expression-precedence.mjs), [basic-expression-operand-save.mjs](../../src/rom/basic-expression-operand-save.mjs); 192 и 144 этапа | Смешанные типы, стек и вложенность: [#3463](http://localhost:8080/work_packages/3463) |
| `$4CE4–$4CFC`, `$4D08–$4D21`, сравнение | [basic-comparison-operator-scan.mjs](../../src/rom/basic-comparison-operator-scan.mjs), [basic-comparison-setup.mjs](../../src/rom/basic-comparison-setup.mjs); 140 и 60 этапов, 24 PRINT ERL | Смешанные типы и ошибки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4CFD–$4D07`, логический операнд | [basic-logical-operand-setup.mjs](../../src/rom/basic-logical-operand-setup.mjs); 60 этапов и 4 PRINT ERL AND 1 | Полное преобразование: [#3463](http://localhost:8080/work_packages/3463) |


## Сверка файловых операций `$6B00–$6BFF`

Сопоставлены [аудит](accept-6b00.md), листинг и существующие проверки; тесты не повторялись. Полная работа устройств остаётся неподтверждённой.

| Вход / роль | Перенос и свидетельство | Остаток / зависимость |
|---|---|---|
| `$6AFA–$6B23`, OPEN | [basic-open-channel.mjs](../../src/rom/basic-open-channel.mjs); 144 этапа | Поиск канала, диспетчер и устройства в полной цепочке: [#3503](http://localhost:8080/work_packages/3503) |
| `$6B24–$6B5A`, CLOSE | [close-basic-channel.mjs](../../src/rom/close-basic-channel.mjs), [basic-close-channel-continuation.mjs](../../src/rom/basic-close-channel-continuation.mjs); 96 прямых и 160 связанных случаев | Дисковый хук, ошибка, очистка и устройство: [#3503](http://localhost:8080/work_packages/3503) |
| `$6B5B–$6BA2`, RUN/LOAD/MERGE | [basic-load-run.mjs](../../src/rom/basic-load-run.mjs); 264 этапа | Фактическое чтение, хуки и сквозной запуск: [#3501](http://localhost:8080/work_packages/3501), [#3502](http://localhost:8080/work_packages/3502) |
| `$6BA3–$6BD9`, SAVE и бинарные хуки | [basic-save.mjs](../../src/rom/basic-save.mjs); 336 этапов | Запись носителя, H_BINS/H_BINL, ошибки: [#3501](http://localhost:8080/work_packages/3501), [#3506](http://localhost:8080/work_packages/3506) |
| `$6BDA–$6BE6`, вспомогательный участок | [basic-channel-extra.mjs](../../src/rom/basic-channel-extra.mjs); часть 210 этапов | Аргументы, поиск и очистка буфера; вход `$6BDA` в листинге не используется, принадлежность уточнить: [#3503](http://localhost:8080/work_packages/3503) |
| `$6BE7–$6C29`, закрытие списка / всех каналов | [basic-close-list.mjs](../../src/rom/basic-close-list.mjs), [basic-close-all-channels.mjs](../../src/rom/basic-close-all-channels.mjs); 216 и 192 этапа | Реальные устройства и сочетания каналов: [#3503](http://localhost:8080/work_packages/3503), [#3515](http://localhost:8080/work_packages/3515) |

`$6B5B/$6B5D/$6B5E` — перекрывающиеся входы; `$6B72`, `$6BB1`, `$6BB3` — параметры SYNCHR, не самостоятельные процедуры.

## Критерий для каждой следующей записи

Подтвердить границы и классификацию по листингу и ROM; указать входы, выходы, изменяемое состояние, прямые и косвенные зависимости, ссылку на JS и фактически выполненный тест WebMSX. Непроверенные ветви, устройства, заглушки и расхождения перечислять отдельно, связывать с существующими задачами. Отсутствие ссылки или результата не считать подтверждением отсутствия переноса или проверки.

## Сверка `$4200–$42FF`, `$4400–$44FF`, `$7A00–$7AFF`

Сопоставлены листинг, [аудит `$4200`](accept-4200.md), [аудит `$4400`](accept-4400.md), [аудит `$7A00`](accept-7a00.md), реестры и имеющиеся свидетельства. Проверки в этом пакете не перезапускались; границы J/C и перекрытия требуют уточнения.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$41FA–$4217`, редактирование | [basic-program-line-edit.mjs](../../src/rom/basic-program-line-edit.mjs), выборка 480 случаев от `$41B4` до нескольких границ, включая `$6250`; сколько случаев дошло до этого входа, не указано | Повреждённые ссылки, адреса и хуки: [#3459](http://localhost:8080/work_packages/3459) |
| `$4218–$4236`, вставка | [basic-program-line-insert.mjs](../../src/rom/basic-program-line-insert.mjs), 120 случаев и связная вставка/замена | Границы памяти и ошибки: [#3459](http://localhost:8080/work_packages/3459) |
| `$4237–$4252`, завершение | [basic-program-line-finalize.mjs](../../src/rom/basic-program-line-finalize.mjs), 96 случаев | H_FINI/H_FINE и инициализация: [#3459](http://localhost:8080/work_packages/3459) |
| `$4253–$4278`, связи строк | [basic-program-line-relink.mjs](../../src/rom/basic-program-line-relink.mjs), 48 случаев | Повреждённые программы и границы: [#3459](http://localhost:8080/work_packages/3459) |
| `$4279–$4294`, диапазон строк | [basic-line-range.mjs](../../src/rom/basic-line-range.mjs), 72 этапа и 30 связанных случаев | Выражения и ошибки; `$4287` — данные SYNCHR: [#3459](http://localhost:8080/work_packages/3459) |
| `$4295–$42B1`, поиск строки | [basic-program-line-search.mjs](../../src/rom/basic-program-line-search.mjs), 96 прямых и 240 связанных случаев | Повреждённые цепочки и нестандартная память: [#3459](http://localhost:8080/work_packages/3459) |
| `$42B2–$42D8`, границы токенизатора | [basic-tokenizer-boundaries.mjs](../../src/rom/basic-tokenizer-boundaries.mjs), 96 случаев | H_CRUN, переполнение и перекрытия: [#3457](http://localhost:8080/work_packages/3457) |
| `$42D9–$42E8`, классификация | [basic-tokenizer-classify.mjs](../../src/rom/basic-tokenizer-classify.mjs), 512 случаев и 128 вариантов DATA/флагов | Дальнейшие ветви и изменённые хуки: [#3457](http://localhost:8080/work_packages/3457) |
| `$42E9–$4325`, литерал | [basic-tokenizer-literal.mjs](../../src/rom/basic-tokenizer-literal.mjs), 192 и 40 связанных случаев | Конец буфера и произвольные байты: [#3457](http://localhost:8080/work_packages/3457) |
| `$43E0–$4405`, CALL | [basic-call-tokenizer.mjs](../../src/rom/basic-call-tokenizer.mjs), 512 случаев | Полные строки, нестандартные байты и хуки: [#3457](http://localhost:8080/work_packages/3457) |
| `$4406–$441C`, апостроф | [basic-apostrophe-token.mjs](../../src/rom/basic-apostrophe-token.mjs), часть 92 случаев | Край буфера и полные строки: [#3457](http://localhost:8080/work_packages/3457) |
| `$441D–$4456`, номер строки | [basic-tokenizer-line-number.mjs](../../src/rom/basic-tokenizer-line-number.mjs), 360 случаев | Повреждённый буфер и переходы: [#3457](http://localhost:8080/work_packages/3457) |
| `$4457–$44A1`, число | [basic-numeric-token.mjs](../../src/rom/basic-numeric-token.mjs), 216 случаев для каждого из входов `$4457` и `$445D`; первый останавливается до FIN, упаковка проверяется с подготовленной памятью | `$3299`, точность, ошибки и переполнение: [#3453](http://localhost:8080/work_packages/3453) |
| `$44A2–$44B3`, `$44FA–$4513`, символ | [basic-special-character-token.mjs](../../src/rom/basic-special-character-token.mjs), 512 случаев | Другие ROM и продолжения: [#3457](http://localhost:8080/work_packages/3457) |
| `$44B4–$44DD`, основание | [basic-radix-prefix.mjs](../../src/rom/basic-radix-prefix.mjs), [basic-radix-token.mjs](../../src/rom/basic-radix-token.mjs), 44 и 144 случая | Полное преобразование и ошибки: [#3453](http://localhost:8080/work_packages/3453) |
| `$44DE–$44EA`, запись токена | [basic-token-buffer-write.mjs](../../src/rom/basic-token-buffer-write.mjs), 80 случаев | Перекрытия стека, входа и буфера: [#3457](http://localhost:8080/work_packages/3457) |
| `$44EB–$44F9`, неизвестный токен | [basic-unrecognized-token.mjs](../../src/rom/basic-unrecognized-token.mjs), 512 случаев со штатным H_NOTR | Нестандартный хук и программы: [#3457](http://localhost:8080/work_packages/3457) |
| `$79CC–$7A2C`, SCREEN | [basic-screen.mjs](../../src/rom/basic-screen.mjs), 396 этапов, 4 с BIOS и 8 выбора скорости | Фактический экран, ошибки и хуки: [#3479](http://localhost:8080/work_packages/3479) |
| `$7A2D–$7A47`, скорость кассеты | [basic-tape-speed.mjs](../../src/rom/basic-tape-speed.mjs), 80 этапов | Кассета и прерывания: [#3501](http://localhost:8080/work_packages/3501) |
| `$7A48–$7A83`, SPRITE$ | [basic-sprite-pattern-statement.mjs](../../src/rom/basic-sprite-pattern-statement.mjs), 336 этапов | BIOS, фактическая VRAM и ошибки: [#3485](http://localhost:8080/work_packages/3485) |
| `$7A84–$7AAE`, функция и разбор SPRITE$ | [basic-sprite-function.mjs](../../src/rom/basic-sprite-function.mjs), 480 этапов | Выделение строк и реальный VDP: [#3485](http://localhost:8080/work_packages/3485) |
| `$7AAF–$7B36`, PUT SPRITE | [basic-put-sprite-start.mjs](../../src/rom/basic-put-sprite-start.mjs), [basic-put-sprite-tail.mjs](../../src/rom/basic-put-sprite-tail.mjs), 312 и 288 этапов | Полная команда, VRAM и ошибки: [#3485](http://localhost:8080/work_packages/3485) |

`$7A0A`, `$7A19`, `$7A25`, `$7AA1`, `$7AC9`, `$7AFA` — параметры SYNCHR, не самостоятельные процедуры. Отдельная [проверка SCREEN 1](../../tests/oracle/basic-source-webmsx-screen-check.mjs) использует подготовленную RAM и останавливается перед BIOS `$0567`.


## Сверка токенизации, FOR и файловых входов `$4300`, `$4500`, `$6A00`

Сопоставлены листинг, [разбор `$4300`](accept-4300.md), [разбор `$4500`](accept-4500.md), [разбор `$6A00`](accept-6a00.md), реестры и имеющиеся свидетельства. Проверки сейчас не перезапускались; группы содержат внутренние и пересекающиеся входы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$42E9–$4325`, DATA/REM/кавычки | [basic-tokenizer-literal.mjs](../../src/rom/basic-tokenizer-literal.mjs), 192 этапа и 40 связанных случаев | Края буфера и хуки: [#3457](http://localhost:8080/work_packages/3457) |
| `$4326–$4355`, обычный символ | [basic-tokenizer-normal-start.mjs](../../src/rom/basic-tokenizer-normal-start.mjs), 512 случаев до H_CRUS/ветви | Хуки и полные строки: [#3457](http://localhost:8080/work_packages/3457) |
| `$4356–$4365`, таблица слов | [basic-keyword-table-start.mjs](../../src/rom/basic-keyword-table-start.mjs), 512 случаев | Другие ROM и H_CRUS: [#3457](http://localhost:8080/work_packages/3457) |
| `$4366–$437E`, `$4398–$43A1`, поиск | [basic-keyword-scan.mjs](../../src/rom/basic-keyword-scan.mjs), 64 случая до H_ISRE/несовпадения | Изменённые таблицы и адреса: [#3457](http://localhost:8080/work_packages/3457) |
| `$437F–$4397`, результат поиска | [basic-keyword-match-result.mjs](../../src/rom/basic-keyword-match-result.mjs), 72 случая | Пересечения слов и имён, H_ISRE: [#3457](http://localhost:8080/work_packages/3457) |
| `$43A2–$43B4`, `$43C4–$43CB`, классификация | [basic-statement-token-classify.mjs](../../src/rom/basic-statement-token-classify.mjs), 320 случаев | H_NTFN и полная токенизация: [#3457](http://localhost:8080/work_packages/3457) |
| `$43B5–$43C3`, таблица токенов | [Данные ROM](../rom-data.md), байты проверены | Применение всех операторов; данные не считать процедурами |
| `$43CC–$43DF`, вывод токена | [basic-statement-token-output.mjs](../../src/rom/basic-statement-token-output.mjs), 96 случаев | Полные операторы, границы KBUF, хуки: [#3457](http://localhost:8080/work_packages/3457) |
| `$4514–$4523`, очистка пробелов | [trim-basic-line-end.mjs](../../src/rom/trim-basic-line-end.mjs), 512 случаев и 28 крайних адресов | Другие карты слотов и IRQ: [#3457](http://localhost:8080/work_packages/3457) |
| `$4524–$4554`, FOR | [basic-for-start.mjs](../../src/rom/basic-for-start.mjs), 240 этапов и по 6 связанных случаев | Вычисление, ошибки, стек и хуки: [#3468](http://localhost:8080/work_packages/3468) |
| `$4554–$458A`, рамка FOR | [basic-for-frame.mjs](../../src/rom/basic-for-frame.mjs), 360 этапов | Преобразования, стек и завершение: [#3468](http://localhost:8080/work_packages/3468) |
| `$458B–$45C1`, FOR double | [basic-for-double.mjs](../../src/rom/basic-for-double.mjs), 108 этапов | Переполнение, STEP и полная точность: [#3468](http://localhost:8080/work_packages/3468), [#3450](http://localhost:8080/work_packages/3450) |
| `$45C2–$4600`, FOR single | [basic-for-single-finish.mjs](../../src/rom/basic-for-single-finish.mjs), 96 этапов, три RUN и шесть вложенных случаев | Хуки, IRQ и ошибки: [#3468](http://localhost:8080/work_packages/3468) |
| `$69F2–$6A0D`, FRE | [basic-free-memory.mjs](../../src/rom/basic-free-memory.mjs), 72 этапа и 30 связанных случаев | Сборка строк, GETYPR и рабочая память: [#3455](http://localhost:8080/work_packages/3455) |
| `$6A0E–$6A69`, имя файла | [basic-filename.mjs](../../src/rom/basic-filename.mjs), 72 подготовки, 22 имени и 64 перекрытия | H_GETP, устройство и полная цепочка: [#3503](http://localhost:8080/work_packages/3503) |
| `$6A6A–$6A9D`, канал | [basic-file-channel.mjs](../../src/rom/basic-file-channel.mjs), 72 этапа, 96 состояний и 40 возвратов хуков | H_GETP, ошибки и устройства: [#3503](http://localhost:8080/work_packages/3503) |
| `$6A9E–$6AA9`, номер | [basic-channel-extra.mjs](../../src/rom/basic-channel-extra.mjs), часть 210 этапов | Разбор и поиск буфера: [#3503](http://localhost:8080/work_packages/3503) |
| `$6AAA–$6AB6`, перенаправление | [redirect-file-channel.mjs](../../src/rom/redirect-file-channel.mjs), 96 случаев | H_SETF/H_GETP и устройство: [#3503](http://localhost:8080/work_packages/3503) |
| `$6AB7–$6AF9`, OPEN | [basic-open-start.mjs](../../src/rom/basic-open-start.mjs), 432 этапа вместе с продолжением | H_NOFO, фактическое открытие и ошибки: [#3503](http://localhost:8080/work_packages/3503) |

`$43B5–$43C3`, `$4566`, `$6AD1/$6AD3/$6AD5/$6AD7/$6ADE/$6AE5/$6AE7` — данные ROM; `$6AFA` — перекрывающийся вход. Доказательства в группе не означают, что все внутренние входы проверены.


## Сверка выполнения и переходов `$4600–$48FF`

Сопоставлены листинг, [разбор `$4600`](accept-4600.md), [разбор `$4700`](accept-4700.md), [разбор `$4800`](accept-4800.md), реестры и имеющиеся свидетельства. Проверки сейчас не перезапускались; группы содержат внутренние, пересекающиеся входы и переходят через страницы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$45FD–$4600`, окончание FOR | [basic-for-single-finish.mjs](../../src/rom/basic-for-single-finish.mjs), часть 96 сравнений, 3 RUN и 6 вложенных случаев | `$4600` — байт инструкции; ошибки, стек и типы: [#3468](http://localhost:8080/work_packages/3468) |
| `$4601–$463F`, следующий оператор | [basic-next-statement.mjs](../../src/rom/basic-next-statement.mjs), 144 этапа и 18 связанных двухстрочных случаев | H_NEWS, IRQ, трассировка и повреждённые ссылки: [#3460](http://localhost:8080/work_packages/3460); [#3468](http://localhost:8080/work_packages/3468) |
| `$4640–$4665`, диспетчер | [basic-statement-dispatch.mjs](../../src/rom/basic-statement-dispatch.mjs), 450 случаев | Полные операторы, хуки и таблицы других ROM: [#3460](http://localhost:8080/work_packages/3460) |
| `$4666–$4699`, `$46C0–$46DF`, чтение символа | [get-basic-character.mjs](../../src/rom/get-basic-character.mjs), 2048 выборочных сравнений для двух входов | H_CHRG, перекрытия памяти и весь контекст: [#3463](http://localhost:8080/work_packages/3463) |
| `$469A–$46B7`, числовой литерал | [numeric-token-literal.mjs](../../src/rom/numeric-token-literal.mjs), по 1024 случая для двух входов | Перекрытие стека с CONLO не проверено WebMSX; полные контексты: [#3453](http://localhost:8080/work_packages/3453) |
| `$46B8–$46BF`, числовой фактор | [basic-numeric-factor.mjs](../../src/rom/basic-numeric-factor.mjs), 240 и 48 случаев | Все форматы и вызываемые процедуры: [#3453](http://localhost:8080/work_packages/3453) |
| `$46E0–$46E5`, символ числа | [numeric-token-character.mjs](../../src/rom/numeric-token-character.mjs), 256 байтов × 4 F | Прочие флаги и процессоры: [#3453](http://localhost:8080/work_packages/3453) |
| `$46E6–$46E7`, числовые токены | [Данные ROM](../rom-data.md), байты проверены | Контексты и другие ROM; данные не считать инструкциями |
| `$46E8–$4717`, числовая константа | [numeric-constant-dispatch.mjs](../../src/rom/numeric-constant-dispatch.mjs), 1280 случаев до `$3236/$2F08` | Вызываемые преобразования и ошибки: [#3453](http://localhost:8080/work_packages/3453) |
| `$4718–$475E`, тип по умолчанию | [basic-default-type.mjs](../../src/rom/basic-default-type.mjs), 270 сравнений | Символы, выражения, хуки, полная арифметика: [#3447](http://localhost:8080/work_packages/3447) |
| `$475F–$479D`, номер строки | [collect-basic-line-number.mjs](../../src/rom/collect-basic-line-number.mjs), 224 и [208 дополнительных случаев](../../tests/oracle/collect-basic-line-number-long-check.mjs) | H_CHRG, перекрытия и использование номера: [#3459](http://localhost:8080/work_packages/3459) |
| `$479E–$47CE`, RUN/GOSUB | [basic-run-gosub-start.mjs](../../src/rom/basic-run-gosub-start.mjs), 336 этапов и 27 случаев подготовки кадра, связанные проверки RUN/IF/READ/PRINT | RUN с номером/файлом, стек, нехватка памяти и события: [#3460](http://localhost:8080/work_packages/3460), [#3466](http://localhost:8080/work_packages/3466) |
| `$47CF–$4820`, GOSUB/GOTO | [basic-gosub-goto.mjs](../../src/rom/basic-gosub-goto.mjs), 270 этапов | Нестандартные хуки/стек, ловушки и ошибки поиска: [#3466](http://localhost:8080/work_packages/3466) |
| `$4821–$485A`, RETURN | [basic-return.mjs](../../src/rom/basic-return.mjs), 210 этапов и связанные случаи; 4 программы с вложенным GOSUB/RETURN | H_RETU, IRQ, ошибки и слоты: [#3466](http://localhost:8080/work_packages/3466) |
| `$485B–$487A`, пропуск оператора | [skip-basic-statement.mjs](../../src/rom/skip-basic-statement.mjs), 108 случаев | Перекрывающиеся входы и нестандартный H_CHRG: [#3465](http://localhost:8080/work_packages/3465) |
| `$487B–$487F`, продолжение LET | [basic-small-entries.mjs](../../src/rom/basic-small-entries.mjs), часть 240 этапов | Полный вызывающий путь и стек: [#3461](http://localhost:8080/work_packages/3461) |
| `$4880–$48E3`, LET | [basic-let-assignment.mjs](../../src/rom/basic-let-assignment.mjs), [basic-let-string.mjs](../../src/rom/basic-let-string.mjs); этапы и по 6 присваиваний | Сборка мусора, ошибки преобразования, перекрытия и хуки: [#3461](http://localhost:8080/work_packages/3461) |
| `$48E4–$490C`, ON ERROR | [basic-on-error.mjs](../../src/rom/basic-on-error.mjs), 360 этапов, 12 выключений и 36 поисков | Полный обработчик, стек и хуки: [#3469](http://localhost:8080/work_packages/3469) |

`$4884` и `$48EA` — параметры SYNCHR. Проверки программ использовали подготовленные состояния и частичные заглушки BIOS; они не подтверждают полную совместимость.


## Сверка условных переходов, печати и ввода `$4900–$4BFF`

Сопоставлены листинг, [разбор `$4900`](accept-4900.md), [разбор `$4A00`](accept-4a00.md), [разбор `$4B00`](accept-4b00.md), реестры и имеющиеся свидетельства. Проверки сейчас не перезапускались; группы содержат внутренние, пересекающиеся входы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$48E4–$490C`, ON ERROR | [basic-on-error.mjs](../../src/rom/basic-on-error.mjs), 360 этапов, 12 нулевых и 36 поисков | Полный цикл ошибки и хуки: [#3469](http://localhost:8080/work_packages/3469) |
| `$490D–$495C`, ON GOTO/GOSUB | [basic-on-goto.mjs](../../src/rom/basic-on-goto.mjs), 360 этапов, 48 и 56 связанных случаев | Индекс уже вычислен, исполнение цели и события не проверены: [#3465](http://localhost:8080/work_packages/3465) |
| `$495D–$49A9`, RESUME | [basic-resume.mjs](../../src/rom/basic-resume.mjs), 540 этапов и 6 программ RESUME NEXT | Состояния, ошибки, хуки и очистка вывода: [#3469](http://localhost:8080/work_packages/3469) |
| `$49AA–$49E4`, ERROR/AUTO | [basic-error-auto.mjs](../../src/rom/basic-error-auto.mjs), 480 этапов | Полная цепочка и последующий ввод AUTO: [#3469](http://localhost:8080/work_packages/3469) |
| `$49E5–$4A23`, IF/ELSE | [basic-if.mjs](../../src/rom/basic-if.mjs), 210 этапов и 36 связанных случаев | Вложенность, типы, хуки и принтер: [#3465](http://localhost:8080/work_packages/3465) |
| `$4A24–$4A4D`, начало PRINT | [basic-print-start.mjs](../../src/rom/basic-print-start.mjs), 450 этапов, 450 проверок диспетчера и 40 прямого ввода | Файловые устройства и ошибки каналов: [#3477](http://localhost:8080/work_packages/3477) |
| `$4A4E–$4A54`, тип PRINT | [basic-print-value-dispatch.mjs](../../src/rom/basic-print-value-dispatch.mjs), 28 этапов и 20 до форматирования/BIOS | Устройство вывода: [#3477](http://localhost:8080/work_packages/3477) |
| `$4A55–$4A8B`, вывод PRINT | [basic-print-output-flow.mjs](../../src/rom/basic-print-output-flow.mjs), 12 связанных случаев с заглушками | Реальный экран: [#3477](http://localhost:8080/work_packages/3477) |
| `$4A8C–$4A93`, продолжение PRINT | [basic-print-after-output.mjs](../../src/rom/basic-print-after-output.mjs), 54 и 12 связанных случаев | Типы, округления и H_PRTF: [#3477](http://localhost:8080/work_packages/3477) |
| `$4A94–$4AC5`, запятая PRINT | [basic-print-comma.mjs](../../src/rom/basic-print-comma.mjs), 72 случая и отдельные связанные проверки | Принтер, файл, позиции и хуки: [#3477](http://localhost:8080/work_packages/3477) |
| `$4AC6–$4AF2`, TAB/SPC | [basic-print-tab-spc.mjs](../../src/rom/basic-print-tab-spc.mjs), 164 случая | Преобразование, ошибки и устройства; `$4ACB` — данные SYNCHR: [#3477](http://localhost:8080/work_packages/3477) |
| `$4AF3–$4AFE`, пробелы и точка с запятой | [basic-print-spaces.mjs](../../src/rom/basic-print-spaces.mjs), [basic-print-semicolon.mjs](../../src/rom/basic-print-semicolon.mjs); поэтапные и связанные проверки | Реальный экран и хуки: [#3477](http://localhost:8080/work_packages/3477) |
| `$4AFF–$4B0D`, восстановление вывода | [restore-screen-output.mjs](../../src/rom/restore-screen-output.mjs), 36 случаев штатного H_FINP | Нестандартный хук и пересечение стека: [#3477](http://localhost:8080/work_packages/3477) |
| `$4B0E–$4B39`, LINE INPUT | [basic-line-input.mjs](../../src/rom/basic-line-input.mjs), 210 этапов до INLIN/создания строки | Клавиатура, файл и ошибки: [#3477](http://localhost:8080/work_packages/3477) |
| `$4B3A–$4B4C`, сообщение | [Данные ROM](../rom-data.md), байты проверены | Полный путь вывода; это данные, не процедура |
| `$4B4D–$4B6B`, повтор ввода | [basic-input-retry.mjs](../../src/rom/basic-input-retry.mjs), 180 этапов | H_TRMN и реальный ввод/вывод: [#3477](http://localhost:8080/work_packages/3477) |
| `$4B6C–$4BA9`, INPUT | [basic-input-start.mjs](../../src/rom/basic-input-start.mjs), 360 этапов | Полный ввод, хуки и устройства: [#3477](http://localhost:8080/work_packages/3477) |
| `$4BAA–$4C2E`, INPUT/READ | [basic-input-assignment.mjs](../../src/rom/basic-input-assignment.mjs), 352 этапа и READ с подготовленным DATA; 6 случаев двух целых | Устройства, другие форматы и дескрипторы: [#3467](http://localhost:8080/work_packages/3467) |

`$4915/$493E/$494D/$49C4/$49F3`, `$4ACB`, `$4B14/$4B84/$4BAB` — параметры SYNCHR, не самостоятельные процедуры. Четыре случая PRINT с настоящими состояниями OUTDO/ISFLIO WebMSX воспроизводили их результаты в JS; экран не проверялся.

## Сверка выражений и функций `$4D00–$4FFF`

Сопоставлены листинг, [разбор `$4D00`](accept-4d00.md), [разбор `$4E00`](accept-4e00.md), [разбор `$4F00`](accept-4f00.md), реестры и имеющиеся свидетельства. Проверки в этом пакете не перезапускались; группы содержат внутренние, пересекающиеся входы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$4CE4–$4D21`, сравнение | [basic-comparison-operator-scan.mjs](../../src/rom/basic-comparison-operator-scan.mjs), [basic-comparison-setup.mjs](../../src/rom/basic-comparison-setup.mjs), 140/60 случаев и 24 PRINT ERL | Типы, ошибки, хуки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4D22–$4D5F`, операция | [basic-expression-operation-dispatch.mjs](../../src/rom/basic-expression-operation-dispatch.mjs), 192 случая | Косвенные переходы и операции: [#3463](http://localhost:8080/work_packages/3463) |
| `$4D60–$4D78`, double | [basic-double-operation-setup.mjs](../../src/rom/basic-double-operation-setup.mjs), 120 случаев и восемь PRINT | Округления, переполнение, стек/DAC: [#3450](http://localhost:8080/work_packages/3450) |
| `$4D79–$4D86`, `$4D9A–$4DA3`, single | [basic-single-operation-dispatch.mjs](../../src/rom/basic-single-operation-dispatch.mjs), 48 случаев до обработчика | Операции, типы и ошибки: [#3449](http://localhost:8080/work_packages/3449) |
| `$4D87–$4D99`, операнд double | [basic-double-operand-transfer.mjs](../../src/rom/basic-double-operand-transfer.mjs), 64 случая | Сквозные DAC/ARG проверены выборочно: [#3450](http://localhost:8080/work_packages/3450) |
| `$4DA4–$4DB7`, смешанный операнд | [basic-mixed-operand-setup.mjs](../../src/rom/basic-mixed-operand-setup.mjs), 80 случаев до вызовов | Продолжения и границы: [#3450](http://localhost:8080/work_packages/3450) |
| `$4DB8–$4DC6`, деление | [basic-division-operand-setup.mjs](../../src/rom/basic-division-operand-setup.mjs), 80 случаев; `$3265–$327F` — 40 случаев | Ноль, переполнение и точности: [#3450](http://localhost:8080/work_packages/3450) |
| `$4DC7–$4DDB`, начало фактора | [basic-expression-factor-start.mjs](../../src/rom/basic-expression-factor-start.mjs), 456 и 40 связанных случаев | Хуки, ошибки и ветви: [#3463](http://localhost:8080/work_packages/3463) |
| `$4DDC–$4DFC`, специальный фактор | [basic-expression-special-dispatch.mjs](../../src/rom/basic-expression-special-dispatch.mjs), 512 токенов, 2 унарных плюса | Функции, хуки, пользовательский код: [#3463](http://localhost:8080/work_packages/3463) |
| `$4DFD–$4E14`, ERR/ERL | [basic-error-number-line.mjs](../../src/rom/basic-error-number-line.mjs), 48 этапов и PRINT ERR/ERL | Состояния ошибки: [#3469](http://localhost:8080/work_packages/3469) |
| `$4E15–$4E40`, `$4E64–$4E86`, системные функции | [basic-system-function-dispatch.mjs](../../src/rom/basic-system-function-dispatch.mjs), 512 токенов | Реальные обработчики, косвенные переходы и ошибки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4E41–$4E63`, VARPTR | [basic-varptr.mjs](../../src/rom/basic-varptr.mjs), 108 случаев до границ | Поиск переменных, каналы, ошибки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4E87–$4E9A`, скобки | [basic-parenthesized-expression.mjs](../../src/rom/basic-parenthesized-expression.mjs), 84 случая границ | Приоритеты, типы, хуки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4E9B–$4EA8`, значение | [basic-variable-value.mjs](../../src/rom/basic-variable-value.mjs), 45 случаев | Поиск, типы и ошибки: [#3447](http://localhost:8080/work_packages/3447) |
| `$4EA9–$4EB2`, регистр | [uppercase.mjs](../../src/rom/uppercase.mjs), 256 байтов × 4 F и 72 проверки диспетчера | Вызывающие контексты: [#3451](http://localhost:8080/work_packages/3451) |
| `$4EB3–$4EB7`, совместимый вход | [basic-legacy-entries.mjs](../../src/rom/basic-legacy-entries.mjs), часть 84 случаев | Продолжения: [#3459](http://localhost:8080/work_packages/3459) |
| `$4EB8–$4EFB`, BIN/OCT/HEX | [basic-radix-number.mjs](../../src/rom/basic-radix-number.mjs), 72 и 768 случаев | Полные программы, хуки и начальные состояния: [#3453](http://localhost:8080/work_packages/3453) |
| `$4EFC–$4F40`, таблица функций | [basic-function-table-dispatch.mjs](../../src/rom/basic-function-table-dispatch.mjs), 384 и 112 случаев | Функции, типы, ошибки и хуки: [#3463](http://localhost:8080/work_packages/3463) |
| `$4F41–$4F56`, переход/знак | [basic-table-jump-sign.mjs](../../src/rom/basic-table-jump-sign.mjs), 512 случаев | Пользовательские таблицы и обработчики: [#3463](http://localhost:8080/work_packages/3463) |
| `$4F57–$4F62`, сравнение | [basic-comparison-result.mjs](../../src/rom/basic-comparison-result.mjs), [basic-comparison-integer.mjs](../../src/rom/basic-comparison-integer.mjs), 320 и 160 случаев | Смешанные типы и стек: [#3463](http://localhost:8080/work_packages/3463) |
| `$4F63–$4F77`, NOT | [basic-logical-not.mjs](../../src/rom/basic-logical-not.mjs), 80 этапов и четыре PRINT | Крайние числа и ошибки типов: [#3448](http://localhost:8080/work_packages/3448) |
| `$4F78–$4FC0`, логические операции | [basic-logical-operation-dispatch.mjs](../../src/rom/basic-logical-operation-dispatch.mjs), [logic-word.mjs](../../src/rom/logic-word.mjs), другие обработчики; этапные и программные проверки | Полные выражения, MOD/целое деление, переполнение: [#3448](http://localhost:8080/work_packages/3448) |
| `$4FC1–$4FCE`, разность и позиция | [basic-unsigned-difference.mjs](../../src/rom/basic-unsigned-difference.mjs), [basic-output-position.mjs](../../src/rom/basic-output-position.mjs), 200 и 56 случаев | Реальные позиции экрана/принтера: [#3477](http://localhost:8080/work_packages/3477) |
| `$4FCF–$4FD4`, байт в DAC | [basic-byte-to-dac.mjs](../../src/rom/basic-byte-to-dac.mjs), 512 случаев | Вызывающие контексты и вывод: [#3453](http://localhost:8080/work_packages/3453) |
| `$4FD5–$5006`, USR | [basic-usr-call.mjs](../../src/rom/basic-usr-call.mjs), [basic-usr-number.mjs](../../src/rom/basic-usr-number.mjs), 80 и 64 случая | Произвольный машинный код и переходы: [#3472](http://localhost:8080/work_packages/3472) |

`$4E43/$4E57/$4E8B/$4F0F` — параметры SYNCHR, не самостоятельные процедуры. Сквозные проверки смешанной арифметики, приоритетов и логики используют подготовленную RAM и частичные заглушки BIOS; реальный экран не проверялся.

## Сверка USR, FN, WIDTH и LIST `$5000–$52FF`

Сопоставлены листинг, [разборы `$5000–$5FFF`](completion-5000.md), реестры и имеющиеся свидетельства. Проверки в этом пакете не перезапускались; группы содержат внутренние, пересекающиеся входы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$4FF4–$5006`, выбор USR | [basic-usr-number.mjs](../../src/rom/basic-usr-number.mjs), 64 этапа и часть 33 DEF USR | Произвольный машинный код, ошибки, хуки и слоты: [#3472](http://localhost:8080/work_packages/3472) |
| `$5007–$500D`, адрес USRTAB | [usr-table-address.mjs](../../src/rom/usr-table-address.mjs), 156 случаев RAM и все значения BC с соответствующими F для регистров | IRQ, слоты и полная RAM: [#3472](http://localhost:8080/work_packages/3472) |
| `$500E–$501C`, DEF USR | [basic-def-usr.mjs](../../src/rom/basic-def-usr.mjs), 64 этапа и 33 связанных случая | Произвольный машинный код, хуки и ошибки: [#3505](http://localhost:8080/work_packages/3505) |
| `$501D–$5023`, выбор DEF | [basic-def-dispatch.mjs](../../src/rom/basic-def-dispatch.mjs), 512 случаев до ветви | Полные цепочки и нестандартные хуки: [#3471](http://localhost:8080/work_packages/3471) |
| `$5024–$503F`, определение FN | [basic-def-fn.mjs](../../src/rom/basic-def-fn.mjs), 120 этапов и выборочные программы | Аргументы, ошибки и хуки: [#3471](http://localhost:8080/work_packages/3471) |
| `$5040–$5068`, вызов FN | [basic-fn-call-start.mjs](../../src/rom/basic-fn-call-start.mjs), 128 этапов и выборочные вызовы | Состояния, ошибки и хуки: [#3471](http://localhost:8080/work_packages/3471) |
| `$5069–$50A8`, параметры FN | [basic-fn-call-arguments.mjs](../../src/rom/basic-fn-call-arguments.mjs), 160 этапов до зависимостей | Типы и ошибки полной цепочки: [#3471](http://localhost:8080/work_packages/3471) |
| `$50A9–$50E8`, привязка FN | [basic-fn-parameter-bind.mjs](../../src/rom/basic-fn-parameter-bind.mjs), 240 этапов и 216 перекрытий стека | Типы, IRQ и слоты: [#3471](http://localhost:8080/work_packages/3471) |
| `$50E9–$513E`, кадр FN | [basic-fn-call-frame.mjs](../../src/rom/basic-fn-call-frame.mjs), 160 этапов, выборочные вложенные вызовы | Рекурсия, ошибки и хуки: [#3471](http://localhost:8080/work_packages/3471) |
| `$513F–$5179`, завершение FN | [basic-fn-call-finish.mjs](../../src/rom/basic-fn-call-finish.mjs), 240 этапов и выборочные DEF/FN | Типы, рекурсия и сборка строк: [#3471](http://localhost:8080/work_packages/3471) |
| `$517A–$5188`, преобразование | [basic-type-conversion-dispatch.mjs](../../src/rom/basic-type-conversion-dispatch.mjs), 512 случаев до границы | Все типы и ошибки: [#3450](http://localhost:8080/work_packages/3450) |
| `$5189–$51A0`, копирование и прямой режим | [basic-memory-copy-and-direct-check.mjs](../../src/rom/basic-memory-copy-and-direct-check.mjs), 112 случаев, 72 перекрытия и 5 на шинах | Карты слотов, IRQ и вызывающие контексты: [#3445](http://localhost:8080/work_packages/3445) |
| `$51A1–$51AC`, имя FN | [basic-fn-name-start.mjs](../../src/rom/basic-fn-name-start.mjs), 512 случаев | Поиск имени и ошибки; `$51A2` — данные SYNCHR: [#3471](http://localhost:8080/work_packages/3471) |
| `$51AD–$51C8`, MID$/STRIG/INTERVAL | [basic-function-statement-dispatch.mjs](../../src/rom/basic-function-statement-dispatch.mjs), 512 случаев и проверки H_ISMI | Произвольные хуки, команды и IRQ: [#3495](http://localhost:8080/work_packages/3495) |
| `$51C9–$520D`, WIDTH | [basic-width.mjs](../../src/rom/basic-width.mjs), поэтапные и связанные тесты, 48 случаев H_WIDT | Реальное видео, хуки и ошибки: [#3477](http://localhost:8080/work_packages/3477) |
| `$520E–$5228`, байтовый аргумент | [basic-byte-operand.mjs](../../src/rom/basic-byte-operand.mjs), 72 случая до внешних преобразований | Single/double и ошибки: [#3453](http://localhost:8080/work_packages/3453) |
| `$5229–$524C`, начало LIST | [basic-list-start.mjs](../../src/rom/basic-list-start.mjs), 72 этапа | Диапазоны, H_LIST, BIOS и устройства: [#3456](http://localhost:8080/work_packages/3456) |
| `$524D–$526C`, строка LIST | [basic-list-line.mjs](../../src/rom/basic-list-line.mjs), 140 этапов | Полное покрытие и BIOS: [#3456](http://localhost:8080/work_packages/3456) |
| `$526D–$5283`, вывод LIST | [basic-list-output.mjs](../../src/rom/basic-list-output.mjs), 72 этапа и 20 связанных LIST | Реальный вывод, LLIST, хуки и токены: [#3456](http://localhost:8080/work_packages/3456) |
| `$5284–$52CD`, декодирование | [basic-list-decode-text.mjs](../../src/rom/basic-list-decode-text.mjs), 180 этапов | Полная цепочка и сочетания токенов: [#3456](http://localhost:8080/work_packages/3456) |
| `$52CE–$52FA`, комментарий | [basic-list-decode-comment.mjs](../../src/rom/basic-list-decode-comment.mjs), 180 этапов | Границы памяти и кодировки: [#3456](http://localhost:8080/work_packages/3456) |
| `$52FB–$530B`, флаги | [decode-flags.mjs](../../src/rom/decode-flags.mjs), [flag-tails.mjs](../../src/rom/flag-tails.mjs); 1024 случая для `$52FB–$5304` | Вся RAM и пересечение стека не сверены: [#3456](http://localhost:8080/work_packages/3456) |

`$5013/$503D/$5064/$50A0/$50A6/$50F2/$51A2` — параметры SYNCHR, не самостоятельные процедуры. Проверки реального BIOS могли воспроизводить его состояния в JS; они не подтверждают произвольные устройства или машинный код.

## Сверка LIST, DELETE, PEEK/POKE и RENUM `$5300–$55FF`

Сопоставлены листинг, [разборы `$5000–$5FFF`](completion-5000.md), реестры и имеющиеся свидетельства. Проверки в этом пакете не перезапускались; группы содержат внутренние, пересекающиеся входы.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$52FB–$530B`, флаги | [decode-flags.mjs](../../src/rom/decode-flags.mjs), [flag-tails.mjs](../../src/rom/flag-tails.mjs), 1024 случая для `$52FB–$5304` | Остальные входы, RAM и стек: [#3456](http://localhost:8080/work_packages/3456) |
| `$530C–$5335`, токен LIST | [basic-list-token-start.mjs](../../src/rom/basic-list-token-start.mjs), часть 250 случаев | H_BUFL, буфер и вывод: [#3456](http://localhost:8080/work_packages/3456) |
| `$5336–$5360`, поиск токена | [basic-list-token-lookup.mjs](../../src/rom/basic-list-token-lookup.mjs), 64 случая | Произвольные таблицы, память и вывод: [#3456](http://localhost:8080/work_packages/3456) |
| `$5361–$537D`, начало числа | [basic-list-number-start.mjs](../../src/rom/basic-list-number-start.mjs), 90 этапов | CHRGTR и преобразования остаются границами: [#3456](http://localhost:8080/work_packages/3456) |
| `$537E–$53E1`, вывод числа | [basic-list-number-output.mjs](../../src/rom/basic-list-number-output.mjs), 180 этапов и 180 перекрытий | Крайние числа и полный LIST: [#3456](http://localhost:8080/work_packages/3456) |
| `$53E2–$5404`, DELETE | [basic-delete-start.mjs](../../src/rom/basic-delete-start.mjs), поэтапные и 48 граничных случаев | Подготовленная RAM, OUTDO/ISFLIO заглушены; ошибки и устройства: [#3459](http://localhost:8080/work_packages/3459) |
| `$5405–$541B`, удаление строки | [basic-program-line-remove.mjs](../../src/rom/basic-program-line-remove.mjs), 140 случаев | Перекрытия, слоты и IRQ: [#3459](http://localhost:8080/work_packages/3459) |
| `$541C–$5438`, PEEK/POKE | [basic-peek-poke.mjs](../../src/rom/basic-peek-poke.mjs), 144 случая, 6 POKE и 8 проверок шины | Ошибки, расширенные слоты и IRQ: [#3472](http://localhost:8080/work_packages/3472) |
| `$5439–$5467`, преобразование адреса | [basic-address-conversion.mjs](../../src/rom/basic-address-conversion.mjs), 150 граничных и связанные PRINT PEEK | H_FRQI, округление, ошибки и слоты: [#3472](http://localhost:8080/work_packages/3472) |
| `$5468–$5495`, аргументы RENUM | [basic-renum-arguments.mjs](../../src/rom/basic-renum-arguments.mjs), 168 этапов | Ошибки и внешние вызовы: [#3459](http://localhost:8080/work_packages/3459) |
| `$5496–$54AE`, диапазон RENUM | [basic-renum-range.mjs](../../src/rom/basic-renum-range.mjs), 36 случаев | Нестандартные связи строк: [#3459](http://localhost:8080/work_packages/3459) |
| `$54AF–$54E9`, переписывание RENUM | [basic-renum-rewrite.mjs](../../src/rom/basic-renum-rewrite.mjs), этапные и связанные случаи | Полный RENUM, ошибки и переполнение: [#3459](http://localhost:8080/work_packages/3459) |
| `$54EA–$54F0`, подготовка указателя | [basic-line-pointer-prepare.mjs](../../src/rom/basic-line-pointer-prepare.mjs), 512 случаев | Хуки и память: [#3459](http://localhost:8080/work_packages/3459) |
| `$54F1–$5516`, сканирование | [basic-line-pointer-scan.mjs](../../src/rom/basic-line-pointer-scan.mjs), 112 этапов | Хуки, IRQ и перекрывающиеся входы: [#3459](http://localhost:8080/work_packages/3459) |
| `$5517–$5554`, номер в указатель | [basic-line-number-to-pointer.mjs](../../src/rom/basic-line-number-to-pointer.mjs), 160 этапов, 12 сквозных и 28 отсутствующих ссылок | Вывод, слоты и хуки: [#3459](http://localhost:8080/work_packages/3459) |
| `$5555–$5559`, `$556A–$5582`, замена | [basic-line-pointer-replace.mjs](../../src/rom/basic-line-pointer-replace.mjs), 72 этапа и 9 сквозных | Указатели, ROM и полный RENUM: [#3459](http://localhost:8080/work_packages/3459) |
| `$555A–$5569`, сообщение | [Данные ROM](../rom-data.md), байты проверены | Холодная загрузка и косвенный доступ; не процедура |
| `$5583–$558B`, запись токена | [store-token.mjs](../../src/rom/store-token.mjs), часть 2048 сравнений | Слоты, IRQ и стек: [#3445](http://localhost:8080/work_packages/3445) |
| `$558C–$5596`, SYNCHR | [basic-syntax-character.mjs](../../src/rom/basic-syntax-character.mjs), 72 сравнения | H_CHRG и память: [#3463](http://localhost:8080/work_packages/3463) |
| `$5597–$55A6`, тип значения | [value-type.mjs](../../src/rom/value-type.mjs), 2048 общих сравнений | Недокументированные флаги Z80 и IRQ: [#3531](http://localhost:8080/work_packages/3531) |
| `$55A7–$55DA`, имя CALL | [basic-call-name.mjs](../../src/rom/basic-call-name.mjs), 96 этапов | Перекрытия, слоты и хуки: [#3445](http://localhost:8080/work_packages/3445) |
| `$55DB–$55F7`, обработчик CALL | [basic-call-handler.mjs](../../src/rom/basic-call-handler.mjs), этапные и связанные случаи | RDSLT/CALSLT заглушены, реальные расширения и IRQ: [#3445](http://localhost:8080/work_packages/3445) |
| `$55F8–$561C`, имя устройства | [basic-device-name.mjs](../../src/rom/basic-device-name.mjs), 56 этапов | Расширения, изменяемые данные и перекрытия: [#3439](http://localhost:8080/work_packages/3439) |

`$5428` — параметр SYNCHR, не процедура. Отдельная карточка RENUM поиском не найдена; связь с планом редактирования строк ещё требует уточнения без создания дубля.

## Сверка устройств, PLAY и графики `$5600–$58FF`

Сопоставлены реестры и [аудиты устройств](accept-556a.md), [музыки](accept-566c.md), [координат](accept-579c.md) и [LINE](accept-58a7.md). Результаты WebMSX ниже относятся к ранее выполненным выборочным проверкам; повторно тесты не запускались.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$55F8–$561C`, имя устройства | [basic-device-name.mjs](../../src/rom/basic-device-name.mjs), 56 случаев | Расширения, изменяемые данные: [#3439](http://localhost:8080/work_packages/3439) |
| `$561D–$5649`, обработчик устройства | [basic-device-handler.mjs](../../src/rom/basic-device-handler.mjs), 336 этапов и 80 связанных случаев | BIOS подменён, реальные слоты и ошибки: [#3445](http://localhost:8080/work_packages/3445) |
| `$564A–$566B`, операция устройства | [basic-device-operation.mjs](../../src/rom/basic-device-operation.mjs), 252 случая до CALSLT | Реальная операция устройства: [#3445](http://localhost:8080/work_packages/3445) |
| `$566C–$569E`, начало музыки | [basic-music-start.mjs](../../src/rom/basic-music-start.mjs), этапные и 32 связанных случая | Обработчики и воспроизведение: [#3483](http://localhost:8080/work_packages/3483) |
| `$569F–$56E7`, выбор музыкальной команды | [basic-music-dispatch.mjs](../../src/rom/basic-music-dispatch.mjs), 280 этапов и 24 связанных случая | Проверены переходы до обработчиков; сами обработчики отдельно: [#3483](http://localhost:8080/work_packages/3483) |
| `$56E8–$5718`, символ | [basic-music-character.mjs](../../src/rom/basic-music-character.mjs), 96 случаев | Границы памяти и прерывания: [#3483](http://localhost:8080/work_packages/3483) |
| `$5719–$5759`, `$5795–$579B`, число и знак | [basic-music-number.mjs](../../src/rom/basic-music-number.mjs), [basic-music-negate.mjs](../../src/rom/basic-music-negate.mjs), 400 и 80 этапов, 32 связанных случая | Реальные вызываемые процедуры и ошибки: [#3483](http://localhost:8080/work_packages/3483) |
| `$575A–$5794`, переменная | [basic-music-variable.mjs](../../src/rom/basic-music-variable.mjs), 104 этапа и 20 связанных случаев | Поиск значения, преобразование, стек и вложенный разбор: [#3483](http://localhost:8080/work_packages/3483) |
| `$579C–$57E4`, координаты | [basic-graphics-coordinates.mjs](../../src/rom/basic-graphics-coordinates.mjs), 360 этапов и 16 связанных случаев | Ошибки, хуки и устройства: [#3475](http://localhost:8080/work_packages/3475) |
| `$57E5–$5802`, PSET/PRESET | [basic-graphics-pset.mjs](../../src/rom/basic-graphics-pset.mjs), 96 этапов и 80 связанных случаев | BIOS подменён; VDP и режимы не проверены: [#3478](http://localhost:8080/work_packages/3478), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5803–$584C`, POINT | [basic-graphics-point.mjs](../../src/rom/basic-graphics-point.mjs), 120 этапов и 40 связанных случаев | Чтение реального пикселя: [#3478](http://localhost:8080/work_packages/3478), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$584D–$5870`, цвет | [basic-graphics-colour.mjs](../../src/rom/basic-graphics-colour.mjs), 192 этапа совместно с `$59BC–$59C4` | SETATR и VDP за границей проверки: [#3475](http://localhost:8080/work_packages/3475) |
| `$5871–$587A`, `$5883–$588D`, `$5898–$589A`, разность | [basic-graphics-difference.mjs](../../src/rom/basic-graphics-difference.mjs), 375 случаев | Контексты графики и хуки: [#3475](http://localhost:8080/work_packages/3475) |
| `$587B–$5882`, смена знака | [negate-hl.mjs](../../src/rom/negate-hl.mjs), 6144 комбинации HL/F | Зависимые графические вызовы: [#3475](http://localhost:8080/work_packages/3475) |
| `$588E–$5897`, `$589B–$58A6`, обмен координат | [exchange-graphics-y.mjs](../../src/rom/exchange-graphics-y.mjs), [exchange-graphics-x.mjs](../../src/rom/exchange-graphics-x.mjs), по 120 случаев и 60 перекрытий X | Реальная графическая цепочка: [#3475](http://localhost:8080/work_packages/3475) |
| `$58A7–$58C0`, начало LINE | [basic-graphics-line-start.mjs](../../src/rom/basic-graphics-line-start.mjs), 96 этапов и 12 связанных случаев | Отрисовка отдельно: [#3482](http://localhost:8080/work_packages/3482), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$58C1–$58FB`, прямоугольник | [basic-graphics-box-fill.mjs](../../src/rom/basic-graphics-box-fill.mjs), подготовка и цикл, 96 связанных случаев | BIOS заглушен; реальный VDP и VRAM: [#3475](http://localhost:8080/work_packages/3475) |
| `$58FC–$5911`, обёртка LINE | [basic-graphics-line-wrapper.mjs](../../src/rom/basic-graphics-line-wrapper.mjs), 72 этапа совместно с `$59B4` | Рисование за границей теста: [#3482](http://localhost:8080/work_packages/3482), VDP [#3475](http://localhost:8080/work_packages/3475) |

Тесты с заменой BIOS не подтверждают фактическую работу VDP, PSG, дисков или расширений. Вложенный музыкальный разбор, прерывания и ошибки требуют отдельных проверок.

## Сверка LINE, PAINT и CIRCLE `$5900–$5BFF`

Сопоставлены реестры и аудиты [LINE](accept-58a7.md), [PAINT](accept-59c5.md), [CIRCLE](accept-5b0b.md); приведены ранее выполненные выборочные проверки, без повторного запуска.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$58FC–$5911`, обёртка LINE | [basic-graphics-line-wrapper.mjs](../../src/rom/basic-graphics-line-wrapper.mjs), 72 этапа совместно с `$59B4` | Фактическое рисование за границей: [#3482](http://localhost:8080/work_packages/3482), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5912–$593B`, стороны прямоугольника | [basic-graphics-line-wrapper.mjs](../../src/rom/basic-graphics-line-wrapper.mjs), 120 случаев | Фактическое рисование за границей: [#3475](http://localhost:8080/work_packages/3475) |
| `$593C–$59B3`, линия | [basic-graphics-line-draw.mjs](../../src/rom/basic-graphics-line-draw.mjs), подготовка, выбор оси, цикл и 16 связанных случаев | Видео-BIOS заглушен; VDP и режимы: [#3475](http://localhost:8080/work_packages/3475) |
| `$59B4–$59BB`, сдвиг DE | [shift-de-right.mjs](../../src/rom/shift-de-right.mjs), все значения DE при F=E и 6144 комбинации с RAM | Прерывания и вызывающие контексты: [#3475](http://localhost:8080/work_packages/3475) |
| `$59BC–$59C4`, цвет | [basic-graphics-colour.mjs](../../src/rom/basic-graphics-colour.mjs), 192 случая совместно с `$584D–$5870` | Режим и настоящий вывод ошибки: [#3475](http://localhost:8080/work_packages/3475) |
| `$59C5–$59F3`, начало PAINT | [basic-graphics-paint-start.mjs](../../src/rom/basic-graphics-paint-start.mjs), 240 этапов | Парсер и видео-BIOS за границами: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$59F4–$5A37`, направление заливки | [basic-graphics-paint-direction.mjs](../../src/rom/basic-graphics-paint-direction.mjs), 320 этапов | Настоящие STOREC/TUPC/TDOWNC и IRQ: [#3475](http://localhost:8080/work_packages/3475) |
| `$5A38–$5A70`, поиск границы | [basic-graphics-paint-span.mjs](../../src/rom/basic-graphics-paint-span.mjs), 160 этапов | FETCHC и реальные пиксели: [#3475](http://localhost:8080/work_packages/3475) |
| `$5A71–$5AC1`, цикл PAINT | [basic-graphics-paint-loop.mjs](../../src/rom/basic-graphics-paint-loop.mjs), 288 этапов | SCANR/LEFTC, VDP и VRAM: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5AC2–$5ADB`, стек PAINT | [basic-graphics-paint-stack.mjs](../../src/rom/basic-graphics-paint-stack.mjs), 128 этапов и 96 перекрытий | Дальнейшее переполнение стека: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5ADC–$5B0A`, сканирование PAINT | [basic-graphics-paint-scan.mjs](../../src/rom/basic-graphics-paint-scan.mjs), 192 этапа | Реальный поиск и VRAM: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5B0B–$5B3D`, начало CIRCLE | [basic-graphics-circle-start.mjs](../../src/rom/basic-graphics-circle-start.mjs), 240 этапов; помощник `$5B0B–$5B10` общий с DRAW | Вызываемые функции и полный ввод: [#3481](http://localhost:8080/work_packages/3481), VDP [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5B3E–$5B84`, углы | [basic-graphics-circle-angles.mjs](../../src/rom/basic-graphics-circle-angles.mjs), 168 этапов | DCOMPR и GTASPC за границами: [#3475](http://localhost:8080/work_packages/3475) |
| `$5B85–$5BBC`, пропорции | [basic-graphics-circle-aspect.mjs](../../src/rom/basic-graphics-circle-aspect.mjs), 216 этапов | Выражения и арифметика: [#3475](http://localhost:8080/work_packages/3475) |
| `$5BBD–$5C05`, цикл CIRCLE | [basic-graphics-circle-loop.mjs](../../src/rom/basic-graphics-circle-loop.mjs), 192 этапа | Реальный вывод, дуги, ошибки, IRQ и VRAM: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |

Наличие перенесённых частей отрисовки не подтверждает полноту LINE, PAINT или CIRCLE: проверки видеоопераций использовали границы и заглушки.

## Сверка CIRCLE, DRAW и DIM `$5C00–$5EFF`

Сопоставлены реестры и аудиты [CIRCLE](accept-5b0b.md), [DRAW](accept-5d6e.md), [его таблицы](accept-5d83.md), [команд DRAW](accept-5db1.md) и [DIM](accept-5e9a.md). Проверки ранее выполнены выборочно; сейчас не перезапускались.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$5BBD–$5C05`, цикл CIRCLE | [basic-graphics-circle-loop.mjs](../../src/rom/basic-graphics-circle-loop.mjs), 192 этапа и 48 следующих точек | Сравнение и вывод за границами: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5C06–$5C47`, точки CIRCLE | [basic-graphics-circle-points.mjs](../../src/rom/basic-graphics-circle-points.mjs), 144 этапа | Реальная постановка точек: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5C48–$5C6F`, дуга | [basic-graphics-circle-arc.mjs](../../src/rom/basic-graphics-circle-arc.mjs), 96 этапов и 288 перекрытий стека | DCOMPR за границей: [#3475](http://localhost:8080/work_packages/3475) |
| `$5C70–$5CCC`, вывод CIRCLE | [basic-graphics-circle-render.mjs](../../src/rom/basic-graphics-circle-render.mjs), 360 этапов | SCALXY/MAPXYC/SETC, VDP и VRAM: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5CCD–$5CEA`, позиция | [basic-graphics-circle-position.mjs](../../src/rom/basic-graphics-circle-position.mjs), 48 этапов | Рисование линии за границей: [#3475](http://localhost:8080/work_packages/3475) |
| `$5CEB–$5D16`, масштаб | [basic-graphics-circle-scale.mjs](../../src/rom/basic-graphics-circle-scale.mjs), 120 этапов | Умножение, значения и перекрытия памяти: [#3475](http://localhost:8080/work_packages/3475) |
| `$5D17–$5D6D`, аргументы CIRCLE | [basic-graphics-circle-argument.mjs](../../src/rom/basic-graphics-circle-argument.mjs), 420 случаев | Арифметика и полная команда: [#3481](http://localhost:8080/work_packages/3481), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5D6E–$5D82`, `$5DB1–$5DD7`, направление DRAW | [basic-graphics-draw-direction.mjs](../../src/rom/basic-graphics-draw-direction.mjs), 384 этапа и 96 связанных проверок входа | Разбор после границы, ошибка и графика: [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5D83–$5DB0`, таблица DRAW | [basic-draw-command-data.mjs](../../src/rom/basic-draw-command-data.mjs), 62 проверки поиска и адресов; данные, не процедура | Полное выполнение команд отдельно: [#3445](http://localhost:8080/work_packages/3445); [#3480](http://localhost:8080/work_packages/3480) |
| `$5DD8–$5DFE`, координаты DRAW | [basic-graphics-draw-coordinate.mjs](../../src/rom/basic-graphics-draw-coordinate.mjs), 192 случая | Вычисление аргументов и ошибки за границей: [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5DFF–$5E41`, движение DRAW | [basic-graphics-draw-move.mjs](../../src/rom/basic-graphics-draw-move.mjs), 352 этапа и 64 связанных | Реальное рисование и IRQ: [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5E42–$5E65`, `$5E87–$5E99`, параметры DRAW | [basic-graphics-draw-options.mjs](../../src/rom/basic-graphics-draw-options.mjs), 288 этапов; перекрывающиеся входы [draw-flags.mjs](../../src/rom/draw-flags.mjs) и [flag-tails.mjs](../../src/rom/flag-tails.mjs) проверялись отдельно | SETATR, SCALXY, выражение, ошибка и слоты: [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5E66–$5E86`, масштаб DRAW | [basic-graphics-draw-scale.mjs](../../src/rom/basic-graphics-draw-scale.mjs), 128 этапов и 80 связанных случаев | Графика и IRQ: [#3480](http://localhost:8080/work_packages/3480), VDP [#3475](http://localhost:8080/work_packages/3475) |
| `$5E9A–$5EA8`, вход DIM | [basic-dim-entry.mjs](../../src/rom/basic-dim-entry.mjs), 96 этапов; `$5EA4` — также вход поиска | Полная цепочка DIM: [#3454](http://localhost:8080/work_packages/3454) |
| `$5EA4–$5EC4`, имя переменной | [basic-variable-name-scan.mjs](../../src/rom/basic-variable-name-scan.mjs), 81 связанный случай | H_PTRG и поиск переменной: [#3447](http://localhost:8080/work_packages/3447) |
| `$5EC5–$5F07`, тип переменной | [basic-variable-type-select.mjs](../../src/rom/basic-variable-type-select.mjs), 512 этапов и 81 связанный случай | Полный поиск и нестандартные символы: [#3447](http://localhost:8080/work_packages/3447) |

Отдельные проверки не подтверждают полную отрисовку, VRAM, прерывания и ошибки; DIM и поиск массивов продолжаются за пределами этого диапазона.

## Сверка переменных, массивов и PRINT USING `$5F00–$61FF`

Сопоставлены реестры и аудиты [переменных](accept-5e9a.md), [массивов](accept-6000.md), [PRINT USING](accept-6100.md). Проверки ранее выполнены выборочно; сейчас не перезапускались.

| Диапазон / роль | Перенос и свидетельство | Остаток / существующая задача |
|---|---|---|
| `$5EC5–$5F07`, тип переменной | [basic-variable-type-select.mjs](../../src/rom/basic-variable-type-select.mjs), 512 этапов и 81 связанный случай | Полный поиск и нестандартные символы: [#3447](http://localhost:8080/work_packages/3447) |
| `$5F08–$5F5C`, поиск | [basic-variable-search.mjs](../../src/rom/basic-variable-search.mjs), 30 случаев, 15 связанных, 180 перекрытий | Циклические таблицы, IRQ и слоты: [#3447](http://localhost:8080/work_packages/3447) |
| `$5F5D–$5FB9`, результат поиска | [basic-variable-search-result.mjs](../../src/rom/basic-variable-search-result.mjs), 96 этапов и связанные случаи | Нехватка памяти и ошибки: [#3447](http://localhost:8080/work_packages/3447) |
| `$5FBA–$5FE7`, индекс массива | [basic-array-subscript.mjs](../../src/rom/basic-array-subscript.mjs), 160 этапов | Измерения, вычисление операндов, ошибки: [#3454](http://localhost:8080/work_packages/3454) |
| `$5FE8–$6022`, поиск массива | [basic-array-search.mjs](../../src/rom/basic-array-search.mjs), 192 этапа и связанный поиск | Структуры и ошибки: [#3454](http://localhost:8080/work_packages/3454) |
| `$6023–$6063`, создание массива | [basic-array-create.mjs](../../src/rom/basic-array-create.mjs), 192 этапа и связанный сценарий | Умножение, очистка, нехватка памяти и перекрытия: [#3454](http://localhost:8080/work_packages/3454) |
| `$6064–$6081`, `$60AD–$60B0`, очистка массива | [basic-array-clear.mjs](../../src/rom/basic-array-clear.mjs), 128 случаев; [restore-temp2.mjs](../../src/rom/restore-temp2.mjs), 20 случаев | Границы памяти и стека, DCOMPR, слоты: [#3454](http://localhost:8080/work_packages/3454) |
| `$6082–$60AC`, индекс | [basic-array-index.mjs](../../src/rom/basic-array-index.mjs), 224 случая, связанная цепочка и 128 перекрытий стека | Умножение, DCOMPR и ошибки: [#3454](http://localhost:8080/work_packages/3454) |
| `$60B1–$60DB`, начало PRINT USING | [basic-print-using-start.mjs](../../src/rom/basic-print-using-start.mjs), 224 случая | Выражение и вывод за границами: [#3477](http://localhost:8080/work_packages/3477) |
| `$60DC–$612C`, сканирование формата | [basic-print-using-scan.mjs](../../src/rom/basic-print-using-scan.mjs), 320 этапов | Полное форматирование и вывод: [#3477](http://localhost:8080/work_packages/3477) |
| `$612D–$6172`, числовой формат | [basic-print-using-numeric-scan.mjs](../../src/rom/basic-print-using-numeric-scan.mjs), 320 этапов и 480 граничных сравнений | Полные значения и ошибки: [#3477](http://localhost:8080/work_packages/3477) |
| `$6173–$6191`, экспонента | [basic-print-using-exponent.mjs](../../src/rom/basic-print-using-exponent.mjs), 56 случаев; входы могут пересекать инструкции | Границы и полный вывод: [#3477](http://localhost:8080/work_packages/3477) |
| `$6192–$61CB`, число | [basic-print-using-number.mjs](../../src/rom/basic-print-using-number.mjs), 140 сравнений | Вызываемые процедуры и ошибки за границами: [#3477](http://localhost:8080/work_packages/3477) |
| `$61CC–$6208`, завершение | [basic-print-using-finish.mjs](../../src/rom/basic-print-using-finish.mjs), 308 сравнений | Реальный вывод и освобождение строки: [#3477](http://localhost:8080/work_packages/3477) |

Подготовленные регистры и RAM в поэтапных проверках не подтверждают полные многомерные массивы, крайние форматы, настоящие устройства или обработку ошибок.

## Сверка PRINT USING, NEW и управления `$6200–$64FF`

Сопоставлены реестры и аудиты [6200](accept-6200.md), [6300](accept-6300.md), [6400](accept-6400.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Существующую профильную карточку для некоторых команд ещё требуется уточнить; до этого остаток отнесён к инвентаризации [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$61CC–$6208`, завершение PRINT USING | [basic-print-using-finish.mjs](../../src/rom/basic-print-using-finish.mjs), 308 этапов | Настоящие освобождение и вывод; [#3477](http://localhost:8080/work_packages/3477) |
| `$6209–$6245`, строка PRINT USING | [basic-print-using-string.mjs](../../src/rom/basic-print-using-string.mjs), 308 этапов | Произвольные выражения и вывод; [#3477](http://localhost:8080/work_packages/3477) |
| `$6246–$624F`, знак | [basic-print-using-sign.mjs](../../src/rom/basic-print-using-sign.mjs), 56 этапов | Настоящий OUTDO; [#3477](http://localhost:8080/work_packages/3477) |
| `$6250–$625D`, перенос памяти | [basic-memory-move-backward.mjs](../../src/rom/basic-memory-move-backward.mjs), этапы до DCOMPR и ошибки | Дальнейшие вызовы и ошибки при изменении программы: [#3459](http://localhost:8080/work_packages/3459); границы памяти: [#3455](http://localhost:8080/work_packages/3455) |
| `$625E–$6274`, стек и память | [basic-stack-words-check.mjs](../../src/rom/basic-stack-words-check.mjs), [basic-memory-space-check.mjs](../../src/rom/basic-memory-space-check.mjs), 256 этапов группы | Слоты и крайние перекрытия: [#3455](http://localhost:8080/work_packages/3455) |
| `$6275–$6285`, ошибка памяти | [basic-memory-error.mjs](../../src/rom/basic-memory-error.mjs), 56 этапов | Перестроение ссылок и выдача ошибки: [#3455](http://localhost:8080/work_packages/3455), [#3459](http://localhost:8080/work_packages/3459) |
| `$6286–$6299`, NEW | [basic-new.mjs](../../src/rom/basic-new.mjs), 84 этапа и 84 перекрытия | Инициализация за границей; [#3459](http://localhost:8080/work_packages/3459) |
| `$629A–$62B9`, начало инициализации | [basic-initialize-start.mjs](../../src/rom/basic-initialize-start.mjs), [basic-default-variable-types.mjs](../../src/rom/basic-default-variable-types.mjs), 48 и 24 этапа | Хуки, IRQ и полный NEW: [#3459](http://localhost:8080/work_packages/3459); холодный запуск: [#3709](http://localhost:8080/work_packages/3709) |
| `$62BA–$62EF`, память и стек | [basic-initialize-memory.mjs](../../src/rom/basic-initialize-memory.mjs), [basic-initialize-stack-entry.mjs](../../src/rom/basic-initialize-stack-entry.mjs), 72 и 192 этапа | Открытые устройства и ошибки закрытия при NEW: [#3459](http://localhost:8080/work_packages/3459); холодный запуск: [#3709](http://localhost:8080/work_packages/3709) |
| `$62F0–$631A`, сброс стека | [reset-basic-stack.mjs](../../src/rom/reset-basic-stack.mjs), 108 случаев | Настоящие устройства, хуки и IRQ при NEW: [#3459](http://localhost:8080/work_packages/3459); холодный запуск: [#3709](http://localhost:8080/work_packages/3709) |
| `$631B–$636D`, управление ловушками | [basic-trap-control.mjs](../../src/rom/basic-trap-control.mjs), 320 случаев регистров, IFF1 и 16 КиБ RAM | IFF2, реальные события и синхронизация; [#3498](http://localhost:8080/work_packages/3498) |
| `$636E–$6388`, сброс ловушек | [basic-trap-clear.mjs](../../src/rom/basic-trap-clear.mjs), [clear-trap-variables.mjs](../../src/rom/clear-trap-variables.mjs), 60 случаев | IRQ и другие карты памяти; [#3498](http://localhost:8080/work_packages/3498) |
| `$6389–$63C8`, обработка ловушек | [basic-trap-dispatch.mjs](../../src/rom/basic-trap-dispatch.mjs), 280 этапов; [pop-hl-return.mjs](../../src/rom/pop-hl-return.mjs), 4096 комбинаций и 176 граничных | Реальные IRQ, обработчики и переполнение; [#3498](http://localhost:8080/work_packages/3498) |
| `$63C9–$63E2`, RESTORE | [basic-restore.mjs](../../src/rom/basic-restore.mjs), 140 этапов и повторные чтения | BIOS подготовлен, экран не проверен; [#3467](http://localhost:8080/work_packages/3467) |
| `$63E3–$6423`, STOP/END | [basic-stop-end.mjs](../../src/rom/basic-stop-end.mjs), 336 этапов и связанная проверка | Каналы, устройства, вывод и полный CONT; [#3470](http://localhost:8080/work_packages/3470) |
| `$6424–$643D`, CONT/TRON/TROFF | [basic-cont-tron.mjs](../../src/rom/basic-cont-tron.mjs), [trace-on.mjs](../../src/rom/trace-on.mjs), [trace-off.mjs](../../src/rom/trace-off.mjs), выборочные и граничные случаи | Полный STOP→CONT, трассировка и IRQ; [#3470](http://localhost:8080/work_packages/3470) |
| `$643E–$6476`, SWAP | [basic-swap.mjs](../../src/rom/basic-swap.mjs), 308 этапов | Реальные переменные, ошибки и перекрытия; [#3471](http://localhost:8080/work_packages/3471) |
| `$6477–$64A3`, ERASE | [basic-erase-array.mjs](../../src/rom/basic-erase-array.mjs), 140 этапов | Поиск массива и полный цикл; [#3454](http://localhost:8080/work_packages/3454) |
| `$64A4–$64A6`, совместимый вход | [basic-legacy-entries.mjs](../../src/rom/basic-legacy-entries.mjs), часть 84 сравнений | Слоты и косвенные вызовы; профильную задачу уточнить в [#3438](http://localhost:8080/work_packages/3438) |
| `$64A7–$64AE`, регистр символа | [is-uppercase.mjs](../../src/rom/is-uppercase.mjs), 256 байтов × 4 F | Вызывающие контексты; профильную задачу уточнить в [#3438](http://localhost:8080/work_packages/3438) |
| `$64AF–$64EB`, подготовка CLEAR | [basic-clear-setup.mjs](../../src/rom/basic-clear-setup.mjs), 252 этапа | Выражения, ошибки, слоты и каналы; [#3471](http://localhost:8080/work_packages/3471) |
| `$64EC–$6526`, очистка памяти | [basic-clear-memory.mjs](../../src/rom/basic-clear-memory.mjs), 140 этапов | Продолжение, инициализация и устройства; [#3471](http://localhost:8080/work_packages/3471) |

`$6200` — часть инструкции, `$6450` — параметр SYNCHR; самостоятельными процедурами не считаются. Выборочная проверка не доказывает полноценный холодный запуск или работу устройств.

## Сверка NEXT и строк `$6500–$67FF`

Сопоставлены реестры и аудиты [6500](accept-6500.md), [6600](accept-6600.md), [6700](accept-6700.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Привязка остатка к профильным карточкам уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$64EC–$6526`, CLEAR | [basic-clear-memory.mjs](../../src/rom/basic-clear-memory.mjs), 140 этапов | DCOMPR, инициализация и реальные каналы; косвенные вызовы входа `$6520`; [#3471](http://localhost:8080/work_packages/3471) |
| `$6527–$6556`, `$65B6–$65C7`, NEXT | [basic-next-start.mjs](../../src/rom/basic-next-start.mjs), 252 этапа | Поиск FOR, ошибки и вложенные NEXT; [#3468](http://localhost:8080/work_packages/3468) |
| `$6557–$65B5`, значение NEXT | [basic-next-value.mjs](../../src/rom/basic-next-value.mjs), 420 этапов разных типов | Арифметические зависимости, переполнение и полный double; [#3468](http://localhost:8080/work_packages/3468) |
| `$65C8–$65F4`, сравнение строк | [basic-string-compare.mjs](../../src/rom/basic-string-compare.mjs), 112 этапов и связанные случаи | Нестандартные хуки, слоты и IRQ; [#3451](http://localhost:8080/work_packages/3451) |
| `$65F5–$6610`, строка из числа | [basic-string-number-entry.mjs](../../src/rom/basic-string-number-entry.mjs), 280 этапов, целые OCT$/HEX$/BIN$ и STR$ | Дробные STR$, крайние значения и состояния кучи; [#3453](http://localhost:8080/work_packages/3453) |
| `$6611–$6629`, копирование и выделение | [basic-string-copy-allocation.mjs](../../src/rom/basic-string-copy-allocation.mjs), [basic-string-allocate.mjs](../../src/rom/basic-string-allocate.mjs), отдельные и связанные проверки | Сложная куча и перекрытия; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$662A–$6634`, временный дескриптор | [temporary-string-descriptor.mjs](../../src/rom/temporary-string-descriptor.mjs), 144 перекрытия | IRQ, оборачивание SP, слоты; [#3455](http://localhost:8080/work_packages/3455) |
| `$6635–$6653`, анализ строки | [analyze-basic-string.mjs](../../src/rom/analyze-basic-string.mjs), 96 этапов | H_CHRG и крайние перекрытия; [#3451](http://localhost:8080/work_packages/3451) |
| `$6654–$6676`, дескриптор в стек | [push-string-descriptor.mjs](../../src/rom/push-string-descriptor.mjs), 48 случаев | Ошибка, слоты и адреса; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$6677–$668D`, вывод сообщения | [prepare-basic-message.mjs](../../src/rom/prepare-basic-message.mjs), [setup-basic-string-output.mjs](../../src/rom/setup-basic-string-output.mjs), [basic-string-output.mjs](../../src/rom/basic-string-output.mjs), 24/16/240 этапов | Связанная проверка передавала в JS состояние BIOS; собственный экран и VRAM не подтверждены; [#3477](http://localhost:8080/work_packages/3477) |
| `$668E–$66B5`, выделение строки | [basic-string-allocate.mjs](../../src/rom/basic-string-allocate.mjs), выборочные случаи; [pop-af-return.mjs](../../src/rom/pop-af-return.mjs), все слова при фиксированном SP | Сложная куча, оборачивание SP, IRQ; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$66B6–$66F9`, сборка мусора | [basic-string-gc-start.mjs](../../src/rom/basic-string-gc-start.mjs), [basic-string-gc-variables.mjs](../../src/rom/basic-string-gc-variables.mjs), отдельные и связанные случаи | Множество строк и массивов, повтор GC, ошибки, IRQ; [#3455](http://localhost:8080/work_packages/3455) |
| `$66FA–$6741`, массивы GC | [basic-string-gc-arrays.mjs](../../src/rom/basic-string-gc-arrays.mjs), 54 этапа и 24 связанных случая | Пустые структуры и одна строка не исчерпывают массивы; [#3455](http://localhost:8080/work_packages/3455) |
| `$6742–$6762`, дескриптор GC | [basic-string-gc-descriptor.mjs](../../src/rom/basic-string-gc-descriptor.mjs), часть 162 этапов и 12 связанных | Полная сборка и пересечения; [#3455](http://localhost:8080/work_packages/3455) |
| `$6763–$6786`, перемещение GC | [basic-string-gc-move.mjs](../../src/rom/basic-string-gc-move.mjs), 80 перекрытий до `$66B9` | Весь цикл GC; [#3455](http://localhost:8080/work_packages/3455) |
| `$6787–$67C6`, сложение строк | [basic-string-concat.mjs](../../src/rom/basic-string-concat.mjs), 432 этапа, копирование и связанные случаи | Программы и GC не исчерпаны; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$67C7–$67CF`, копирование | [basic-string-copy-bytes.mjs](../../src/rom/basic-string-copy-bytes.mjs), часть 204 этапов | Пересечения, слоты и IRQ; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$67D0–$67FE`, освобождение строки | [basic-string-free-checked.mjs](../../src/rom/basic-string-free-checked.mjs), [free-basic-string.mjs](../../src/rom/free-basic-string.mjs), 64 случая четырёх входов; [pop-hl-return.mjs](../../src/rom/pop-hl-return.mjs) | Нестандартные хуки и IRQ; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |

`$65FF` — первый байт инструкции CALL и одновременно точка входа BIN$; `$67FF` — точка входа LEN. Само расположение на границе страницы не делает их промежуточными байтами или основанием исключить из реестра.

## Сверка строковых функций и файлов `$6800–$69F1`, `$6C00–$6CFF`

Сопоставлены реестры и аудиты [6800](accept-6800.md), [6900](accept-6900.md), [6C00](accept-6c00.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Привязка остатка к профильным карточкам уточняется в [#3438](http://localhost:8080/work_packages/3438); соседний диапазон `$69F2–$6C29` разобран выше.

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$67FF–$6824`, LEN/ASC/CHR$ | [basic-string-character.mjs](../../src/rom/basic-string-character.mjs), 96 связанных LEN/ASC и 36 CHR$ | Все кучи, ошибки, хуки; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$6825–$6828`, дескриптор | [basic-expression-flow.mjs](../../src/rom/basic-expression-flow.mjs), общий хвост; [контракт](contracts-6500-next.md) | Самостоятельная проверка входа, стек и очистка: [#3451](http://localhost:8080/work_packages/3451) |
| `$6829–$6847`, STRING$ | [basic-string-repeat-arguments.mjs](../../src/rom/basic-string-repeat-arguments.mjs), [basic-string-fill.mjs](../../src/rom/basic-string-fill.mjs), 240 этапов и 8 связанных | Ошибки и память; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$6848–$6860`, SPACE$ | [basic-string-fill.mjs](../../src/rom/basic-string-fill.mjs), 140 этапов и 36 связанных | Границы памяти и ошибки; [#3451](http://localhost:8080/work_packages/3451), [#3455](http://localhost:8080/work_packages/3455) |
| `$6861–$6899`, LEFT$/RIGHT$ | [basic-string-slice.mjs](../../src/rom/basic-string-slice.mjs), 336 этапов и 240 связанных | Перекрытия и куча; [#3451](http://localhost:8080/work_packages/3451) |
| `$689A–$68BA`, MID$ | [basic-string-mid.mjs](../../src/rom/basic-string-mid.mjs), 84 этапа и 150 связанных | Ошибки и карты памяти; [#3451](http://localhost:8080/work_packages/3451) |
| `$68BB–$68E2`, VAL | [basic-string-val.mjs](../../src/rom/basic-string-val.mjs), по 32 целых и десятичных связанных случая | Переполнение, ошибочные значения и форматы; [#3453](http://localhost:8080/work_packages/3453) |
| `$68E3–$68EA`, аргументы | [basic-string-slice-arguments.mjs](../../src/rom/basic-string-slice-arguments.mjs), 56 этапов | Стек и изменяемый SYNCHR; [#3451](http://localhost:8080/work_packages/3451) |
| `$68EB–$6927`, начало INSTR | [basic-string-instr-start.mjs](../../src/rom/basic-string-instr-start.mjs), 264 этапа и 8 полных выражений | Выражения, ошибки и хуки; [#3451](http://localhost:8080/work_packages/3451) |
| `$6928–$696D`, поиск INSTR | [basic-string-instr-search.mjs](../../src/rom/basic-string-instr-search.mjs), [basic-string-instr-loop.mjs](../../src/rom/basic-string-instr-loop.mjs), 56 этапов и связанные случаи; внутренние [pop-de-clear-return.mjs](../../src/rom/pop-de-clear-return.mjs), [instr-match-return.mjs](../../src/rom/instr-match-return.mjs) | Состояния, перекрытия памяти, IRQ и слоты; [#3451](http://localhost:8080/work_packages/3451) |
| `$696E–$69E3`, присваивание MID$ | [basic-mid-assign-start.mjs](../../src/rom/basic-mid-assign-start.mjs), [basic-mid-assign-copy.mjs](../../src/rom/basic-mid-assign-copy.mjs), 288 подготовок и копирования; перекрываются [string-copy-prepare.mjs](../../src/rom/string-copy-prepare.mjs), [string-copy-loop.mjs](../../src/rom/string-copy-loop.mjs) | Полный оператор и карты слотов; [#3451](http://localhost:8080/work_packages/3451) |
| `$69E4–$69F1`, необязательная длина | [basic-string-optional-length.mjs](../../src/rom/basic-string-optional-length.mjs), 64 этапа и 150 связанных MID$ | Вызовы и ошибки; [#3451](http://localhost:8080/work_packages/3451) |
| `$6BFB–$6C29`, CLOSE | [basic-close-list.mjs](../../src/rom/basic-close-list.mjs), [basic-close-all-channels.mjs](../../src/rom/basic-close-all-channels.mjs), выборочные этапы | Фактическое закрытие устройств; [#3503](http://localhost:8080/work_packages/3503) |
| `$6C2A–$6C86`, файловый ввод-вывод | [basic-file-io.mjs](../../src/rom/basic-file-io.mjs), 456 этапов и 150 перекрытий входа `$6C62` | Файловые хуки, реальные дисковые операции и ошибки; [#3503](http://localhost:8080/work_packages/3503) |
| `$6C87–$6CE9`, INPUT$ | [basic-input-string.mjs](../../src/rom/basic-input-string.mjs), 432 этапа | Парсер, выделение строки, клавиатура и канал за границами; [#3503](http://localhost:8080/work_packages/3503) |
| `$6CEA–$6CF2`, дополнительный канал | [basic-channel-extra.mjs](../../src/rom/basic-channel-extra.mjs), часть 210 этапов | B=0 и переполнение при очистке; [#3503](http://localhost:8080/work_packages/3503) |
| `$6CF3–$6CFA`, хвосты | [pop-hl-return.mjs](../../src/rom/pop-hl-return.mjs), 4096 сочетаний и 176 граничных; [channel-fill.mjs](../../src/rom/channel-fill.mjs), 20 и 240 случаев | Пересечения стека и слоты; [#3503](http://localhost:8080/work_packages/3503) |
| `$6CFB–$6D02`, позиция канала | [channel-position.mjs](../../src/rom/channel-position.mjs), 36 случаев | Полные файловые цепочки; [#3503](http://localhost:8080/work_packages/3503) |

`$6800–$6802` и `$6920` — не самостоятельные входы; параметры SYNCHR `$682B/$6831/$6836/$68E5/$68FF/$6907/$6911/$696F/$6996/$69EB/$69F0/$6C89/$6C8B/$6CB5` следует отдельно сверить с каталогом ROM-данных.

## Сверка файлов и устройств `$6D00–$6FFF`

Сопоставлены реестры и аудиты [6D00](accept-6d00.md), [6E00](accept-6e00.md), [6F00](accept-6f00.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Привязка остатка к профильным карточкам уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$6CFB–$6D02`, позиция канала | [channel-position.mjs](../../src/rom/channel-position.mjs), 36 сравнений | Полные файловые цепочки; [#3503](http://localhost:8080/work_packages/3503) |
| `$6D03–$6D47`, LOC/LOF/EOF/FPOS | [basic-file-functions.mjs](../../src/rom/basic-file-functions.mjs), 408 этапов | Хуки, файлы и ошибки за границами; [#3503](http://localhost:8080/work_packages/3503) |
| `$6D48–$6D54`, непосредственная команда | [basic-direct-statement-entry.mjs](../../src/rom/basic-direct-statement-entry.mjs), 32 этапа и связанный dispatch | BIOS, закрытие, ошибка; [#3503](http://localhost:8080/work_packages/3503) |
| `$6D55–$6D7A`, перенаправление | [basic-channel-redirection.mjs](../../src/rom/basic-channel-redirection.mjs), 216 этапов; [channel-byte.mjs](../../src/rom/channel-byte.mjs), 1024 сочетания | Полный разбор, устройства, ошибки; [#3503](http://localhost:8080/work_packages/3503) |
| `$6D7B–$6D82`, закрытие канала | [close-basic-channel.mjs](../../src/rom/close-basic-channel.mjs), часть 96 сравнений | Дисковые хуки и диспетчер; [#3503](http://localhost:8080/work_packages/3503) |
| `$6D83–$6DC5`, начало ввода | [basic-file-input-start.mjs](../../src/rom/basic-file-input-start.mjs), 240 этапов | GETYPR, поиск переменной и чтение; [#3503](http://localhost:8080/work_packages/3503) |
| `$6DC6–$6E0C`, разбор ввода | [basic-file-input-scan.mjs](../../src/rom/basic-file-input-scan.mjs), 192 этапа и 864 связанных сравнения | Реальное устройство и завершение поля; [#3503](http://localhost:8080/work_packages/3503) |
| `$6E0D–$6E6A`, завершение ввода | [basic-file-input-finish.mjs](../../src/rom/basic-file-input-finish.mjs), 408 этапов | H_BAKU, диск, полное преобразование и присваивание; [#3503](http://localhost:8080/work_packages/3503) |
| `$6E6B–$6E91`, ошибка файла | [file-error-dispatch.mjs](../../src/rom/file-error-dispatch.mjs), 200 случаев до `$406F` | Общий обработчик, сообщение и закрытие файлов; [#3503](http://localhost:8080/work_packages/3503) |
| `$6E92–$6F14`, BLOAD/BSAVE | [basic-binary-load-save.mjs](../../src/rom/basic-binary-load-save.mjs), 576 этапов и 24 связанных варианта BLOAD до границ | Реальные носители, ошибки, хуки и запуск загруженного кода; [#3501](http://localhost:8080/work_packages/3501) |
| `$6F15–$6F75`, имя устройства | [basic-device-name-start.mjs](../../src/rom/basic-device-name-start.mjs), [basic-device-name-match.mjs](../../src/rom/basic-device-name-match.mjs), этапные и связанные случаи | Хуки заменены RET; реальные расширения и длины; [#3503](http://localhost:8080/work_packages/3503), [#3505](http://localhost:8080/work_packages/3505) |
| `$6F76–$6F8E`, имена и указатели | [Данные ROM](../rom-data.md): CAS/LPT/CRT/GRP и указатели | Связать с полным вызовом устройств; не процедуры |
| `$6F8F–$6FB6`, диспетчер устройства | [basic-device-dispatch.mjs](../../src/rom/basic-device-dispatch.mjs), 240 случаев до устройств | Реальные I/O и хуки; [#3503](http://localhost:8080/work_packages/3503), [#3505](http://localhost:8080/work_packages/3505) |
| `$6FB7–$7013`, запись кассеты | [basic-tape-save.mjs](../../src/rom/basic-tape-save.mjs), 552 этапа | Кассетный BIOS, носитель, ошибки и IRQ; [#3501](http://localhost:8080/work_packages/3501) |

`$6D00`, `$6D89`, `$6E00` — части инструкций; `$6D5F/$6E97/$6EA2/$6EB0/$6ED6/$6EE2/$6FBF` — параметры SYNCHR, не самостоятельные процедуры.

## Сверка кассеты и экранных устройств `$7000–$72FF`

Сопоставлены реестры и аудиты [7000](accept-7000.md), [7100](accept-7100.md), [7200](accept-7200.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Привязка остатка к профильным карточкам уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$6FB7–$7013`, запись кассеты | [basic-tape-save.mjs](../../src/rom/basic-tape-save.mjs), 552 этапа | Реальные BIOS и носитель; [#3501](http://localhost:8080/work_packages/3501) |
| `$7014–$703E`, чтение кассеты | [basic-tape-load.mjs](../../src/rom/basic-tape-load.mjs), 264 этапа | Реальное чтение и ошибки; [#3501](http://localhost:8080/work_packages/3501) |
| `$703F–$708B`, CLOAD | [basic-cload.mjs](../../src/rom/basic-cload.mjs), 288 этапов | Полная загрузка и завершение; [#3501](http://localhost:8080/work_packages/3501) |
| `$708C–$70B7`, имя кассетного файла | [basic-tape-filename.mjs](../../src/rom/basic-tape-filename.mjs), 216 этапов и 10 связанных копирований | Выражения и ошибки; [#3501](http://localhost:8080/work_packages/3501) |
| `$70B8–$70FE`, поиск на кассете | [basic-tape-search.mjs](../../src/rom/basic-tape-search.mjs), 288 этапов и 21 связанный случай | Настоящее чтение заголовка и вывод; [#3501](http://localhost:8080/work_packages/3501) |
| `$70FF–$710C`, сообщения | [Данные ROM](../rom-data.md), Found/Skip | Реальный вывод отдельно; не процедуры |
| `$710D–$715C`, заголовок кассеты | [basic-tape-header.mjs](../../src/rom/basic-tape-header.mjs), 432 этапа | BIOS, кассета и ошибки; [#3501](http://localhost:8080/work_packages/3501) |
| `$715D–$7181`, чтение программы | [basic-tape-program-read.mjs](../../src/rom/basic-tape-program-read.mjs), 144 этапа | Реальный носитель и сквозное чтение; [#3501](http://localhost:8080/work_packages/3501) |
| `$7182–$7195`, `$71A2–$71B5`, `$71C7–$71DA`, таблицы GRP/CRT/CAS | [Данные ROM](../rom-data.md), указатели устройств | Выполнение обработчиков отдельно |
| `$7196–$71A1`, `$71B6–$71C6`, экранное устройство | [basic-screen-device.mjs](../../src/rom/basic-screen-device.mjs), 144 этапа и 1024 сравнения ветвления | GRPPRT, CHPUT, ошибки и имя за границей; [#3473](http://localhost:8080/work_packages/3473), [#3503](http://localhost:8080/work_packages/3503) |
| `$71DB–$7229`, открытие/закрытие кассеты | [basic-tape-channel-open-close.mjs](../../src/rom/basic-tape-channel-open-close.mjs), 264 этапа | Реальный поиск, BIOS, запись, носитель, хуки; [#3501](http://localhost:8080/work_packages/3501) |
| `$722A–$7280`, обмен каналом | [basic-tape-channel-io.mjs](../../src/rom/basic-tape-channel-io.mjs), 408 этапов и 40 связанных сравнений | Реальная запись блока; [#3501](http://localhost:8080/work_packages/3501) |
| `$7281–$72A5`, буфер кассеты | [basic-tape-buffer.mjs](../../src/rom/basic-tape-buffer.mjs), 96 этапов | Перекрытия со стеком, карты памяти, полный обмен; [#3501](http://localhost:8080/work_packages/3501) |
| `$72A6–$72B9`, таблица LPT | [Данные ROM](../rom-data.md), 10 указателей | Реальные обработчики принтера отдельно |
| `$72BA–$7303`, обёртки BIOS | [basic-tape-bios.mjs](../../src/rom/basic-tape-bios.mjs), 336 этапов принтера и TAPIN/TAPOUT/TAPION/TAPOON | Реальные BIOS, обмен, ошибки и IRQ; [#3501](http://localhost:8080/work_packages/3501) |

## Сверка ввода-вывода и PLAY `$7300–$74FF`, `$7600–$76FF`

Сопоставлены реестры и аудиты [7300](accept-7300.md), [7400](accept-7400.md), [7600](accept-7600.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Соседний `$7500–$75FF` разобран выше; привязка остатка уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$72F8–$7303`, регистры вывода | [restore-output-registers.mjs](../../src/rom/restore-output-registers.mjs), 1024 сочетания и 76 граничных | TAPOON и IRQ; [#3501](http://localhost:8080/work_packages/3501) |
| `$7304–$7322`, завершение принтера | [end-printer-output.mjs](../../src/rom/end-printer-output.mjs), [end-printer-output-resume.mjs](../../src/rom/end-printer-output-resume.mjs), 60 и 36 сравнений | Настоящий принтер и ошибки; [#3503](http://localhost:8080/work_packages/3503) |
| `$7323–$7330`, ошибка и новая строка | [basic-error-output.mjs](../../src/rom/basic-error-output.mjs), [basic-newline-output.mjs](../../src/rom/basic-newline-output.mjs), проверки позиции и CRLF | Настоящий H_CRDO и экран во всех путях; [#3477](http://localhost:8080/work_packages/3477) |
| `$7331–$7346`, позиция вывода | [reset-basic-output-position.mjs](../../src/rom/reset-basic-output-position.mjs), 40 этапов | Файловое устройство и BIOS; [#3477](http://localhost:8080/work_packages/3477), [#3503](http://localhost:8080/work_packages/3503) |
| `$7347–$7366`, INKEY$ | [basic-inkey.mjs](../../src/rom/basic-inkey.mjs), 144 этапа и 18 BIOS-входов | Реальная клавиатура и полный BIOS; [#3491](http://localhost:8080/work_packages/3491) |
| `$7367–$7373`, вывод символа | [basic-character-output.mjs](../../src/rom/basic-character-output.mjs), 96 этапов и 32 связанных | OUTDO/ISFLIO подменены; [#3477](http://localhost:8080/work_packages/3477) |
| `$7374–$73B6`, ввод строки из файла | [basic-file-line-input.mjs](../../src/rom/basic-file-line-input.mjs), 264 этапа | Реальный источник, закрытие и ошибки; [#3503](http://localhost:8080/work_packages/3503) |
| `$73B7–$73E3`, MOTOR/SOUND | [basic-motor-sound.mjs](../../src/rom/basic-motor-sound.mjs), 432 этапа и 14 связанных SOUND до модели PSG | Реальное устройство, звук, ошибки, хуки; [#3486](http://localhost:8080/work_packages/3486) |
| `$73E4`, пробел PLAY | [Данные ROM](../rom-data.md), один байт | Учитывать при разборе; не процедура |
| `$73E5–$7506`, старт и разбор PLAY | [basic-play-start.mjs](../../src/rom/basic-play-start.mjs), поэтапные и 6 связанных PLAY | Очереди подготовлены искусственно; GETVCP/GETVC2/STRTMS/GICINI, IRQ и звук; [#3483](http://localhost:8080/work_packages/3483) |
| `$75FC–$763D`, пауза и нота | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), часть 200 этапов | Ошибки и крайние параметры; [#3483](http://localhost:8080/work_packages/3483) |
| `$763E–$7683`, буквенная нота | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), 200 сравнений | Регистр и настоящее звучание; [#3483](http://localhost:8080/work_packages/3483) |
| `$7684–$76C7`, длительность | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), 240 этапов | Числовые процедуры, округление и ошибки; [#3483](http://localhost:8080/work_packages/3483) |
| `$76C8–$76E9`, точки длительности | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), 150 этапов | Длинные последовательности; [#3483](http://localhost:8080/work_packages/3483) |
| `$76EA–$7725`, очередь | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), 120 этапов до BIOS; есть связанный трёхголосный случай с заглушками | Реальная очередь, звук, время и IRQ; [#3483](http://localhost:8080/work_packages/3483) |

`$73C1/$73D4/$7436` — параметры SYNCHR, не самостоятельные процедуры. Данные таблиц нот `$755F–$7585` выделены в разделе `$7500–$75FF`.

## Сверка событий, клавиатуры и запуска `$7700–$78FF`, `$7C00–$7CFF`

Сопоставлены реестры и аудиты [7700](accept-7700.md), [7800](accept-7800.md), [7C00](accept-7c00.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Соседний `$79CC–$7C07` разобран выше; привязка остатка уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$76EA–$7753`, очередь PLAY | [basic-play-parameters.mjs](../../src/rom/basic-play-parameters.mjs), формирование нот до BIOS | Реальная очередь, IRQ и звук; [#3483](http://localhost:8080/work_packages/3483) |
| `$7754–$7757`, константа PAL | [Данные ROM](../rom-data.md), 12000 single | Данные, не процедура |
| `$7758–$7765`, PUT/GET | [basic-put-get-entry.mjs](../../src/rom/basic-put-get-entry.mjs), 96 этапов | Файловые и графические вызовы; ветвь SPRITE: [#3485](http://localhost:8080/work_packages/3485), файловая ветвь: [#3503](http://localhost:8080/work_packages/3503) |
| `$7766–$77A4`, LOCATE | [basic-locate.mjs](../../src/rom/basic-locate.mjs), 270 этапов и 3 случая с BIOS POSIT | Третий аргумент, VRAM и положение курсора; [#3473](http://localhost:8080/work_packages/3473) |
| `$77A5–$77D3`, команды ловушек | [basic-trap-statements.mjs](../../src/rom/basic-trap-statements.mjs), 144 этапа и 128 связанных | Реальные IRQ и устройства; [#3498](http://localhost:8080/work_packages/3498), [#3500](http://localhost:8080/work_packages/3500) |
| `$77D4–$780F`, клавиатурные ловушки | [basic-key-traps.mjs](../../src/rom/basic-key-traps.mjs), 231 этап | Реальная клавиатура и обработчики IRQ; [#3491](http://localhost:8080/work_packages/3491) |
| `$7810–$782F`, `$7838–$785B`, ON-события | [basic-on-trap-parse.mjs](../../src/rom/basic-on-trap-parse.mjs), 176 этапов | H_ONGO, выражение, реальные события; [#3500](http://localhost:8080/work_packages/3500) |
| `$7830–$7837`, возвраты | [parse-option-returns.mjs](../../src/rom/parse-option-returns.mjs), 2048 выборок стека/F | Физические флаги Z80 и все сочетания; [#3500](http://localhost:8080/work_packages/3500) |
| `$785C–$786B`, адрес обработчика | [basic-event-handler-address.mjs](../../src/rom/basic-event-handler-address.mjs), 64 случая и 256 индексов | Реальная регистрация событий; [#3498](http://localhost:8080/work_packages/3498) |
| `$786C–$78A5`, KEY LIST | [basic-key-list.mjs](../../src/rom/basic-key-list.mjs), 468 этапов | Экранный вывод и BIOS; [#3491](http://localhost:8080/work_packages/3491) |
| `$78A6–$78D6`, выбор клавиши | [basic-key-selection.mjs](../../src/rom/basic-key-selection.mjs), 189 этапов и 16 связанных | Выражение и клавиатура; [#3491](http://localhost:8080/work_packages/3491) |
| `$78D7–$78FF`, назначение клавиши | [basic-key-assignment.mjs](../../src/rom/basic-key-assignment.mjs), 240 этапов | Настоящий FNKSB и ошибки; [#3491](http://localhost:8080/work_packages/3491) |
| `$7BCB–$7C07`, доступ к VRAM | [basic-vram-access.mjs](../../src/rom/basic-vram-access.mjs), 320 этапов и выборочные VPOKE/VPEEK | Реальные режимы, CHGMOD, тайминги и выражения; [#3475](http://localhost:8080/work_packages/3475) |
| `$7C08–$7C15`, байтовый аргумент | [basic-byte-argument-bound.mjs](../../src/rom/basic-byte-argument-bound.mjs), 288 сравнений и все пары байтов логической проверки | Выражение, ошибки и хуки; [#3463](http://localhost:8080/work_packages/3463) |
| `$7C16–$7C75`, хуки расширений | [basic-extension-hooks.mjs](../../src/rom/basic-extension-hooks.mjs), 152 этапа и 38 связанных сравнений с RET-хуками | Настоящие расширения, слоты и ошибки; [#3505](http://localhost:8080/work_packages/3505) |
| `$7C76–$7C8E`, начало инициализации | [basic-init-start.mjs](../../src/rom/basic-init-start.mjs), 24 этапа и 3 случая до INIT32 | Холодный запуск, отсутствие RAM и IRQ; [#3709](http://localhost:8080/work_packages/3709), [#3439](http://localhost:8080/work_packages/3439) |
| `$7C8F–$7C9F`, системные переменные | [basic-init-system-variables.mjs](../../src/rom/basic-init-system-variables.mjs), 48 этапов | Полноценные слоты и аппаратура; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7CA0–$7CCE`, переменные | [basic-init-variables.mjs](../../src/rom/basic-init-variables.mjs), 48 этапов | Выделение каналов и границы памяти; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7CCF–$7D13`, старт | [basic-init-startup.mjs](../../src/rom/basic-init-startup.mjs), 240 этапов | VDP/PSG, заставка, прерывания и холодный старт; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |

`$777B/$778C/$77B2/$77B4/$77B6/$77B8/$7840/$7842/$7844/$7846/$78D3/$7C0A/$7C13` — параметры SYNCHR, не процедуры.

## Сверка запуска, расширений и данных `$7D00–$7FFF`

Сопоставлены реестры и аудиты [7D00](accept-7d00.md), [7E00](accept-7e00.md), [7F00](accept-7f00.md). Проверки ранее выполнены выборочно; сейчас не перезапускались. Привязка остатка уточняется в [#3438](http://localhost:8080/work_packages/3438).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$7CCF–$7D13`, начальный запуск | [basic-init-startup.mjs](../../src/rom/basic-init-startup.mjs), 240 этапов | Настоящие IRQ и полный BIOS; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7D14–$7D28`, продолжение загрузки | [basic-boot-resume.mjs](../../src/rom/basic-boot-resume.mjs), 96 этапов | Расширения и холодная загрузка; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7D29–$7D5C`, начальный экран | [basic-boot-display.mjs](../../src/rom/basic-boot-display.mjs), 288 этапов до границ | VDP, вывод и ошибки; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7D5D–$7D70`, поиск RAM | [basic-ram-probe.mjs](../../src/rom/basic-ram-probe.mjs), 96 сравнений и 96 связанных | Полный проход, все слоты и IRQ; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7D71–$7D74`, следующая страница | [ram-search-next-page.mjs](../../src/rom/ram-search-next-page.mjs), выборочные H/флаги | Холодный старт и граница слотов; [#3709](http://localhost:8080/work_packages/3709), [#3439](http://localhost:8080/work_packages/3439) |
| `$7D75–$7DBD`, поиск расширений | [basic-init-extension-scan.mjs](../../src/rom/basic-init-extension-scan.mjs), 264 этапа | Реальные ROM расширений, вторичные слоты, косвенные вызовы, IRQ; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7DBE–$7E19`, завершение расширений | [basic-extension-boot-finish.mjs](../../src/rom/basic-extension-boot-finish.mjs), 240 этапов | Расширения, слоты, IRQ и холодный старт; граница BASIC/BIOS: [#3439](http://localhost:8080/work_packages/3439), холодная загрузка JS: [#3709](http://localhost:8080/work_packages/3709) |
| `$7E1A–$7E29`, чтение слота | [basic-expansion-slot-read.mjs](../../src/rom/basic-expansion-slot-read.mjs), 48 случаев до двух RDSLT | Реальные BIOS-чтения и переключения слотов; [#3439](http://localhost:8080/work_packages/3439) |
| `$7E2A–$7E4A`, адрес слота | [basic-expansion-slot-address.mjs](../../src/rom/basic-expansion-slot-address.mjs), 112 сравнений и 48 связанных до RDSLT | Настоящие расширенные слоты; [#3439](http://localhost:8080/work_packages/3439) |
| `$7E4B–$7E6A`, MAX FILES | [basic-max-files.mjs](../../src/rom/basic-max-files.mjs), 98 сравнений | Закрытие каналов и ошибки; [#3503](http://localhost:8080/work_packages/3503) |
| `$7E6B–$7ED7`, выделение каналов | [basic-channel-allocation-start.mjs](../../src/rom/basic-channel-allocation-start.mjs), [basic-channel-allocation-finish.mjs](../../src/rom/basic-channel-allocation-finish.mjs), этапные и 7 связанных путей с JS DCOMPR | Файловые устройства, нехватка памяти и полные MAX FILES; [#3503](http://localhost:8080/work_packages/3503) |
| `$7ED8–$7F26`, приветствие | [Данные ROM](../rom-data.md), строки версии | Реальный вывод при холодном старте |
| `$7F27–$7F32`, первичный слот | [bios-primary-access.mjs](../../src/core/bios-primary-access.mjs), 64 сравнения в нерасширенных RAM-слотах | IRQ, устройства, самомодификация; [#3439](http://localhost:8080/work_packages/3439) |
| `$7F33–$7F40`, вызов слота | [bios-primary-call.mjs](../../src/core/bios-primary-call.mjs), 32 сравнения | Произвольные вызываемые процедуры, расширенные слоты, IRQ; [#3439](http://localhost:8080/work_packages/3439) |
| `$7F41–$7F92`, `$7F99–$7FB6`, образ RAM | [Данные ROM](../rom-data.md), локально проверено копирование 144 байтов образа | Потребители не подтверждены этим тестом WebMSX |
| `$7F93–$7F98`, шаблоны MAXUPD/MINUPD | [basic-graphics-vector.mjs](../../src/rom/basic-graphics-vector.mjs), 48 сравнений и 16 LINE | Изменение кода и реальный вывод; [#3482](http://localhost:8080/work_packages/3482) |
| `$7FB7–$7FBD`, пустое имя | [empty-device-name.mjs](../../src/rom/empty-device-name.mjs), 1024 A/F с фиксированным B и дополнительно 2048 сравнений всех B × 4 A × 2 F | IRQ, слоты и хуки; [#3503](http://localhost:8080/work_packages/3503) |
| `$7FBE–$7FCA`, расширенный доступ | [bios-expanded-access.mjs](../../src/core/bios-expanded-access.mjs), 160 случаев только `$0123`/RAM | Другие адреса, устройства и IRQ; [#3439](http://localhost:8080/work_packages/3439) |
| `$7FCB–$7FDD`, выбор расширения | [bios-expanded-select.mjs](../../src/core/bios-expanded-select.mjs), 80 случаев | Полные RDSLT/WRSLT и IRQ; [#3439](http://localhost:8080/work_packages/3439) |
| `$7FDE–$7FFF`, заполнение | [Данные ROM](../rom-data.md), нули PAL | Не процедуры |

`$7D00` — середина инструкции; `$7E4C/$7E4E` — параметры SYNCHR, не самостоятельные процедуры.

## Сверка времени, ввода и цвета `$7900–$79CB`

[Аудит](accept-7900.md) и реестр содержат выборочные проверки, которые в этом пакете не перезапускались. Соседний `$79CC–$7C07` разобран выше.

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$7900–$791A`, TIME/CSRLIN | [basic-time-csrlin.mjs](../../src/rom/basic-time-csrlin.mjs), 144 этапа | Живой JIFFY, переполнение и IRQ; [#3494](http://localhost:8080/work_packages/3494) |
| `$791B–$793F`, функция PLAY | [basic-play-function.mjs](../../src/rom/basic-play-function.mjs), 384 этапа до вызовов | Реальная очередь, звук, IRQ; [#3483](http://localhost:8080/work_packages/3483) |
| `$7940–$7959`, `$7966–$7968`, STICK/STRIG | [basic-stick-trig.mjs](../../src/rom/basic-stick-trig.mjs), 168 сравнений и 24 перехода runtime→BIOS | Реальный ввод и возврат; [#3495](http://localhost:8080/work_packages/3495) |
| `$795A–$7965`, `$7969–$797F`, PAD/PDL | [basic-pad-pdl.mjs](../../src/rom/basic-pad-pdl.mjs), 480 этапов до GTPAD/GTPDL | Реальные устройства и ошибки; [#3495](http://localhost:8080/work_packages/3495) |
| `$7980–$79CB`, COLOR | [basic-color-statement.mjs](../../src/rom/basic-color-statement.mjs), 180 этапов, связанные случаи и 6 вариантов с BIOS CHGCLR | VDP/VRAM не сравнивались; [#3473](http://localhost:8080/work_packages/3473) |

`$7912/$799B/$79B0` — параметры SYNCHR, `$7967` — часть операнда JP; не самостоятельные процедуры.

## Отдельно: известные границы BIOS и данные ROM

Диапазон `$0000–$3FFF` включает BIOS, процедуры самого BASIC и данные. В [индексе BIOS](completion-bios.md) насчитаны 46 прямых ссылок на 30 имён и 94 упоминания 90 H_* только в двух индексах; это не полный список необходимых вызовов. RST, числовые и косвенные переходы, хуки и устройства ещё нужно сопоставить с исходным листингом: [#3445](http://localhost:8080/work_packages/3445), границы BASIC/BIOS — [#3439](http://localhost:8080/work_packages/3439), математика и строки — [#3446](http://localhost:8080/work_packages/3446). Примеры уже сопоставленных вызовов и их проверок приведены в таблице BIOS выше; полный процент зависимостей пока не вычислен.

В [каталоге ROM-данных](../rom-data.md) числятся 684 уникальных адреса, или 4,17% окна `$4000–$7FFF`: это объём учтённых данных, а не процент готовности. Их байты ранее сравнивались с PAL ROM и отображённой памятью WebMSX; назначение, все потребители и полнота обнаружения этим не доказаны. Встроенные параметры SYNCHR могут пересекаться с кодом и не должны повторно суммироваться. `$7F93–$7F98` — исполняемые шаблоны, `$7FDE–$7FFF` — заполнение. Отдельно проверить потребителей и косвенные ссылки: [#3444](http://localhost:8080/work_packages/3444), [#3438](http://localhost:8080/work_packages/3438).

В ранее проверенной конфигурации локальный PAL ROM и память WebMSX различались по `$00E1–$00F5` (21 байт): [исследование](3435-reference.md). Результаты для этого участка нельзя автоматически приравнять к проверке локального ROM; другие версии ROM эти сравнения также не подтверждают.

## Дополнительные перекрывающиеся реализации

Сравнение списка файлов с реестром выявило отдельные реализации внутри уже учтённых диапазонов. Их наличие и поэтапные проверки не означают, что охватывающая команда полностью работает.

| Диапазон / роль | Перенос и прежние проверки | Остаток |
|---|---|---|
| `$4FB3–$4FB6`, эквивалентность | [equivalence-byte.mjs](../../src/rom/equivalence-byte.mjs), 8192 H/D/F | Полные выражения и контексты: [#3448](http://localhost:8080/work_packages/3448) |
| `$4FB7–$4FC0`, импликация | [implication-word.mjs](../../src/rom/implication-word.mjs), 8192 H/D/F и 2048 L/E | Полные выражения: [#3448](http://localhost:8080/work_packages/3448) |
| `$6677`, вывод номера | [basic-line-number-output.mjs](../../src/rom/basic-line-number-output.mjs), 60 случаев группы `$340A–$3424` | Настоящий вывод и контекст: [#3456](http://localhost:8080/work_packages/3456) |
| `$63DE–$63E2`, указатель DATA | [data-pointer.mjs](../../src/rom/data-pointer.mjs), 20 случаев при фиксированных HL/DE | Остальные значения и RESTORE: [#3467](http://localhost:8080/work_packages/3467) |
| `$68E6–$68EA`, аргумент строки | [string-argument-stack.mjs](../../src/rom/string-argument-stack.mjs), 1024 сочетания с фиксированным адресом возврата | Переполнение SP и полная цепочка: [#3451](http://localhost:8080/work_packages/3451) |
| `$6A6D–$6A95`, `$6A99–$6A9D`, файловый канал | [file-channel.mjs](../../src/rom/file-channel.mjs), 96 случаев при фиксированных таблицах | Дисковый хук и ошибки за границей: [#3503](http://localhost:8080/work_packages/3503) |
| `$6A96–$6A98`, `$6AB6`, возврат хука | [file-channel-hook-return.mjs](../../src/rom/file-channel-hook-return.mjs), 40 случаев | Сами хуки не исполнялись: [#3503](http://localhost:8080/work_packages/3503) |
| `$7343–$7346`, позиция TTY | [tty-position.mjs](../../src/rom/tty-position.mjs), 20 A/F | Полный вывод: [#3477](http://localhost:8080/work_packages/3477) |
| `$7391–$7396`, завершение ввода | [finish-console-input.mjs](../../src/rom/finish-console-input.mjs), 140 сочетаний, RAM `$C000–$FFFE` | Стек, ROM и `$FFFF`: [#3491](http://localhost:8080/work_packages/3491) |

## Показатели и зависимости сверки

На дату этого среза все 16 384 адреса `$4000–$7FFF` упомянуты в первых столбцах таблиц, включая данные и перекрывающиеся диапазоны. Это **полнота записи адресов**, не количество перенесённых или проверенных процедур. Отдельные входы могут пересекаться, а часть записей объединяет несколько процедур. Поэтому достоверный процент готовности и число полностью принятых процедур по этой таблице не вычислены. Требуется независимая сверка всех входов, ветвей, вызовов и подтверждений: [#3438](http://localhost:8080/work_packages/3438), [#3441](http://localhost:8080/work_packages/3441).

В существующем плане [#3443](http://localhost:8080/work_packages/3443), [#3444](http://localhost:8080/work_packages/3444), [#3445](http://localhost:8080/work_packages/3445) и [#3446](http://localhost:8080/work_packages/3446) предшествуют [#3438](http://localhost:8080/work_packages/3438); затем [#3439](http://localhost:8080/work_packages/3439), матрица [#3441](http://localhost:8080/work_packages/3441) и приёмка [#3516](http://localhost:8080/work_packages/3516). Завершение этой цепочки текущими таблицами не доказано. Дубликаты задач не создавались.

## Дополнительная выборка процедур ниже `$4000`

Это не замыкание всех вызовов BASIC: неполный перечень отмечен в [карте BIOS](completion-bios.md). Здесь указаны лишь найденные реализации и ранее выполненные выборочные проверки; сейчас тесты не перезапускались. По остальным входам и косвенным вызовам нельзя заключать ни наличие, ни отсутствие реализации без проверки [#3445](http://localhost:8080/work_packages/3445).

| Диапазон / роль | Перенос и свидетельство | Остаток |
|---|---|---|
| `$049D–$04BC`, начало INITIO | [bios-initio-prefix.mjs](../../src/core/bios-initio-prefix.mjs), [WebMSX](../../tests/oracle/bios-initio-prefix-check.mjs) | Вход R14, периферия и порты; [#3439](http://localhost:8080/work_packages/3439) |
| `$050E–$052C`, `$0538–$0563`, `$05D2–$05EB`, экран | [bios-screen-initializer.mjs](../../src/core/bios-screen-initializer.mjs), [WebMSX](../../tests/oracle/bios-screen-initializer-check.mjs) | Полное отображение и режимы; [#3439](http://localhost:8080/work_packages/3439), [#3473](http://localhost:8080/work_packages/3473) |
| `$0C3C–$0C4C`, вход IRQ | [bios-keyint-entry.mjs](../../src/core/bios-keyint-entry.mjs), 18 сравнений и реальный IRQ при загрузке | Повторные события, время и IRQ: [#3498](http://localhost:8080/work_packages/3498) |
| `$0D12–$0D32`, матрица клавиатуры | [bios-keyboard-matrix-scan.mjs](../../src/core/bios-keyboard-matrix-scan.mjs), 54 сравнения с подставленными входами | Реальная клавиатура: [#3491](http://localhost:8080/work_packages/3491) |
| `$113B–$1149`, музыкальный тик | [bios-play-voice-tick.mjs](../../src/core/bios-play-voice-tick.mjs), [WebMSX](../../tests/oracle/bios-play-voice-tick-check.mjs) | Реальная частота IRQ и звук: [#3489](http://localhost:8080/work_packages/3489), [#3490](http://localhost:8080/work_packages/3490) |
| `$268C–$2696`, подготовка десятичного вычитания | [basic-decimal-add-start.mjs](../../src/rom/basic-decimal-add-start.mjs), 98 прямых и 2 связанных случая | Продолжение, знаки и крайние форматы: [#3446](http://localhost:8080/work_packages/3446) |
| `$27E6–$280B`, начало умножения | [basic-decimal-multiply-start.mjs](../../src/rom/basic-decimal-multiply-start.mjs), 98 сравнений | Остальные ветви и полноценное умножение: [#3446](http://localhost:8080/work_packages/3446) |
| `$2EB1–$2EBD`, преобразование типов | [basic-numeric-conversion-bridge.mjs](../../src/rom/basic-numeric-conversion-bridge.mjs), 240 случаев | Другие перекрытия и состояния: [#3446](http://localhost:8080/work_packages/3446) |
| `$314A–$3166`, беззнаковое умножение | [basic-unsigned-multiply.mjs](../../src/rom/basic-unsigned-multiply.mjs), 192 сравнения | Полная цепочка, IRQ и слоты: [#3446](http://localhost:8080/work_packages/3446) |
| `$3193–$31E5`, `$3215–$3220`, целое умножение | [basic-integer-multiply.mjs](../../src/rom/basic-integer-multiply.mjs), [128 прямых и 6 выражений](../../tests/oracle/basic-integer-multiply-check.mjs) | Исключения, полный путь переполнения, IRQ: [#3446](http://localhost:8080/work_packages/3446) |
| `$3299–$32B6`, начало FIN | [basic-number-parser-start.mjs](../../src/rom/basic-number-parser-start.mjs), 512 случаев | Последующие ветви, граничные форматы и ошибки: [#3446](http://localhost:8080/work_packages/3446) |
| `$392E–$3FFF`, таблицы BASIC | [Исследование таблиц](392e-3fff.md), выборочные пробы токенизатора | Все потребители и функции: [#3444](http://localhost:8080/work_packages/3444) |
| `$3FE2–$4000`, поиск кадра FOR | [basic-find-for-frame.mjs](../../src/rom/basic-find-for-frame.mjs), 120 сравнений и 8 проверок указателя | DCOMPR за границей, `$4000` — операнд: [#3446](http://localhost:8080/work_packages/3446) |

Дополнительные процедуры ниже `$4000`, отсутствовавшие в основной сводке, перечислены со ссылками на прежние свидетельства в [дополнительной сверке](lower-rom-registry-crosswalk.md). Их ветви, вызовы и контракты требуют независимой проверки; это не завершённый граф BIOS.

## Уточнения независимой сверки входов `$4000–$4217`

- `$404C`: листинг содержит отдельный вход `J404C → $6401`, а [basic-program-end-error-entry.mjs](../../src/rom/basic-program-end-error-entry.mjs) не принимает `$404C` как самостоятельный вход; проверка [oracle](../../tests/oracle/basic-program-end-error-entry-check.mjs) его не перечисляет. Требуется выяснить, используется ли он отдельно, определить контракт и при необходимости реализовать и проверить; переход к `$6401` через `$403C` не подтверждает отдельный вход. Существующие задачи: [#3445](http://localhost:8080/work_packages/3445), [#3469](http://localhost:8080/work_packages/3469).
- `$41FA–$4217`: 480 случаев — вся выборка от `$41B4` до нескольких границ, а не число выполнений этого входа. [Тест](../../tests/oracle/basic-program-line-edit-flow-check.mjs) явно сверяет байты отображённого ROM только для `$41B4–$41DD`; требуется проверить число проходов по `$41FA` и идентичность соответствующих байтов. [#3459](http://localhost:8080/work_packages/3459).
- `$4237/$4247`: тесты используют штатные RET-хуки и границы после возврата; произвольные H_FINI/H_FINE и полная инициализация остаются открытыми. [#3460](http://localhost:8080/work_packages/3460).

В этой сверке тесты не запускались повторно; оценка сделана по их исходному коду и существующим результатам.

Также метки `$4087`, `$4096`, `$40C0`, `$40EC`, `$40EE` встречаются внутри более крупных обработчиков, но как самостоятельные публичные входы и отдельные случаи oracle не подтверждены. Это не доказанная ошибка: сначала проверить прямые и косвенные обращения и определить, должны ли они поддерживаться отдельно. [#3445](http://localhost:8080/work_packages/3445).

Для `$4218–$4236` есть 120 прямых тестов вставки; связанные 480 запусков начинаются с `$41B4` и не равны числу проходов через `$4218`. Для `$4257–$4278` проверено 48 случаев, нестандартные хуки и повреждённые ссылки остаются открытыми. [#3459](http://localhost:8080/work_packages/3459).

Дополнительно при поиске обращений найдено, что [basic-on-error.mjs](../../src/rom/basic-on-error.mjs) возвращает управление на `$4096`, а [basic-error-display-prepare.mjs](../../src/rom/basic-error-display-prepare.mjs) — на `$40EC`. Это реальные границы между JS-частями, но наличие строки `pc` само по себе не доказывает, что общий исполнитель умеет продолжать с этих адресов. Проверить диспетчер и сквозной переход отдельно: [#3469](http://localhost:8080/work_packages/3469), [#3445](http://localhost:8080/work_packages/3445).

При независимой проверке `$4300–$45FF` установлены дополнительные границы: классификация проверяет все 256 токенов только на `$43A7`, а входы `$43A2/$43A3` — выборочно; 64 случая поиска ключевых слов начинаются с `$4326`, а не являются 64 отдельными входами `$4366/$4398`. Проверки FOR с подготовленными программами сверяют байты отображённого ROM вне самого тела `$4524–$4600`; его совпадение с локальным эталоном нужно проверить отдельно. Внутренние метки `$447F/$4493/$4494/$44A5/$44CC/$44D0` требуют определения прямых и косвенных вызовов до решения о самостоятельной поддержке. [#3445](http://localhost:8080/work_packages/3445), [#3457](http://localhost:8080/work_packages/3457), [#3468](http://localhost:8080/work_packages/3468).

Проверка исходников тестов и отдельных входов сейчас проведена первым проходом по шести страницам `$4000–$45FF` из 64 страниц основного диапазона. Это показатель объёма независимого просмотра (6/64), а не шесть полностью принятых страниц: найденные вопросы остаются открытыми. Внутреннюю метку `$45F4` также следует проверить на прямые и косвенные вызовы; её отсутствие в списке отдельных входов JS и oracle само по себе ещё не доказывает ошибку. [#3445](http://localhost:8080/work_packages/3445), [#3468](http://localhost:8080/work_packages/3468).

Общий автоматический поиск обнаружил 84 тестовых файла, где буквальный PC находится вне единственного найденного диапазона сравнения ROM. Это поводы для уточнения, а не 84 ошибки: [список и ограничения метода](oracle-rom-check-leads.md).

Проверка нескольких ранее найденных расхождений для `$4600–$48FF`: 450 случаев диспетчера — токены `0` и `$20–$FF` при двух F, а не все байты; числовой токен сравнивает только отдельные регистры и шесть байтов RAM, не всю память. Связанные сценарии GOSUB/RETURN и LET не проверяют совпадение всех байтов выполняемых тел с локальным ROM внутри самих тестов; отдельная общая проверка одной конфигурации эталона описана в [#3435](3435-reference.md), применимость к каждой конфигурации следует подтвердить, не считать тесты автоматически ошибочными. Переход на `$485A` встречается в графе из `$4B7B/$4B9F`; [общий исполнитель](../../src/rom/basic-expression-flow.mjs) направляет `$485A` в `stepBasicReturn`, который поддерживает этот вход. Саму полную цепочку от `$4B7B/$4B9F` ещё необходимо подтвердить тестом. [#3445](http://localhost:8080/work_packages/3445), [#3460](http://localhost:8080/work_packages/3460), [#3467](http://localhost:8080/work_packages/3467).

Дополнительно к адресным процедурам в реестре названы два связующих исполнителя: [basic-program-runtime.mjs](../../src/rom/basic-program-runtime.mjs) — ограниченная цепочка для подготовленного состояния, ранее четыре случая RUN/GOSUB/RETURN с заглушками; [basic-print-execution.mjs](../../src/rom/basic-print-execution.mjs) — соединение частей PRINT, ранее 12 случаев с заглушками и три с передачей состояния BIOS WebMSX. Это связующий код, а не самостоятельные адреса ROM; полный запуск, экран и остальные формы PRINT остаются открытыми. [#3460](http://localhost:8080/work_packages/3460), [#3477](http://localhost:8080/work_packages/3477).

В двух документах сводки теперь упомянуты все 503 уникальных имени JS-файлов, встречающихся в адресном реестре. Это проверка ссылок между документами, не число процедур и не свидетельство их полной реализации или проверки.

Проверка директив `DEFB/DEFW/DEFM/DEFS` с явными адресами в листинге выявила пять меток вне каталога данных: `$485B/$48D1/$54F6/$6438/$6B5D`. Комментарии листинга описывают их как исполняемые опкоды или перекрывающиеся входы; автоматически добавлять их в данные нельзя. Таблицы без явных меток, альтернативные входы и косвенные потребители остаются предметом [#3444](http://localhost:8080/work_packages/3444).

Групповой поиск связей с oracle в адресном реестре: 508 строк с JS; у 79 есть явная ссылка на oracle, у 481 найден тест с совпадающим именем, у 485 — хотя бы один из этих признаков. В 503 строках хотя бы один файл напрямую импортируется тестом. Эти числа пересекаются и не обозначают число процедур или успешных проверок: импорт и совпадение имени не доказывают выполнение конкретного входа. Для остальных записей проверка может идти через общий исполнитель, поэтому отсутствие прямого импорта также не доказывает отсутствия теста. Связи без конкретного подтверждения должны оставаться «не установлены»: [#3441](http://localhost:8080/work_packages/3441).

Для ускорения сопоставления адресного и начального реестров создан [список 124 строк для уточнения](contract-match-leads.csv), воспроизводимый командой `python3 scripts/contract-match-leads.py`. В 115 строках алгоритм не нашёл пересечения адресов, в четырёх — совпадает начальный адрес при другом имени файла, в пяти — есть пересечение при другом начале. Для 122 из этих 124 строк найдены отчёты `accept-*.md` с упоминанием того же JS-файла; имена отчётов добавлены в CSV как ориентиры, а не как подтверждённые контракты каждого входа. Для двух строк (`$340A–$3424/$6677` и `$68E6–$68EA`) такого совпадения имени не найдено. Это эвристика только по двум таблицам: контракт может находиться в исследовательском документе, совпадение имён и адресов не доказывает полноту. Приоритет — сопоставить эти строки с уже существующими контрактами, явно отмечая неизвестное, без создания повторных задач [#3438](http://localhost:8080/work_packages/3438).

Для поиска по отдельным меткам исходного листинга подготовлен [машинный указатель C/J](candidate-label-crosswalk.md): 1488 меток: 361 в `$268C–$392D` и 1127 в `$4000–$7FFF`, с кандидатами кода, контрактов и явно указанных тестов. Совпадение диапазона не подтверждает самостоятельный вход или прохождение теста; неустановленные связи оставлены открытыми.

Независимая сверка указателя с локальным `basic2.asm` нашла все 1127 буквальных меток C/J в `$4000–$7FFF` без лишних и пропущенных. Четыре метки без кандидата JS (`$7182/$71A2/$71C7/$72A6`) относятся к таблицам устройств, а не автоматически к отсутствующему коду. У 415 меток нет совпадения с адресным полем начального реестра контрактов, у 944 нет явной ссылки на тест в совпавших строках. Это пропуски автоматических связей, а не количество отсутствующих контрактов или тестов; RST, числовые и косвенные переходы указатель C/J не охватывает.

Для удобства навигации указатель меток дополнен тестами, чьи имена совпадают с именами JS-файлов: в основном диапазоне такой кандидат найден ещё у 1065 меток (в том числе рядом с уже явными ссылками). До добавления найденных прямых импортов у 21 метки не находилось ни явной ссылки в совпавших строках, ни теста с совпадающим именем. Это не число непроверенных процедур: один и тот же тест может относиться к группе, а проверки могут быть под другими именами. Фактическое выполнение и результаты по отдельным входам остаются неустановленными, пока не найдены соответствующие свидетельства.

Для быстрого обзора фактов и оставшихся работ: [краткая сводка](current-work-summary.md).

Для 21 метки без явной ссылки или совпадения имени выполнен единый поиск прямых импортов: [результат](oracle-import-leads.md). Для 17 найдены тестовые файлы-кандидаты, четыре относятся к таблицам данных; сам импорт не подтверждает выполнение конкретной метки.

Кандидаты из отчёта о прямых импортах включены в [единый указатель](candidate-label-crosswalk.md). В основном диапазоне автоматический поиск не находил кандидата для пяти меток: четырёх таблиц данных и входа `$6825` общего исполнителя. Это не число непроверенных процедур: найденные ссылки остаются кандидатами, а тесты могут иметь другие имена или общие сценарии.

### Уточнение трёх переходов обработки ошибок

- `$404C`: в доступных листингах найдено одно упоминание `J404C` — внутренний условный переход из `$403C`; [JS-обработчик](../../src/rom/basic-program-end-error-entry.mjs) выполняет этот переход непосредственно к `$6401`. Отсутствие отдельного `case $404C` само по себе не означает недостающую ветвь. Числовые и косвенные ссылки ещё не исключены.
- `$4096`: исходный BASIC переходит сюда при отключении активного обработчика ошибки; [basic-on-error.mjs](../../src/rom/basic-on-error.mjs) возвращает этот адрес. [Общий исполнитель](../../src/rom/basic-expression-flow.mjs) не перечисляет `$4096` и возвращает состояние наружу; существующий [тест](../../tests/oracle/basic-on-error-check.mjs) останавливается на `$4096`. Дальнейшую маршрутизацию и сквозной сценарий требуется определить и проверить: [#3469](http://localhost:8080/work_packages/3469).
- `$40EC`: [basic-error-display-prepare.mjs](../../src/rom/basic-error-display-prepare.mjs) может вернуть этот адрес; общий исполнитель не перечисляет `$40EC`, а [тест](../../tests/oracle/basic-error-display-prepare-check.mjs) останавливается на нём. Нужно определить внешнее продолжение и проверить вывод такой ошибки: [#3469](http://localhost:8080/work_packages/3469).

Конкретное условие для `$4096`: при отключении `ON ERROR GOTO 0` внутри активного обработчика исходный листинг передаёт управление повторной обработке ошибки. В подготовленном состоянии (`PC=$48FB`, `DE=0`, перенос сброшен, `ONEFLG=1`) вызов [stepBasicOnError](../../src/rom/basic-on-error.mjs) вернул `$4096`, а последующий `runBasicProgram` выдал `BasicRuntimeBoundaryError`. Это проверка двух JS-этапов с искусственно заданным состоянием, а не запуск полной программы и не сравнение с WebMSX. Нужен связный сценарий из исходного BASIC и продолжение обработки в задаче [#3469](http://localhost:8080/work_packages/3469).

Конкретное условие для `$40EC`: если в подготовленном состоянии на входе `$4104` строка сообщения начинается с `?` (`$3F`), [подготовка вывода](../../src/rom/basic-error-display-prepare.mjs) выбирает ветвь неподходящего сообщения и возвращает `$40EC`. При прямом локальном запуске `runBasicProgram` с подготовленным стеком и таким байтом получен `BasicRuntimeBoundaryError` на `$40EC`. [Существующий oracle](../../tests/oracle/basic-error-display-prepare-check.mjs) включает этот байт, но останавливается на `$40EC`; сквозной показ ошибки и происхождение сообщения в полной программе пока не проверены. [#3469](http://localhost:8080/work_packages/3469).

Уточнение вызывающего кода: [runBasicProgram](../../src/rom/basic-program-runtime.mjs) не обрабатывает `$4096` и `$40EC` после возврата общего исполнителя. Если этот ограниченный runtime доходит до одного из них, он выдаёт `BasicRuntimeBoundaryError` с соответствующим PC. Это подтверждено прямым вызовом `runBasicProgram` с подготовленным PC: оба адреса вызывают `BasicRuntimeBoundaryError` с тем же PC. Достижимость в реальной программе этим не проверена; другие вызывающие компоненты требуют отдельной проверки. Сравнение с WebMSX не запускалось.

Нижний индекс `$268C–$392D` добавлен в тот же указатель: 361 метка C/J совпала с локальным `basic1.asm`, без лишних и пропущенных меток этого типа в диапазоне. Вместе с основным диапазоном это 1488 меток, а не количество процедур. BIOS вне этого диапазона, другие метки и косвенные вызовы указателем не исчерпаны.

В нижнем диапазоне автоматическое сопоставление не нашло диапазона зарегистрированного JS для 123 из 361 метки C/J. Это ориентиры листинга, а не 123 отсутствующие функции. В их числе входы `$2993/$29AC/$29FB/$2A14/$2A72`, отмеченные в [исследовании](3435-3446-observations.md) как COS/SIN/TAN/ATN/LOG: в `src/rom` буквальные адреса этих входов также поиском не найдены. Необходимо установить, есть ли семантическая реализация без этих адресов, её контракты и проверки; без этого нельзя считать ни реализацию отсутствующей, ни функции проверенными. Существующие задачи: [#3446](http://localhost:8080/work_packages/3446), [#3449](http://localhost:8080/work_packages/3449).

Для `SIN` отдельно подтверждён путь токенизированного `PRINT SIN(1)` в WebMSX до `$29AC`, а также прямые вызовы с `0`, `1`, `−1`: [проба и ограничения](sin-webmsx-trace.md). Ввод с клавиатуры, сквозной вывод и сравнение с JS остаются в [#3449](http://localhost:8080/work_packages/3449).

Для восьми входов из [таблицы функций PAL ROM](392e-3fff.md) выполнена одна групповая локальная проба ограниченного `runBasicProgram`: подготовленный PC последовательно задавался равным `$2AFF` SQR, `$29AC` SIN, `$2A72` LOG, `$2B4A` EXP, `$2993` COS, `$29FB` TAN, `$2A14` ATN и `$2BDF` RND. Во всех восьми случаях runtime выдал `BasicRuntimeBoundaryError` на заданном адресе. Это подтверждает отсутствие их продолжения **в данном ограниченном runtime**, но не доказывает результат полной BASIC-программы или невозможность реализации в других частях приложения. Отдельная [инициализация случайных чисел](../../src/rom/basic-random-initialize.mjs) не является подтверждением полного RND. Проверки самих функций и числовых результатов с WebMSX ещё необходимы: [#3449](http://localhost:8080/work_packages/3449), [#3452](http://localhost:8080/work_packages/3452).

Для `SIN` дополнительно выполнен [воспроизводимый локальный сценарий](tools/probe-sin-runtime.mjs): строки `10 PRINT SIN(1)` и `20 END` введены в ограниченный JS-runtime с подготовленной RAM и штатными пустыми хуками, затем выполнен `RUN`. Ввод обеих строк дошёл до `$4134`, исполнение остановилось с `BasicRuntimeBoundaryError` на входе SIN `$29AC`. В пробе используются подготовленные исходные состояния и заглушки части BIOS; это не холодная загрузка, не экранный вывод и не новое сравнение с WebMSX. Эталонный PAL ROM задаётся через `MSX_BASIC_ROM_PATH`. Остаток — подключить и проверить вычисление и ошибки: [#3449](http://localhost:8080/work_packages/3449).

### Уточнение команд без буквального адреса в JS

Из первоначальных 17 команд с адресом внутри диапазона JS, но без буквального адреса в найденном файле:

- Для 15 (`COPY`, `CVI`, `CVS`, `CMD`, `DSKF`, `FIELD`, `IPL`, `KILL`, `LSET`, `MKI$`, `MKS$`, `MKD$`, `NAME`, `RSET`, `SET`) [общий диспетчер расширений](../../src/rom/basic-extension-hooks.mjs) вычисляет вход по формуле с шагом пять; [общий исполнитель](../../src/rom/basic-expression-flow.mjs) передаёт туда соответствующие адреса. Ранее [oracle](../../tests/oracle/basic-extension-hooks-check.mjs) проверял выбор входов до хуков. Выполнение самих расширений и файловых операций остаётся отдельной задачей [#3504](http://localhost:8080/work_packages/3504), [#3506](http://localhost:8080/work_packages/3506).
- `TROFF` `$6439` реализован семантической функцией [traceOff](../../src/rom/trace-off.mjs), подключён в общем исполнителе и имеет [выборочную проверку WebMSX](../../tests/oracle/trace-off-check.mjs); полное поведение трассировки остаётся в [#3470](http://localhost:8080/work_packages/3470).
- Для `CDBL` `$303A` найдена отдельная [процедура выбора преобразования](../../src/rom/basic-numeric-conversion-bridge.mjs) и [поэтапный oracle](../../tests/oracle/basic-numeric-conversion-bridge-check.mjs). Её ранее не было в адресной строке; добавлено в [реестр](../rom-addresses.md). Продолжения и полное преобразование требуют проверки в [#3450](http://localhost:8080/work_packages/3450).

Это уточнение маршрутизации и существующих этапных проверок, не приёмка всех 17 команд. Тесты в этой сверке не перезапускались.

Оставшиеся четыре функции без зарегистрированного диапазона JS — `ABS` `$2E82`, `FIX` `$30BE`, `INT` `$30CF`, `SGN` `$2E97` — проверены тем же локальным способом: прямой запуск ограниченного `runBasicProgram` с подготовленным PC возвращает `BasicRuntimeBoundaryError` на заданном адресе. Вместе с восемью ранее проверенными SQR/SIN/LOG/EXP/COS/TAN/ATN/RND это 12 известных входов без продолжения в данном runtime. Проверка не доказывает результат полной BASIC-программы и не исключает другой исполнитель; реализация, границы и WebMSX остаются в [#3449](http://localhost:8080/work_packages/3449) и [#3452](http://localhost:8080/work_packages/3452).

Команды `BEEP` и `CLS` в PAL ROM направлены непосредственно в BIOS: `$00C0 → $1113` и `$00C3 → $0848` соответственно; байты векторов сверены с локальным ROM. В локальной пробе ограниченного `runBasicProgram` с подготовленным PC и переданным `onBios` оба входа завершились `BasicRuntimeBoundaryError`, а `onBios` не вызвался: эти адреса отсутствуют в списке передаваемых BIOS-вызовов. Это проверка конкретного ограниченного runtime, не доказательство поведения полной программы или другого адаптера; новые сравнения с WebMSX не выполнялись. Остаток — подключение и проверка звука/экрана: [#3486](http://localhost:8080/work_packages/3486), [#3473](http://localhost:8080/work_packages/3473).


## Записи реестра вне предыдущих диапазонов остатка

На момент сверки ниже 68 строк [начального реестра](../rom-inventory.md) не пересекались по адресу с предыдущими строками этого списка. Это не доказательство отсутствия реализации: исходные сведения и ограничения приведены в реестре. Здесь они добавлены для поштучного уточнения контрактов, вызовов и проверок; номера задач относятся к существующей инвентаризации, а не означают, что весь объём реализации описан одной карточкой. Совпадающие или перекрывающиеся диапазоны не считать отдельными процедурами.

Дополнительно пять строк реестра пересекались с прежним списком только частично. Их недостающие адреса учтены ниже; границы этих фрагментов получены разностью диапазонов и не обязательно являются точками входа.

| Диапазон / роль | Сведения реестра и остаток | Задача сверки |
|---|---|---|
| `$145F–$1469`, `$1B46–$1B5B`, `$1BBB–$1BBE` — части OUTDO / ISFLIO | [Перенос](../../src/core/bios-outdo-route.mjs), 72 сравнения с пустыми хуками; собственный CHPUT, файлы и принтер отдельно. | Граница BIOS и вывод: [#3439](http://localhost:8080/work_packages/3439), [#3473](http://localhost:8080/work_packages/3473). |
| `$1103–$110B` — часть WRTPSG | [Перенос](../../src/core/bios-psg-write.mjs), [проверка WebMSX](../../tests/oracle/bios-psg-write-check.mjs); звук отдельно. | BIOS и звук: [#3439](http://localhost:8080/work_packages/3439), [#3486](http://localhost:8080/work_packages/3486). |
| `$0021–$0022` — часть вектора DCOMPR | [Перенос](../../src/core/bios-dcompr.mjs), 48 случаев [WebMSX](../../tests/oracle/bios-dcompr-check.mjs); IRQ отдельно. Адреса могут быть операндами, а не входами. | Граница BIOS: [#3439](http://localhost:8080/work_packages/3439). |
| `$2EF2–$2EF6`, `$2F08–$2F0C`, `$2F13–$2F20` — части числовой константы выражения | [Перенос](../../src/rom/basic-numeric-factor.mjs), 240 случаев WebMSX; преобразование номера строки остаётся границей. | Контракты и разбор выражений: [#3446](http://localhost:8080/work_packages/3446), [#3463](http://localhost:8080/work_packages/3463). |
| `$3172–$3185` — часть сложения целых | [Диспетчер](../../src/rom/basic-expression-operation-dispatch.mjs), [сложение](../../src/rom/basic-integer-add.mjs); 192 и 128 случаев, 44 связанных сценария `PRINT 1+1` до `$3425`. Продолжение и крайние случаи отдельно. | Контракты и целые операции: [#3446](http://localhost:8080/work_packages/3446), [#3448](http://localhost:8080/work_packages/3448). |
| `$303A–$3041` — CDBL: выбор преобразования | [JS](../../src/rom/basic-numeric-conversion-bridge.mjs); [60 случаев входа](../../tests/oracle/basic-numeric-conversion-bridge-check.mjs) в составе 240 сравнений WebMSX. Конечное преобразование и ошибки за границами. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$08BC–$08C2` — Вход CHPUT | [Исследование](contracts-chput-batch.md), [72 проверки оригинального ROM в WebMSX](../../tests/oracle/bios-chput-entry-contract-check.mjs) до хука; тест JS-переноса не вызывает, обработчик `$08BC` поиском по адресу не найден. Последующий вывод, VRAM и IRQ не проверены. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0567–$0569, $071E–$0720` — Вход инициализации шрифта | [bios-screen-font-entry.mjs](../../src/core/bios-screen-font-entry.mjs): 72 сравнения с WebMSX; исполнение хука, копирование шрифта и IRQ отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0B26–$0B33, $0B9C–$0BA4` — FNKSB | [bios-function-key-entry.mjs](../../src/core/bios-function-key-entry.mjs): 216 сравнений с WebMSX; сам хук, формирование и вывод строки внешние. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$04BD–$04D2` — INITIO, музыка | [bios-initio-music-clear.mjs](../../src/core/bios-initio-music-clear.mjs), [WebMSX](../../tests/oracle/bios-initio-music-clear-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$04D3–$04E1` — INITIO, очередь | [bios-initio-queue-start.mjs](../../src/core/bios-initio-queue-start.mjs), [WebMSX](../../tests/oracle/bios-initio-queue-start-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$04E2–$0507` — INITIO, цикл очередей | [bios-initio-queue-finish.mjs](../../src/core/bios-initio-queue-finish.mjs), [полный INITIO](../../tests/oracle/bios-initio-complete-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0577–$0587` — Гашение экрана | [bios-screen-blank.mjs](../../src/core/bios-screen-blank.mjs), [WebMSX](../../tests/oracle/bios-screen-blank-check.mjs); IRQ отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0589–$0593` — Теневой регистр VDP | [bios-screen-shadow.mjs](../../src/core/bios-screen-shadow.mjs), [WebMSX](../../tests/oracle/bios-screen-shadow-check.mjs); IRQ отключён в проверке. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0588–$0589` — EI в WRTVDP | [bios-vdp-ei.mjs](../../src/core/bios-vdp-ei.mjs), [WebMSX](../../tests/oracle/basic-boot-vdp-ei-check.mjs); планирование внешнее. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$07CD–$07F6` — RDVRM / WRTVRM | [bios-vram.mjs](../../src/core/bios-vram.mjs), [WebMSX](../../tests/oracle/bios-vram-check.mjs); время и IRQ отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$084F–$085C` — CHGMOD | [bios-screen-dispatch.mjs](../../src/core/bios-screen-dispatch.mjs), [WebMSX](../../tests/oracle/bios-screen-dispatch-check.mjs); реальная смена режима отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$08DA–$08DE` — Восстановление регистров | [bios-restore-registers.mjs](../../src/core/bios-restore-registers.mjs), [WebMSX](../../tests/oracle/bios-restore-registers-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$110C–$1112` — RDPSG | [bios-psg-read.mjs](../../src/core/bios-psg-read.mjs), [WebMSX](../../tests/oracle/bios-psg-read-check.mjs); ответ порта предоставляется извне. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$139D–$13A8` — INIFNK | [bios-inifnk.mjs](../../src/core/bios-inifnk.mjs), [WebMSX](../../tests/oracle/bios-inifnk-check.mjs); прерывания во время копирования отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$057F–$0587` — WRTVDP, начало | [bios-vdp-register-write.mjs](../../src/core/bios-vdp-register-write.mjs): 66 отдельных и 132 связанных сравнения; теневая копия и IRQ за границей проверки. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$07DF–$07E9` — Адрес записи VRAM | [bios-vram-set-write.mjs](../../src/core/bios-vram-set-write.mjs): 36 сравнений CPU, RAM, VRAM и состояния VDP. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$07F7–$0801, $0824–$083A` — Цвета экрана | [bios-screen-color-start.mjs](../../src/core/bios-screen-color-start.mjs): 48 и 96 сравнений; запись регистра проверена отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0802–$0823` — Таблица цветов SCREEN 1 | [bios-screen-color-fill.mjs](../../src/core/bios-screen-color-fill.mjs): 36 сравнений с WebMSX; IRQ внутри цикла и отрисовка не проверены. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0C4D–$0C55` — Статус IRQ | [bios-keyint-status.mjs](../../src/core/bios-keyint-status.mjs): 18 случаев; чтение статуса предоставляется извне. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0C56–$0C72` — События IRQ | [bios-keyint-timer.mjs](../../src/core/bios-keyint-timer.mjs): 60 случаев; повторный IRQ отключён, события и тайминг внешние. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0C73–$0C8F` — Диспетчер PLAY | [bios-play-dispatch.mjs](../../src/core/bios-play-dispatch.mjs): 384 прямых и 32 связанных сравнения; звук и тайминг не проверены. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0C90–$0C98` — Счётчик опроса клавиатуры | [bios-keyint-scan-counter.mjs](../../src/core/bios-keyint-scan-counter.mjs): 35 сравнений WebMSX; в проверенном PAL ROM перезагрузка равна 1, в доступном аннотированном листинге указано 3. Опрос и время отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0C99–$0CB9` — Входы IRQ | [bios-keyint-triggers.mjs](../../src/core/bios-keyint-triggers.mjs): 256 сравнений WebMSX с симулированными ответами устройств; реальный ввод и события отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0CBA–$0CE7` — События STRIG | [bios-keyint-trigger-events.mjs](../../src/core/bios-keyint-trigger-events.mjs): 224 сравнения с WebMSX; обработчики событий и сканирование внешние. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0564–$0566, $077E–$0791` — Очистка таблицы имён | [bios-screen-name-clear.mjs](../../src/core/bios-screen-name-clear.mjs): 16 сравнений и связная загрузка; повторные IRQ и отрисовка не проверены. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0792–$07A0, $0A69–$0A6C, $0A7F–$0A84` — Курсор и строки | [bios-screen-cursor-home.mjs](../../src/core/bios-screen-cursor-home.mjs): 36 сравнений и связная загрузка; первый IRQ нативный, отображение клавиш отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$0D02–$0D11` — Возврат IRQ | [bios-keyint-return.mjs](../../src/core/bios-keyint-return.mjs): 27 связанных сравнений с внешним статусом VDP. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$1166–$11AF` — Пакет PLAY | [bios-play-packet-body.mjs](../../src/core/bios-play-packet-body.mjs): 432 сравнения; аудиовывод и время не проверены. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$114A–$1165` — Начало пакета PLAY | [bios-play-packet-start.mjs](../../src/core/bios-play-packet-start.mjs), [WebMSX](../../tests/oracle/bios-play-packet-start-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$11B0–$11C3` — Окончание голоса | [bios-play-voice-end.mjs](../../src/core/bios-play-voice-end.mjs), [WebMSX](../../tests/oracle/bios-play-voice-end-check.mjs); внешние вызовы отдельно. | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$11C4–$11E1` — STRTMS | [bios-start-music.mjs](../../src/core/bios-start-music.mjs), [WebMSX](../../tests/oracle/bios-start-music-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$11E2–$11ED, $14AD–$14D9` — GETQ | [bios-play-queue-read.mjs](../../src/core/bios-play-queue-read.mjs), [WebMSX](../../tests/oracle/bios-play-queue-read-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$1470–$1489` — GETVCP / GETVC2 | [bios-play-voice-pointer.mjs](../../src/core/bios-play-voice-pointer.mjs), [WebMSX](../../tests/oracle/bios-play-voice-pointer-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$1492–$14AC, $14EB–$150F` — LFTQ / PUTQ | [bios-play-queue.mjs](../../src/core/bios-play-queue.mjs), [WebMSX](../../tests/oracle/bios-play-queue-check.mjs). | Сверить контракт, вызовы и ограничения: [#3439](http://localhost:8080/work_packages/3439) |
| `$3386–$33A8` — Начало обработки цифры FIN | JS: `src/rom/basic-number-digit-start.mjs`; 216 случаев WebMSX. Накопление целых цифр перенесено; преобразование типов ещё открыто. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$33A9–$33CD` — Накопление цифры целого FIN | JS: `src/rom/basic-number-digit-integer.mjs`; 144 случая WebMSX. Переход к вещественной мантиссе [`$33CE–$33D0`](../../src/rom/basic-number-overflow-convert.mjs) и обработка цифр [`$33D1–$3409`](../../src/rom/basic-number-real-digit.mjs) перенесены отдельно и выборочно проверены по [адресному реестру](rom-addresses.md); полнота FIN и ошибок не подтверждена. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$284A–$2889` — Цикл десятичного умножения | JS: `src/rom/basic-decimal-multiply-loop-body.mjs`; 288 прямых и 2 сквозных сравнения WebMSX; все варианты ещё не проверены. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$282E–$2849, $288A–$289E` — Подготовка цикла и удвоение BCD-мантиссы | JS: `src/rom/basic-decimal-multiply-loop-setup.mjs`, `src/rom/basic-decimal-double-mantissa.mjs`; 392 и 98 сравнений WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$280C–$282D` — Подготовка мантиссы умножения | JS: `src/rom/basic-decimal-multiply-mantissa.mjs`; 98 сравнений с WebMSX, основной цикл перенесён отдельно. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$28F4–$2992` — Цикл десятичного деления | JS: `src/rom/basic-decimal-divide-loop-start.mjs`, `basic-decimal-divide-trial.mjs`, `basic-decimal-divide-digit-setup.mjs`, `basic-decimal-divide-digit-finish.mjs`; 838 прямых и 18 сквозных сравнений WebMSX; деление на ноль проверено до обработчика ошибки. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$289F–$28F3` — Начало десятичного деления | JS: `src/rom/basic-decimal-divide-start.mjs`, `src/rom/basic-decimal-divide-mantissa.mjs`; по 98 сравнений WebMSX; цикл проверен отдельно на ограниченном наборе. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2EBE–$2EC0` — Вход MOVFM | JS: `src/rom/basic-numeric-conversion-bridge.mjs`; 60 прямых и 6 сквозных сравнений PLAY с WebMSX до BIOS STRTMS. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2E79–$2E7C` — Завершение сравнения знака | JS: `src/rom/basic-number-sign.mjs`; 256 прямых и 12 сквозных сравнений IF с WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2E7D–$2E81` — Нулевое десятичное значение | JS: `src/rom/basic-decimal-zero.mjs`; 54 прямых и 18 связанных сравнений с WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2697–$2699` — Сложение числа из памяти | JS: `src/rom/basic-decimal-add-arg.mjs`; 24 прямых и 2 сквозных сравнения FOR с WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$32B7–$32D7, $32DD–$32F8` — Выбор продолжения числа | JS: `src/rom/basic-number-suffix-dispatch.mjs`; 512 случаев WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$32D8–$32DC, $32F9–$331D` — Показатель степени FIN | JS: `src/rom/basic-number-exponent.mjs`; 130 точечных и 40 сквозных сравнений WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2FA2–$2FB1, $3322–$3333, $3346–$334E` — Завершение вещественного FIN | JS: `src/rom/basic-number-real-finish.mjs`; 84 прямых, 56 полных и 8 ошибочных случаев WebMSX; отдельные длинные мантиссы проверены, не все края чисел завершены. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$334F–$3361, $3377–$3385` — Дробная точка FIN и преобразование | JS: `src/rom/basic-number-fraction.mjs`; 204 случая WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3362–$336F` — Целый суффикс FIN | JS: `src/rom/basic-number-fraction.mjs`; 24 прямых и 52 сквозных сравнения WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3370–$3376, $339D–$33A8` — Длинная мантисса и вещественный суффикс FIN | JS: `src/rom/basic-number-fraction.mjs`, `src/rom/basic-number-digit-start.mjs`; 114 прямых и 48 сквозных сравнений WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$33CE–$33D0` — Преобразование целой мантиссы FIN | JS: `src/rom/basic-number-overflow-convert.mjs`; 64 прямых и 28 полных сравнений с WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$33D1–$3409` — Цифра вещественной мантиссы FIN | JS: `src/rom/basic-number-real-digit.mjs`; 30 случаев WebMSX и 16 сквозных до границ FIN. Завершение отдельных вариантов и длинных мантисс проверено; не все числовые края исследованы. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$331E–$3321, $3334–$3346` — Завершение целого FIN | JS: `src/rom/basic-number-finish-integer.mjs`; 42 случая WebMSX. Положительные целые возвращаются к $445D. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2C24–$2C2B, $2C6A–$2C6E, $2EF7–$2EFD` — Начальное состояние RND | JS: `src/rom/basic-random-initialize.mjs`; проверка в составе 72 случаев WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3186–$3192` — Повышение точности при переполнении | [basic-integer-overflow.mjs](../../src/rom/basic-integer-overflow.mjs): проверен в 128 связанных случаях ISUB, включая переполнение. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3167–$3171` — ISUB | [basic-integer-subtract.mjs](../../src/rom/basic-integer-subtract.mjs): 128 сравнений этапа и 128 связанных случаев до возврата, включая преобразование переполнения в single. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2F8A–$2F91` — Выбор преобразования в целое | JS: `src/rom/basic-to-integer-start.mjs`; 126 случаев WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2FB2–$2FBC` — Выбор преобразования в одинарную точность | JS: `src/rom/basic-to-single-start.mjs`; 126 случаев WebMSX и 6 связанных присваиваний. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2F92–$2F98, $305D–$30BB` — Начало преобразования вещественного в целое | JS: `src/rom/basic-real-to-integer-start.mjs`, `src/rom/basic-real-to-integer-digits.mjs`; 224 случая и 6 связанных присваиваний WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3221–$3239` — Отрицание целого | JS: `src/rom/basic-integer-negate.mjs`; 84 случая и 2 сквозных PRINT WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2FC8–$302F, $3221–$322A` — Целое в single | JS: `src/rom/basic-integer-to-single.mjs`; 136 случаев WebMSX, диапазон входов не исчерпан. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2E71–$2E7C, $2EA1–$2EB0, $2E86–$2E96` — Знак и отрицание | JS: `src/rom/basic-number-sign.mjs`, `src/rom/basic-number-negate.mjs`; 144 + 80 случаев и 36 случаев входа $2EAB с WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$34D6–$34EE` — Форматирование порядка числа | JS: `src/rom/basic-number-format-exponent.mjs`; 64 сравнения и 2 сквозных PRINT с WebMSX, BIOS вывода заглушен; `formatBasicDecimalExponent(exponent)` — смысловой интерфейс, регистровый адаптер сохранён. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$3425–$345C, $375F–$377A, $303A–$3057` — Подготовка форматирования числа | JS: `src/rom/basic-number-format-start.mjs`, `src/rom/basic-number-format-tail.mjs`, `src/rom/basic-number-format-flow.mjs`; отдельные проверки и 68 связанных случаев WebMSX. Печать ещё не перенесена. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$34EF–$34F6` — Завершение форматирования нуля | JS: `src/rom/basic-number-format-zero.mjs`; 68 связанных случаев и 2 случая PRINT с BIOS WebMSX. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |
| `$2EE1` — Чтение строкового дескриптора | JS: `src/rom/read-string-descriptor.mjs`; 16 случаев WebMSX в цепочке $667B. Другие адреса и перекрытия остаются открыты. | Сверить контракт, вызовы и ограничения: [#3446](http://localhost:8080/work_packages/3446) |

## Кандидаты входов ниже `$4000` без адресной связи с реестром и JS

Сопоставление [указателя C/J](candidate-label-crosswalk.md) с реестром выявило 509 меток `C` в его области. После уточнения входов 451 попадают в диапазоны начального реестра, 4 совпадают с таблицами данных, а 54 не попадают в реестр. Среди последних 50 также не попадают в зарегистрированные диапазоны JS; все 50 находятся ниже `$4000`. Это метки листинга: один участок может иметь несколько входов, а семантический перенос без указания адреса может существовать. Проверка не доказывает ни отсутствие кода, ни его готовность.

[Подробная таблица 50 меток](unmatched-basic-entries.csv) содержит ссылку на исходник, переходы только первого блока, ссылки по имени в обоих листингах, известную проверку и существующие задачи. У 49 меток найдены ссылки по имени, у одной нет; это включает записи таблиц и не доказывает достижимость при выполнении. Числовые адреса и косвенные вызовы этот поиск не охватывает. Это не полный граф: переходы после следующей метки, косвенные вызовы и семантические реализации ещё требуют выяснения. Генерируется командой `python3 scripts/unmatched-basic-entries.py > docs/research/unmatched-basic-entries.csv` из локального листинга и указателя.

Проверка OpenProject: задачи [#3446](http://localhost:8080/work_packages/3446) и [#3450](http://localhost:8080/work_packages/3450) в работе; [#3448](http://localhost:8080/work_packages/3448), [#3449](http://localhost:8080/work_packages/3449), [#3452](http://localhost:8080/work_packages/3452), [#3453](http://localhost:8080/work_packages/3453) открыты. В карточках уже есть зависимости: #3450 предшествует #3449, #3452 и #3453; #3448 предшествует #3449 и #3453. Это зафиксированные связи плана, а не подтверждение готовности зависимостей. `$31E6/$323A` отнесены к целому делению и остатку (#3448); `$37C8/$37D7/$383F` — к возведению в степень (#3449), по листингу.

Поиск литералов `0x...` в JavaScript нашёл упоминания пяти из 50 адресов. `$2ED6/$2EE8` — цели вызовов в NEXT, `$31E6/$323A` — цели переходов при делении и MOD; это подтверждает связь вызова, но не реализацию цели. `$2C2C` в найденном месте — значение DE при файловом вводе, и считать его вызовом без отдельной проверки нельзя. Остальные 45 не имеют найденного литерала в `src/*.mjs`; другие записи адресов и семантические аналоги не исключены.

[Прямая проба ограниченного runtime](tools/probe-unmatched-runtime.mjs) с подготовленными регистрами и стеком остановилась на исходном адресе для всех 50 меток. Это конкретное ограничение `runBasicProgram`, не проверка полного BASIC и не доказательство отсутствия смыслового аналога вне него. Сравнение самих процедур с WebMSX требуется отдельно.

Для этих 50 меток отдельные новые карточки не создаются; уточнение назначения, входов, общего кода, связей и проверок относится к [#3446](http://localhost:8080/work_packages/3446), а реализация и приёмка — к существующим задачам:

- **Математические функции и случайные числа (10 меток):** `$2993`, `$29AC`, `$29FB`, `$2A14`, `$2A3C`, `$2A6C`, `$2A72`, `$2AFF`, `$2B4A`, `$2BDF`. Тригонометрия, LOG, SQR, EXP и связанные входы: [#3449](http://localhost:8080/work_packages/3449); RND: [#3452](http://localhost:8080/work_packages/3452). Для SIN есть [выборочная трасса WebMSX](sin-webmsx-trace.md); остальные ветви и результаты JavaScript отдельно.
- **Общие десятичные операции и стек (18 меток):** `$2C2C`, `$2C32`, `$2C38`, `$2C3B`, `$2C47`, `$2C4D`, `$2C50`, `$2C59`, `$2C67`, `$2C6F`, `$2C80`, `$2C88`, `$2C9A`, `$2CA3`, `$2CC7`, `$2CCC`, `$2CDC`, `$2CE1`. По листингу сюда входят копирование и сохранение чисел, арифметические обёртки и вычисление ряда; условия, точность и общие входы уточнить: [#3450](http://localhost:8080/work_packages/3450), [#3449](http://localhost:8080/work_packages/3449).
- **Знак, преобразования и целое деление (9 меток):** `$2E82`, `$2E97`, `$2ED6`, `$2EE8`, `$2EEB`, `$30BE`, `$30CF`, `$31E6`, `$323A`. Среди них ABS, SGN, FIX, INT, перенос чисел, деление и остаток; полные контракты и граничные значения: [#3448](http://localhost:8080/work_packages/3448), [#3449](http://localhost:8080/work_packages/3449), [#3450](http://localhost:8080/work_packages/3450).
- **Числовой вывод и возведение в степень (13 меток):** `$3666`, `$366E`, `$3674`, `$367A`, `$3686`, `$377B`, `$37A2`, `$37B4`, `$37C8`, `$37D7`, `$383F`, `$390D`, `$391A`. Для нескольких меток листинг не даёт названия; принадлежность и границы не подтверждены. Существующие задачи форматирования и вычислений: [#3453](http://localhost:8080/work_packages/3453), [#3449](http://localhost:8080/work_packages/3449).

В остальных 4 из 54 меток адрес попадает в зарегистрированный JS-диапазон. Для `$2F3B` и `$36A3` листинг содержит прямой CALL: соответственно из `$2F21` и из участка `J35CB`. В JS их логика включена в общий обработчик, но прямой вход не принимается; отдельное сравнение с WebMSX не найдено. Нужно определить, требуется ли отдельный интерфейс с учётом всех вызывающих путей, и проверить контракты: [#3450](http://localhost:8080/work_packages/3450), [#3453](http://localhost:8080/work_packages/3453). `$53AE/$53B5` — метки внутри LIST: прямых ссылок по имени в локальных листингах не найдено, числовые и косвенные ссылки ещё не исключены; [#3456](http://localhost:8080/work_packages/3456).

## Уточнённые простые входы

| Диапазон / роль | Перенос и проверка | Остаток |
|---|---|---|
| `$2EC1–$2ECB` — MOVFR | [JS](../../src/rom/dac-single-registers.mjs), 512 случаев [WebMSX](../../tests/oracle/dac-single-registers-check.mjs) записи регистров в DAC. | Не исчерпаны все сочетания значений; [#3450](http://localhost:8080/work_packages/3450). |
| `$2ECC–$2ED5` — MOVRF | [JS](../../src/rom/dac-single-registers.mjs), 512 случаев [WebMSX](../../tests/oracle/dac-single-registers-check.mjs) чтения DAC в регистры. | Не исчерпаны все сочетания значений; [#3450](http://localhost:8080/work_packages/3450). |
| `$2EE6–$2EE7` — увеличение HL | [JS](../../src/rom/register-steps.mjs), 2048 выборочных случаев [WebMSX](../../tests/oracle/register-steps-check.mjs). | Все 16-битные значения на WebMSX не исчерпаны; [#3446](http://localhost:8080/work_packages/3446). |
| `$3293–$3294` — уменьшение A | [JS](../../src/rom/register-steps.mjs), 1024 случая [WebMSX](../../tests/oracle/register-steps-check.mjs): все значения A и четыре исходных состояния флагов. | Другие исходные сочетания флагов отдельно; [#3446](http://localhost:8080/work_packages/3446). |
| `$3295–$3296` — уменьшение HL | [JS](../../src/rom/register-steps.mjs), 2048 выборочных случаев [WebMSX](../../tests/oracle/register-steps-check.mjs). | Все 16-битные значения на WebMSX не исчерпаны; [#3446](http://localhost:8080/work_packages/3446). |
| `$2EEF`, `$2EFE`, `$2F05`, `$2F0D`, `$2F10` — копирование чисел | [JS](../../src/rom/basic-copy-numeric-value.mjs); эти пять входов входят в [80 общих сравнений](../../tests/oracle/basic-copy-numeric-value-check.mjs) с WebMSX. | Для трёх последних входов сравнение останавливается перед копированием; полные цепочки и перекрытия памяти: [#3450](http://localhost:8080/work_packages/3450). |
| `$368E`, `$36A0`, `$36B3` — форматирование цифр | [Разделители](../../src/rom/basic-number-format-separator.mjs): 180 случаев; [цифры](../../src/rom/basic-number-format-digits.mjs): 216 случаев WebMSX. | Крайние значения и память; `$36A3` явно вызывается из `J35CB`, прямой JS-вход не принимается: [#3453](http://localhost:8080/work_packages/3453). |
| `$3752` — выбор длины числа | [JS](../../src/rom/basic-double-to-single.mjs), 200 случаев четырёх входов WebMSX. | Полное округление и крайние случаи: [#3450](http://localhost:8080/work_packages/3450). |
| `$371A`, `$371E`, `$3722` — числовые системы | [JS](../../src/rom/basic-radix-format.mjs), часть из 240 случаев [WebMSX](../../tests/oracle/basic-radix-format-check.mjs); начальные входы проверялись до подготовки аргумента. | Полные цепочки и ошибки: [#3453](http://localhost:8080/work_packages/3453). |
| `$324E`, `$325C`, `$3280` — подготовка single | [JS](../../src/rom/basic-single-binary-setup.mjs), часть из 100 случаев [WebMSX](../../tests/oracle/basic-single-binary-setup-check.mjs); сложение и умножение остаются границами теста. | Числовые границы и полные цепочки: [#3450](http://localhost:8080/work_packages/3450). |
| `$26FA`, `$2797`, `$279A` — нормализация и сдвиг | [JS](../../src/rom/basic-decimal-normalize.mjs); 250 сравнений [входа `$26FA`](../../tests/oracle/basic-decimal-normalize-check.mjs) с WebMSX. | `$2797/$279A` этим тестом не запускаются напрямую; их контракты и крайние значения: [#3450](http://localhost:8080/work_packages/3450). |
| `$273C`, `$2741` — округление | [JS](../../src/rom/basic-decimal-round.mjs); 280 сравнений [входа `$273C`](../../tests/oracle/basic-decimal-round-check.mjs) с WebMSX. | `$2741` этим тестом не запускается напрямую; обработка ошибки отдельно: [#3450](http://localhost:8080/work_packages/3450). |
| `$27A3`, `$27DB` — сдвиг десятичных цифр | [JS](../../src/rom/basic-decimal-shift-right.mjs), 384 сравнения трёх входов с [WebMSX](../../tests/oracle/basic-decimal-shift-right-check.mjs), сдвиги 0–15 цифр. | Другие значения и граничные состояния памяти: [#3450](http://localhost:8080/work_packages/3450). |
| `$2759`, `$2761` — сложение десятичных мантисс | [JS](../../src/rom/basic-decimal-mantissa-add.mjs), 128 сравнений [входа `$2759`](../../tests/oracle/basic-decimal-mantissa-add-check.mjs) с WebMSX. | `$2761` напрямую не проверен этим тестом; крайние состояния отдельно: [#3450](http://localhost:8080/work_packages/3450). |
| `$2F21`, `$2F5C`, `$2F83` — сравнение чисел | [Single](../../src/rom/basic-single-compare.mjs), [double](../../src/rom/basic-double-compare.mjs); по 384 сравнения каждого входа с WebMSX. | Другие значения и память: [#3450](http://localhost:8080/work_packages/3450). Листинг вызывает `$2F3B` из `$2F21`; JS встраивает его логику, но самостоятельный вход и прямая проверка отсутствуют. |
| `$2F99`, `$2F9C` — запись целого в DAC | [JS](../../src/rom/basic-store-integer-dac.mjs), 36 сравнений трёх входов с [WebMSX](../../tests/oracle/basic-store-integer-dac-check.mjs). | HL фиксирован; другие значения и перекрытия памяти: [#3448](http://localhost:8080/work_packages/3448), [#3450](http://localhost:8080/work_packages/3450). |
| `$340A`, `$3412` — подготовка вывода номера строки | [JS](../../src/rom/basic-line-number-output.mjs), 60 сравнений пяти входов с [WebMSX](../../tests/oracle/basic-line-number-output-check.mjs). | Тест останавливается перед выводом или форматированием; экран и полный контекст: [#3456](http://localhost:8080/work_packages/3456). |
| `$53AE`, `$53B5` — внутренние метки вывода числа в LIST | [JS для общего входа `$537E`](../../src/rom/basic-list-number-output.mjs), [180 групповых сравнений](../../tests/oracle/basic-list-number-output-check.mjs) с WebMSX начинаются с `$537E`. | Прямой вызов JS с `$53AE` или `$53B5` возвращает `RangeError`; тест не запускает их отдельно. В локальных `basic1.asm` и `basic2.asm` найдены только определения этих меток, но поиск не исключает числовых и косвенных переходов. Установить необходимость самостоятельных входов и проверить найденные пути: [#3456](http://localhost:8080/work_packages/3456), [#3443](http://localhost:8080/work_packages/3443). |
| `$345D` — форматирование числа | [JS](../../src/rom/basic-number-format-trim.mjs), [этапный oracle](../../tests/oracle/basic-number-format-trim-check.mjs) включает этот вход. | Полный вывод, граничные значения и состояние памяти: [#3453](http://localhost:8080/work_packages/3453). |
| `$269A` — Начало сложения | [JS](../../src/rom/basic-decimal-add-start.mjs), [этапный oracle](../../tests/oracle/basic-decimal-add-start-check.mjs). | Полная арифметика, мантиссы и ошибки: [#3450](http://localhost:8080/work_packages/3450). |
| `$276B` — Вычитание мантисс | [JS](../../src/rom/basic-decimal-mantissa-subtract.mjs), [этапный oracle](../../tests/oracle/basic-decimal-mantissa-subtract-check.mjs). | Крайние значения и общий путь: [#3450](http://localhost:8080/work_packages/3450). |
| `$2E9A` — Результат сравнения | [JS](../../src/rom/basic-comparison-integer.mjs), [этапный oracle](../../tests/oracle/basic-comparison-integer-check.mjs). | Полное сравнение и контекст вызова: [#3450](http://localhost:8080/work_packages/3450). |
| `$2EDF` — Чтение четырёх байтов | [JS](../../src/rom/basic-read-four-bytes.mjs), [этапный oracle](../../tests/oracle/basic-read-four-bytes-check.mjs). | Перекрытия памяти: [#3450](http://localhost:8080/work_packages/3450). |
| `$2F4D` — Сравнение целых | [JS](../../src/rom/basic-integer-compare.mjs), [этапный oracle](../../tests/oracle/basic-integer-compare-check.mjs). | Остальные значения и контексты: [#3448](http://localhost:8080/work_packages/3448). |
| `$3058` — Проверка строкового типа | [JS](../../src/rom/basic-string-type-check.mjs), [этапный oracle](../../tests/oracle/basic-string-type-check-check.mjs). | Ошибки и вызывающие контексты: [#3451](http://localhost:8080/work_packages/3451). |
| `$36DB` — Вывод цифр | [JS](../../src/rom/basic-integer-format-digits.mjs), [этапный oracle](../../tests/oracle/basic-integer-format-digits-check.mjs). | Краевые значения и полный вывод: [#3453](http://localhost:8080/work_packages/3453). |
| `$2C5C` — копирование в DAC | [JS](../../src/rom/basic-eight-byte-to-dac.mjs), подключён в форматировании; достижение входа групповым тестом количественно не установлено. | Прямой вход, перекрытия и полный путь: [#3450](http://localhost:8080/work_packages/3450). |
| `$3257` — вычитание single | [JS](../../src/rom/basic-expression-flow.mjs), обработчик перехода к `$2E8D`; прямой запуск в WebMSX не установлен. | Проверить вход, продолжение и вычисление: [#3450](http://localhost:8080/work_packages/3450). |
