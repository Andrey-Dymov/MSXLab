# Перенесённые адреса ROM MSX BASIC 1.0

Эталон — MSX1 PAL BIOS, SHA-1 `e998f0c441f4f1800ef44e42cd1659150206cf79`. Указаны входы и диапазоны инструкций их тел включительно. Условные выходы и переходы отмечены общим диапазоном, несмежные участки перечислены отдельно. Перекрытия сохраняются, поскольку разные входы могут использовать общий код. Подробные контракты и неперенесённые области — в [реестре](rom-inventory.md). Сверка проводится с WebMSX; полное совпадение всего ROM и аппаратных вариантов Z80 не утверждается.

Оценка уникальных адресов перенесённых диапазонов `$4000–$7FFF` вычисляется командой `node scripts/rom-progress.mjs`. Она учитывает пересечения один раз и исключает исследовательские карты; диапазоны могут включать параметры инструкций. Это не процент готовности интерпретатора.

Для предварительной разметки листинга предназначен [rom-source-map.mjs](../scripts/rom-source-map.mjs). Он проверяет мнемоники, длины между метками и разрешимые операнды и буквальные данные. Неразрешённые выражения и несовпадения остаются неизвестными, а директивы могут включать код и параметры. Классификация не является доказательством переноса и не используется как процент готовности.

Связанный вывод сообщений `$6678–$668D` дополнительно проверен в [составном тесте](../tests/oracle/basic-message-output-full-check.mjs): 24 случая до возврата, с имитацией OUTDO как RET. Реальное отображение этим тестом не проверено. Возврат каретки отдельно проверен в 48 случаях с имитацией OUTDO и ISFLIO. Дополнительный [тест настоящих BIOS-вызовов](../tests/oracle/basic-message-real-bios-check.mjs) сверяет три пути, включая CR: состояние после каждой BIOS-процедуры WebMSX передаётся JS-цепочке. Содержимое VRAM и собственная модель экрана не сравниваются.

[Связанная обработка введённой строки](../tests/oracle/basic-input-line-full-flow-check.mjs) проверена в 64 случаях WebMSX: добавление, замена и удаление строки программы до главного цикла, а также прямой ввод до границы исполнения. Для закрытых каналов, штатных хуков и отсутствия конверсии указателей.

[Связанный поиск и индексирование массива](../tests/oracle/basic-array-search-index-flow-check.mjs) сверены в 28 случаях WebMSX: корректные индексы, ошибки границ, повторный DIM и ERASE. Сравнение адресов выполняет BIOS WebMSX; умножение выполняют оригинал WebMSX и перенесённая процедура; регистры и вся RAM совпадают.

[Связанное создание массива DIM](../tests/oracle/basic-array-create-flow-check.mjs) сверено в 36 случаях WebMSX: размеры, типы и переполнение. Проверены регистры и вся RAM; в WebMSX выполняются реальные проверки памяти, умножение и BIOS DCOMPR.

[Связанная обработка событий](../tests/oracle/basic-trap-dispatch-flow-check.mjs) сверена в 28 случаях WebMSX: отсутствие события, прямой режим, поиск без обработчика и передача управления обработчику. Проверены регистры, IFF1 и вся RAM; IFF2 отдельно не сравнивался.

При сравнении с WebMSX точка остановки должна проверяться после завершения инструкции CPU (`T <= 0`): один только PC может указывать на следующий байт до завершения условного перехода. Девять проверок цепочек ошибок, ввода-вывода и числовой константы повторены с этим условием (2004 случая); остальные ранее созданные проверки ещё требуют аудита этого условия.

[Связанный исполнитель PRINT](../src/rom/basic-print-execution.mjs) соединяет перенесённые процедуры и передаёт управление вызывающему коду на границе BIOS или неперенесённой процедуры. 12 случаев WebMSX сверены с заглушками BIOS; ещё три случая, включая `PRINT 1+1`, сверены до возврата оператора с настоящими OUTDO и ISFLIO WebMSX: состояние после каждого BIOS-вызова передаётся исполнителю JS. Содержимое VRAM и собственный экран пока не проверены; остальные формы PRINT остаются открыты.

| Диапазон ROM | JavaScript | Состояние проверки |
|---|---|---|
| `34A1–34D5, 34EF–34F6, 368E–36DA, 370A–370F, 3752–375E` | [basic-number-format-digits.mjs](../src/rom/basic-number-format-digits.mjs) | Формирование цифр и разделителя; отдельные и 68 связанных проверок WebMSX. Ноль дополнительно проверен в [отдельной ветви](../src/rom/basic-number-format-zero.mjs); экспоненциальная запись остаётся открытой. |
| `314A–3166` | [basic-unsigned-multiply.mjs](../src/rom/basic-unsigned-multiply.mjs) | 192 сравнения с WebMSX: беззнаковое умножение и переполнение; регистры и вся RAM. |
| `2EC1–2ECB` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | 1024 случая для пары $2EC1/$2ECC, регистры и RAM. Все 32-битные входы не исчерпаны. |
| `2ECC–2ED5` | [dac-single-registers.mjs](../src/rom/dac-single-registers.mjs) | То же, проверка чтения DAC. |
| `2EDF–2EE7` | [basic-read-four-bytes.mjs](../src/rom/basic-read-four-bytes.mjs), [read-string-descriptor.mjs](../src/rom/read-string-descriptor.mjs) | 12 случаев чтения четырёх байтов и 16 случаев дескриптора в цепочке WebMSX; перекрытия памяти не исчерпаны. |
| `2EE6–2EE7` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `2F99–2FA1, 3299–32B6` | [basic-number-parser-start.mjs](../src/rom/basic-number-parser-start.mjs) | 512 случаев WebMSX: инициализация FIN и выбор ветви; дальнейший разбор $3386/$32B7/$4EB8 ещё не перенесён. |
| `33A9–33CD` | [basic-number-digit-integer.mjs](../src/rom/basic-number-digit-integer.mjs) | 144 случая WebMSX: определение типа и накопление цифры целого числа; ветви преобразования типов остаются открыты. |
| `3386–33A8` | [basic-number-digit-start.mjs](../src/rom/basic-number-digit-start.mjs) | 216 случаев WebMSX: ведущие нули, подготовка цифры и переход к определению типа или преобразованию. |
| `32B7–32D7, 32DD–32F8` | [basic-number-suffix-dispatch.mjs](../src/rom/basic-number-suffix-dispatch.mjs) | 512 случаев WebMSX: точки, суффиксы и показатель степени; дальнейшие ветви остаются открыты. |
| `331E–3321, 3334–3346` | [basic-number-finish-integer.mjs](../src/rom/basic-number-finish-integer.mjs) | 42 случая WebMSX: завершение целого, границы отрицательного и других типов. |
| `2EEF–2F20` | [basic-copy-numeric-value.mjs](../src/rom/basic-copy-numeric-value.mjs) | 80 случаев WebMSX для выбора адресов и копирования, 15 связанных случаев получения значения переменной; крайние перекрытия памяти не исчерпаны. |
| `3172–3185, 2FAF–2FB1` | [basic-integer-add.mjs](../src/rom/basic-integer-add.mjs) | 128 случаев WebMSX: сложение целых и граница преобразования при переполнении. |
| `2C53–2C58, 2C5C–2C60` | [basic-eight-byte-to-dac.mjs](../src/rom/basic-eight-byte-to-dac.mjs) | Копирование восьми байтов проверено в составе 68 случаев подготовки числа WebMSX. |
| `2E71–2E7C, 2EA1–2EB0` | [basic-number-sign.mjs](../src/rom/basic-number-sign.mjs) | 144 случая WebMSX: знак, ноль и несовместимый тип. |
| `2E86–2E96` | [basic-number-negate.mjs](../src/rom/basic-number-negate.mjs) | 80 случаев WebMSX: знак вещественного числа и границы целого/строки. |
| `2FC8–302F` | [basic-integer-to-single.mjs](../src/rom/basic-integer-to-single.mjs) | 204 случая WebMSX: знаковое и беззнаковое целое в формат single, включая ноль и границы; проверены регистры и 16 КБ RAM. |
| `303A–3057, 3425–3432, 375F–377A` | [basic-number-format-start.mjs](../src/rom/basic-number-format-start.mjs) | 192 случая WebMSX: подготовка вывода и преобразование типа до вызовов. |
| `3433–345C` | [basic-number-format-tail.mjs](../src/rom/basic-number-format-tail.mjs) | 192 случая WebMSX: знак, ноль и выбор ветви формирования цифр. |
| `3293–3294` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024 случая, A/F/HL, регистры и RAM. |
| `3295–3296` | [register-steps.mjs](../src/rom/register-steps.mjs) | 1024–2048 случаев, регистры и RAM. Переполнение HL пока проверено локально. |
| `58C1–58FB` | [basic-graphics-box-fill.mjs](../src/rom/basic-graphics-box-fill.mjs) | 216 случаев подготовки и 144 случая цикла WebMSX: координаты, размеры, регистры и вся RAM. Дополнительно 16 сквозных случаев до возврата с проверкой последовательности вызовов; пиксельные операции BIOS заменены заглушками. |
| `593C–59B3` | [basic-graphics-line-draw.mjs](../src/rom/basic-graphics-line-draw.mjs) | 216 сравнений подготовки, 48 выбора осей и 216 цикла с WebMSX: регистры и вся RAM. Дополнительно 16 сквозных сравнений с настоящим BIOS DCOMPR в WebMSX; видеовызовы заменены заглушками, показ не проверен. |
| `5A38–5A70` | [basic-graphics-paint-span.mjs](../src/rom/basic-graphics-paint-span.mjs) | 160 сравнений с WebMSX: поиск участка, сохранение его границ, регистры и вся RAM. Дальнейшая заливка и видеовызовы остаются границами. |
| `5A71–5AC1` | [basic-graphics-paint-loop.mjs](../src/rom/basic-graphics-paint-loop.mjs) | 288 сравнений с WebMSX: сравнение участков, обход границы, регистры и вся RAM. Видеовызовы остаются границами. |
| `5DD8–5DFE` | [basic-graphics-draw-coordinate.mjs](../src/rom/basic-graphics-draw-coordinate.mjs) | 192 сравнения с WebMSX: разбор абсолютного и относительного DRAW M; регистры и вся RAM. |
| `5DFF–5E41` | [basic-graphics-draw-move.mjs](../src/rom/basic-graphics-draw-move.mjs) | 352 сравнения с WebMSX: поворот, вывод и обновление координат DRAW; регистры и вся RAM. Дополнительно 64 связанных сравнения поворота и смещения до вызова линии или возврата. Графический вывод остаётся границей. |
| `5E66–5E86` | [basic-graphics-draw-scale.mjs](../src/rom/basic-graphics-draw-scale.mjs) | 128 сравнений с WebMSX: масштабирование знакового смещения и округление; регистры и вся RAM. |
| `5E42–5E65, 5E87–5E99` | [basic-graphics-draw-options.mjs](../src/rom/basic-graphics-draw-options.mjs) | 288 сравнений с WebMSX: флаги, угол, масштаб, цвет и проверка границ; регистры и вся RAM. BIOS-вызовы остаются границами. |
| `5D6E–5D82, 5DB1–5DD7` | [basic-graphics-draw-direction.mjs](../src/rom/basic-graphics-draw-direction.mjs) | 384 сравнения с WebMSX: запуск DRAW, режим экрана и векторы направлений; регистры и вся RAM. Таблица `$5D83–5DB0` — данные ROM. |
| `5D17–5D6D` | [basic-graphics-circle-argument.mjs](../src/rom/basic-graphics-circle-argument.mjs) | 420 сравнений с WebMSX: параметры углов, пропуски и отрицательные значения; регистры и вся RAM. Арифметические вызовы проверяются отдельно. |
| `5CEB–5D16` | [basic-graphics-circle-scale.mjs](../src/rom/basic-graphics-circle-scale.mjs) | 120 сравнений с WebMSX: масштабирование координат и целочисленное умножение, регистры и вся RAM. |
| `5C70–5CCC` | [basic-graphics-circle-render.mjs](../src/rom/basic-graphics-circle-render.mjs) | 360 сравнений с WebMSX: выбор и вывод точек дуги, регистры и вся RAM. Видеовызовы остаются границами; изображение не проверено. |
| `5C48–5C6F` | [basic-graphics-circle-arc.mjs](../src/rom/basic-graphics-circle-arc.mjs) | 96 сравнений с WebMSX: сравнение точек с границами дуги, регистры и вся RAM. |
| `5CCD–5CEA` | [basic-graphics-circle-position.mjs](../src/rom/basic-graphics-circle-position.mjs) | 48 сравнений с WebMSX: перевод смещений в абсолютные координаты, регистры и вся RAM. |
| `5C06–5C47` | [basic-graphics-circle-points.mjs](../src/rom/basic-graphics-circle-points.mjs) | 144 сравнения с WebMSX: подготовка симметричных координат, регистры и вся RAM. Непосредственная постановка точек остаётся границей. |
| `5BBD–5C05` | [basic-graphics-circle-loop.mjs](../src/rom/basic-graphics-circle-loop.mjs) | 192 сравнения шага и масштабирования и 48 расчёта следующей точки с WebMSX; регистры и вся RAM. Рисование и сквозной показ остаются границами. |
| `5B85–5BBC` | [basic-graphics-circle-aspect.mjs](../src/rom/basic-graphics-circle-aspect.mjs) | 216 сравнений с WebMSX: параметры пропорций и ошибки, регистры и вся RAM. Арифметика и цикл рисования остаются границами. |
| `5B3E–5B84` | [basic-graphics-circle-angles.mjs](../src/rom/basic-graphics-circle-angles.mjs) | 168 сравнений с WebMSX: границы дуги и исходные пропорции, регистры и вся RAM. Дальнейший разбор и рисование остаются границами. |
| `5B0B–5B3D` | [basic-graphics-circle-start.mjs](../src/rom/basic-graphics-circle-start.mjs) | 240 сравнений с WebMSX: разбор CIRCLE и подготовка радиуса; регистры и вся RAM. Арифметика, дальнейший разбор и рисование остаются границами. |
| `5AC2–5ADB` | [basic-graphics-paint-stack.mjs](../src/rom/basic-graphics-paint-stack.mjs) | 128 сравнений WebMSX: сохранение участка заливки и подготовка проверки стека; регистры и вся RAM. |
| `5ADC–5B0A` | [basic-graphics-paint-scan.mjs](../src/rom/basic-graphics-paint-scan.mjs) | 192 сравнения WebMSX: результаты поиска и сохранение курсора; регистры и вся RAM. Поиск выполняет BIOS. |
| `59F4–5A37` | [basic-graphics-paint-direction.mjs](../src/rom/basic-graphics-paint-direction.mjs) | 320 сравнений с WebMSX: границы и направление заливки, стек, регистры и вся RAM. Дальнейшая заливка и видеовызовы остаются границами. |
| `59C5–59F3` | [basic-graphics-paint-start.mjs](../src/rom/basic-graphics-paint-start.mjs) | 240 сравнений с WebMSX: параметры PAINT, подготовка заливки, регистры и вся RAM. Сам алгоритм заливки и видеовызовы остаются границами. |
| `5912–593B` | [basic-graphics-line-wrapper.mjs](../src/rom/basic-graphics-line-wrapper.mjs) | 120 случаев WebMSX: четыре стороны прямоугольника, координаты, регистры и вся RAM. Отдельное рисование линии остаётся границей. |
| `58FC–5911, 59B4–59BB` | [basic-graphics-line-wrapper.mjs](../src/rom/basic-graphics-line-wrapper.mjs) | 72 случая WebMSX: граница рисования линии, обновление координат и деление дельты; регистры и вся RAM. Само рисование пока не перенесено. |
| `406F–409A, 409E–40A3` | [basic-error-entry.mjs](../src/rom/basic-error-entry.mjs) | 96 случаев WebMSX: регистры, IFF1 и вся RAM до $62F0. Проверен штатный H_ERRO; IFF2, нестандартный хук и перекрытия памяти требуют проверки. |
| `409B–40A3` | [basic-warm-restart.mjs](../src/rom/basic-warm-restart.mjs) | В составе 72 случаев WebMSX тёплого запуска и приглашения; регистры и вся RAM. Сброс стека использует отдельные перенесённые процедуры. |
| `40A4–40D2` | [basic-error-handler-select.mjs](../src/rom/basic-error-handler-select.mjs) | 192 случая WebMSX: регистры и вся RAM. Цепочка $406F → $62F0 → $40A4 проверена в 96 случаях; вывод ошибки и выполнение обработчика остаются границами. |
| `40D3–40F0, 7323–7327` | [basic-error-output.mjs](../src/rom/basic-error-output.mjs) | 272 случая WebMSX: все 256 кодов ошибки, регистры и вся RAM. Остановка перед переводом строки, H_ERRP или поиском сообщения. |
| `40F1–40FF` | [find-basic-error-message.mjs](../src/rom/find-basic-error-message.mjs) | 40 случаев WebMSX: пять индексов таблицы, два номера строки, регистры и вся RAM. Остановка перед H_ERRF; нестандартный H_CHRG не проверен. |
| `4100–410F` | [basic-error-display-prepare.mjs](../src/rom/basic-error-display-prepare.mjs) | 64 случая WebMSX, регистры и вся RAM; цепочка $40F1 → $4100 дополнительно проверена в 40 случаях до BIOS TOTEXT. Сам BIOS и вывод сообщения остаются границами. |
| `4110–411E` | [basic-error-print.mjs](../src/rom/basic-error-print.mjs) | 64 случая WebMSX: регистры и вся RAM. Остановка перед OUTDO, печатью сообщения/номера строки или входом в главный цикл. |
| `411E–4133` | [basic-prompt.mjs](../src/rom/basic-prompt.mjs) | В составе 72 случаев WebMSX тёплого запуска и приглашения; регистры и вся RAM до системных вызовов или диспетчера устройства; $6D7B подключён. |
| `4134–4172` | [basic-main-loop-entry.mjs](../src/rom/basic-main-loop-entry.mjs) | 72 случая WebMSX: прямой режим, авто-нумерация и выбор ввода; регистры и вся RAM. Остановка перед системными вызовами и следующим этапом разбора. |
| `4173–41B3` | [basic-main-loop-line.mjs](../src/rom/basic-main-loop-line.mjs) | 336 случаев WebMSX: пустая/непустая строка, разбор номера и начальные этапы токенизации, регистры и вся RAM. Часть операторов и положительных целых токенизируется до H_DIRD; отрицательные, вещественные и внешние вызовы — границы. |
| `41B4–41DD` | [basic-program-line-prepare.mjs](../src/rom/basic-program-line-prepare.mjs) | 240 случаев WebMSX: режим AUTO, номер и границы переполнения. |
| `41DE–41F9` | [basic-program-line-decision.mjs](../src/rom/basic-program-line-decision.mjs) | 160 случаев WebMSX: добавление, замена, пустая строка и режим AUTO; 240 случаев связанной цепочки. |
| `41FA–4217` | [basic-program-line-edit.mjs](../src/rom/basic-program-line-edit.mjs) | В составе 480 случаев WebMSX: удаление старой строки и подготовка вставки до $6250. |
| `4218–4236` | [basic-program-line-insert.mjs](../src/rom/basic-program-line-insert.mjs) | 120 случаев WebMSX: заголовок, номер и копирование токенов. Связанная вставка/замена — 480 случаев. |
| `4237–4252` | [basic-program-line-finalize.mjs](../src/rom/basic-program-line-finalize.mjs) | 96 случаев WebMSX: связи строк, хуки и сохранение файлового канала; инициализация вызывается отдельно. |
| `4253–4278` | [basic-program-line-relink.mjs](../src/rom/basic-program-line-relink.mjs) | 48 случаев WebMSX: восстановление связей пустых и нескольких строк, включая числовые токены. |
| `4279–4294` | [basic-line-range.mjs](../src/rom/basic-line-range.mjs) | 72 случая WebMSX для отдельных этапов и 30 сквозных случаев разбора диапазона и поиска строк. |
| `4295–42B1` | [basic-program-line-search.mjs](../src/rom/basic-program-line-search.mjs) | 96 случаев WebMSX: поиск существующих и отсутствующих строк, границы номеров. Связанная подготовка и поиск — 240 случаев. |
| `4514–4523` | [trim-basic-line-end.mjs](../src/rom/trim-basic-line-end.mjs) | 512 случаев WebMSX: все 256 байтов с двумя значениями флагов и завершающими пробелом, табуляцией и LF. Переполнение адреса не проверено. |
| `42B2–42D8` | [basic-tokenizer-boundaries.mjs](../src/rom/basic-tokenizer-boundaries.mjs) | 96 случаев WebMSX: четыре входа, инициализация, пустой ввод и завершение; регистры и вся RAM. Нестандартный H_CRUN и перекрытия ещё не проверены. |
| `42D9–42E8` | [basic-tokenizer-classify.mjs](../src/rom/basic-tokenizer-classify.mjs) | 512 случаев WebMSX: все 256 байтов в обычном режиме и DATA; регистры и вся RAM. |
| `42E9–4325` | [basic-tokenizer-literal.mjs](../src/rom/basic-tokenizer-literal.mjs) | 192 случая WebMSX: пробелы, кавычки, DATA/REM, графический префикс и переполнение. Связанная токенизация литералов дополнительно проверена в 40 случаях. |
| `4326–4355` | [basic-tokenizer-normal-start.mjs](../src/rom/basic-tokenizer-normal-start.mjs) | 512 случаев WebMSX: все 256 байтов с двумя значениями следующего; регистры и вся RAM до H_CRUS или ветви. |
| `4356–4365` | [basic-keyword-table-start.mjs](../src/rom/basic-keyword-table-start.mjs) | 512 случаев WebMSX: все значения A с двумя наборами флагов; таблица читается из ROM. |
| `4366–437E, 4398–43A1` | [basic-keyword-scan.mjs](../src/rom/basic-keyword-scan.mjs) | 64 случая WebMSX для связанного поиска по таблице до H_ISRE или отсутствия совпадения. |
| `437F–4397` | [basic-keyword-match-result.mjs](../src/rom/basic-keyword-match-result.mjs) | 72 случая WebMSX: токены функций и операторов, переполнение буфера; регистры и вся RAM. |
| `43A2–43B4, 43C4–43CB` | [basic-statement-token-classify.mjs](../src/rom/basic-statement-token-classify.mjs) | 320 случаев WebMSX: все значения токена и вход к H_NTFN. Таблица $43B5–$43C3 читается из ROM и не включена в диапазон кода. |
| `43CC–43DF` | [basic-statement-token-output.mjs](../src/rom/basic-statement-token-output.mjs) | 96 случаев WebMSX: ELSE, CALL и переполнение буфера до следующей ветви. |
| `43E0–4405` | [basic-call-tokenizer.mjs](../src/rom/basic-call-tokenizer.mjs) | 512 случаев WebMSX: символы имени CALL, графический префикс, разделители и переполнение. |
| `4406–441C` | [basic-apostrophe-token.mjs](../src/rom/basic-apostrophe-token.mjs) | В составе 92 случаев WebMSX: развёртывание апострофа в REM и проверка переполнения. |
| `441D–4456` | [basic-tokenizer-line-number.mjs](../src/rom/basic-tokenizer-line-number.mjs) | 360 случаев WebMSX: номера строк, границы буфера и выбор ветви; обычные числа остаются за $4457. |
| `4457–44A1` | [basic-numeric-token.mjs](../src/rom/basic-numeric-token.mjs) | 432 случая WebMSX: упаковка целых и вещественных чисел, граница буфера. Начало разбора $3299 перенесено; его последующие ветви ещё открыты. |
| `44A2–44B3, 44FA–4513` | [basic-special-character-token.mjs](../src/rom/basic-special-character-token.mjs) | 512 случаев WebMSX: все байты в двух режимах. Таблица символов читается из ROM. |
| `44B4–44D1` | [basic-radix-prefix.mjs](../src/rom/basic-radix-prefix.mjs) | В составе 92 случаев WebMSX: проверка &H/&O до преобразования значения. |
| `44EB–44F9` | [basic-unrecognized-token.mjs](../src/rom/basic-unrecognized-token.mjs) | 512 случаев WebMSX: неизвестное слово и преобразование символа при штатном H_NOTR. |
| `44D2–44DD` | [basic-radix-token.mjs](../src/rom/basic-radix-token.mjs) | 144 случая WebMSX: запись токена и числа, ошибки и переполнение буфера. |
| `44E0–44EA` | [basic-token-buffer-write.mjs](../src/rom/basic-token-buffer-write.mjs) | 80 случаев WebMSX, включая переполнение буфера; регистры и вся RAM. Крайние адресные перекрытия не проверены. |
| `4640–4665` | [basic-statement-dispatch.mjs](../src/rom/basic-statement-dispatch.mjs) | 450 случаев WebMSX: токены операторов и выбор обработчика из ROM; исполнение операторов — отдельная граница. |
| `6D48–6D54` | [basic-direct-statement-entry.mjs](../src/rom/basic-direct-statement-entry.mjs) | 32 случая WebMSX: граница BIOS ISFLIO и выбор прямого ввода/ошибки файла. |
| `46B8–46BF` | [basic-numeric-factor.mjs](../src/rom/basic-numeric-factor.mjs) | 240 случаев WebMSX: числовые токены, копирование DAC и возврат BASIC-указателя. Продолжение после конверсии номера строки проверено в 48 случаях WebMSX: регистры и 16 КБ RAM. |
| `4C73–4C92` | [basic-expression-operator-classify.mjs](../src/rom/basic-expression-operator-classify.mjs) | 512 случаев WebMSX: классификация всех байтов операторов для числового и строкового типа. |
| `46E0–46E5` | [numeric-token-character.mjs](../src/rom/numeric-token-character.mjs) | 256 байтов × 4 варианта F, регистры и RAM. Верхняя граница символа задаётся вызывающим кодом. |
| `4EB8–4EFB` | [basic-radix-number.mjs](../src/rom/basic-radix-number.mjs) | 72 случая WebMSX: двоичные, восьмеричные, шестнадцатеричные значения, ошибки и переполнение; не все строки исчерпаны. |
| `53E2–5404` | [basic-delete-start.mjs](../src/rom/basic-delete-start.mjs) | 72 случая этапов и 30 сквозных случаев до сообщения или ошибки; после сообщения 40 случаев сжатия и 12 случаев до инициализации с восстановлением связей. 20 сквозных случаев DELETE до повторной инициализации совпали с WebMSX; OUTDO и ISFLIO заменены тестовыми обработчиками. |
| `5405–541B` | [basic-program-line-remove.mjs](../src/rom/basic-program-line-remove.mjs) | 140 случаев WebMSX: перекрывающееся копирование и обновление границ памяти. |
| `5468–5495` | [basic-renum-arguments.mjs](../src/rom/basic-renum-arguments.mjs) | 168 случаев WebMSX: параметры RENUM, значения по умолчанию и проверка шага. |
| `5496–54AE` | [basic-renum-range.mjs](../src/rom/basic-renum-range.mjs) | 36 случаев WebMSX: поиск и проверка диапазона; запись номеров подключена и проверена в сквозных сценариях. |
| `54AF–54E9` | [basic-renum-rewrite.mjs](../src/rom/basic-renum-rewrite.mjs) | 120 случаев этапов и 16 сквозных случаев WebMSX: переполнение, запись номеров и нулевой шаг; дополнительно 12 сквозных случаев проверяют GOTO и ERROR GOTO 0. |
| `54EA–54F0` | [basic-line-pointer-prepare.mjs](../src/rom/basic-line-pointer-prepare.mjs) | 512 случаев WebMSX для всех значений PTRFLG; оба направления преобразования соединены; сообщение об отсутствующей строке проверено сквозным тестом. |
| `54F1–5516` | [basic-line-pointer-scan.mjs](../src/rom/basic-line-pointer-scan.mjs) | 112 случаев WebMSX: режим преобразования и начало обхода строк до обработки токена или системного хука. |
| `629A–62B9` | [basic-initialize-start.mjs](../src/rom/basic-initialize-start.mjs), [basic-default-variable-types.mjs](../src/rom/basic-default-variable-types.mjs) | 48 + 24 случая WebMSX для начала инициализации и таблицы типов; дальнейшая инициализация остаётся открытой. |
| `636E–6388` | [basic-trap-clear.mjs](../src/rom/basic-trap-clear.mjs) | Очистка проверена в составе 48 случаев инициализации WebMSX. |
| `2C24–2C2B, 2C6A–2C6E, 2EF7–2EFD` | [basic-random-initialize.mjs](../src/rom/basic-random-initialize.mjs) | В составе 72 случаев WebMSX: копирование начального значения RNDX из ROM. |
| `62BA–62EF` | [basic-initialize-memory.mjs](../src/rom/basic-initialize-memory.mjs), [basic-initialize-stack-entry.mjs](../src/rom/basic-initialize-stack-entry.mjs) | 72 случая сброса памяти и 192 случая подготовки стека WebMSX; закрытие каналов проверено отдельно. |
| `63C9–63CE, 63DD–63E2` | [basic-initialize-memory.mjs](../src/rom/basic-initialize-memory.mjs) | Путь RESTORE без аргумента, в составе 72 случаев WebMSX. |
| `6BE7–6BFA, 6C1C–6C29` | [basic-close-all-channels.mjs](../src/rom/basic-close-all-channels.mjs) | 192 случая WebMSX: обход каналов и граница отдельных устройств. |
| `6250–625D, 6267–6274` | [basic-memory-move-backward.mjs](../src/rom/basic-memory-move-backward.mjs), [basic-memory-space-check.mjs](../src/rom/basic-memory-space-check.mjs) | 256 случаев WebMSX: проверка памяти и обратное копирование; обработчик ошибки $6275 остаётся границей. |
| `4A24–4A4D, 6D57–6D59` | [basic-print-start.mjs](../src/rom/basic-print-start.mjs) | 450 случаев WebMSX: начало PRINT и выбор обработки аргумента; связанный прямой ввод — 40 случаев. |
| `4C64–4C72, 625E–6266` | [basic-expression-start.mjs](../src/rom/basic-expression-start.mjs), [basic-stack-words-check.mjs](../src/rom/basic-stack-words-check.mjs) | 72 случая WebMSX: начало выражения, проверка стека и H_FRME. |
| `4DC7–4DDB` | [basic-expression-factor-start.mjs](../src/rom/basic-expression-factor-start.mjs) | 456 случаев WebMSX: выбор числа, переменной или иной ветви; связка с PRINT — 40 случаев. |
| `4A4E–4A54` | [basic-print-value-dispatch.mjs](../src/rom/basic-print-value-dispatch.mjs) | 28 случаев WebMSX: выбор строкового вывода или форматирования числа. |
| `4A55–4A8B` | [basic-print-output-flow.mjs](../src/rom/basic-print-output-flow.mjs) | Подготовка и вывод строки PRINT: отдельные проверки и 12 связанных случаев WebMSX с заглушками BIOS. Реальный экран ещё не проверен. |
| `4A8C–4A93` | [basic-print-after-output.mjs](../src/rom/basic-print-after-output.mjs) | 54 случая WebMSX: проверка результата, ветвь освобождения строки и восстановление указателя. Ещё 12 связанных случаев PRINT до границы перевода строки с заглушками BIOS. |
| `4A94–4AC5` | [basic-print-comma.mjs](../src/rom/basic-print-comma.mjs) | 72 случая WebMSX: зоны экрана, принтера и файла; 7 случаев продолжения после перевода строки. Цикл вывода пробелов перенесён отдельно; два связанных случая проверены с BIOS WebMSX. |
| `4AC6–4ACA, 4ACC–4AF2` | [basic-print-tab-spc.mjs](../src/rom/basic-print-tab-spc.mjs) | 164 случая WebMSX: границы вычисления и проверки аргумента, расчёт позиции TAB/SPC. Байт `$4ACB` — параметр проверки, а не инструкция; целочисленный аргумент соединён и проверен; вещественное преобразование остаётся границей. |
| `520E–5228` | [basic-byte-operand.mjs](../src/rom/basic-byte-operand.mjs) | 72 случая WebMSX: границы вычисления и преобразования, проверка байта и возврат. Целочисленный DAC и синтаксическая проверка соединены; преобразование вещественных чисел остаётся границей. |
| `51C9–520D` | [basic-width.mjs](../src/rom/basic-width.mjs) | 142 случая WebMSX: границы аргумента и H_WIDT, проверка и изменение ширины для разных экранов; Дополнительно 4 сквозных случая с настоящим BIOS WebMSX: корректная ширина и ошибки границ. |
| `51AD–51C8` | [basic-function-statement-dispatch.mjs](../src/rom/basic-function-statement-dispatch.mjs) | 512 случаев WebMSX: все 256 токенов, выбор MID$/STRIG/INTERVAL и синтаксическая ошибка; H_ISMI остаётся границей. |
| `5189–51A0` | [basic-memory-copy-and-direct-check.mjs](../src/rom/basic-memory-copy-and-direct-check.mjs) | 112 случаев WebMSX: побайтовое копирование и проверка прямого режима; копирование полного 64-КиБ диапазона отдельно не проверено. |
| `517A–5188` | [basic-type-conversion-dispatch.mjs](../src/rom/basic-type-conversion-dispatch.mjs) | 512 случаев WebMSX: все значения типа и возврат из преобразования. Переход `$4F41` и путь целого в одинарную точность соединены; другие преобразователи остаются границами. |
| `4F41–4F56` | [basic-table-jump-sign.mjs](../src/rom/basic-table-jump-sign.mjs) | 512 случаев WebMSX: переход по таблице и все байты знака выражения. |
| `4EFC–4F0E, 4F10–4F40` | [basic-function-table-dispatch.mjs](../src/rom/basic-function-table-dispatch.mjs) | 384 случая WebMSX: токен и таблица; ещё 112 — подготовка аргументов. `$4F0F` — параметр проверки, а вызываемые процедуры остаются границами. |
| `4C62, 4E87–4E8A, 4E8C–4E9A` | [basic-parenthesized-expression.mjs](../src/rom/basic-parenthesized-expression.mjs) | 84 случая WebMSX: границы проверки скобок, вычисления и отрицания. `$4C63` и `$4E8B` — параметры проверки. |
| `4E9B–4EA8` | [basic-variable-value.mjs](../src/rom/basic-variable-value.mjs) | 45 случаев WebMSX: границы поиска, чтение строкового значения и подготовка числового значения DAC; поиск остаётся границей; числовое копирование соединено. |
| `5E9A–5EA8` | [basic-dim-entry.mjs](../src/rom/basic-dim-entry.mjs) | 96 сравнений с WebMSX: продолжение DIM и подготовка поиска массива; регистры и вся RAM. `$5EA4` — операнд для входа DIM и отдельный вход обычного поиска. |
| `5EA4–5EC4` | [basic-variable-name-scan.mjs](../src/rom/basic-variable-name-scan.mjs) | 81 случай WebMSX: граница H_PTRG, имя, цифры и неверные имена; определение типа соединено; поиск остаётся границей. |
| `5EC5–5F07` | [basic-variable-type-select.mjs](../src/rom/basic-variable-type-select.mjs) | 512 случаев WebMSX: суффиксы, типы по умолчанию и выбор режима поиска; 81 связанный случай разбора имени. Поиск остаётся границей. |
| `5F08–5F5C` | [basic-variable-search.mjs](../src/rom/basic-variable-search.mjs) | 30 случаев WebMSX: поиск локальных и обычных имён, включая отсутствие; 15 связанных случаев с чтением имени и типа. Обработка результата остаётся границей. |
| `6246–624F` | [basic-print-using-sign.mjs](../src/rom/basic-print-using-sign.mjs) | 56 сравнений с WebMSX: вывод знака и восстановление регистров; BIOS-вывод остаётся границей. |
| `65C8–65F4` | [basic-string-compare.mjs](../src/rom/basic-string-compare.mjs) | 112 сравнений с WebMSX: сравнение строк и подготовка дескрипторов; регистры и вся RAM. Освобождение строк проверяется отдельно. |
| `65F5–6610` | [basic-string-number-entry.mjs](../src/rom/basic-string-number-entry.mjs) | 280 проверок отдельных этапов WebMSX; 84 связанные проверки OCT$, HEX$, BIN$ до возврата: разные целые числа, содержимое строк, регистры и RAM. Связанная проверка STR$ остаётся открытой. |
| `6825–6828` | [basic-expression-flow.mjs](../src/rom/basic-expression-flow.mjs) | Завершение временного дескриптора: 84 связанных случая OCT$, HEX$, BIN$ сверены с WebMSX до возврата. |
| `6557–65B5` | [basic-next-value.mjs](../src/rom/basic-next-value.mjs) | 420 сравнений с WebMSX: числовые ветви NEXT и проверка завершения; регистры и вся RAM. Арифметические процедуры проверяются отдельно. |
| `6527–6556, 65B6–65C7` | [basic-next-start.mjs](../src/rom/basic-next-start.mjs) | 252 сравнения с WebMSX: поиск FOR, выбор типа и переход NEXT; регистры и вся RAM. Арифметика цикла остаётся границей. |
| `64EC–6526` | [basic-clear-memory.mjs](../src/rom/basic-clear-memory.mjs) | 140 сравнений с WebMSX: границы памяти CLEAR, инициализация и ошибка нехватки места; регистры и вся RAM. Вызовы инициализации и поиска остаются границами. |
| `64AF–64EB` | [basic-clear-setup.mjs](../src/rom/basic-clear-setup.mjs) | 252 сравнения с WebMSX: параметры CLEAR и проверка верхней границы памяти; регистры и вся RAM. Дальнейшая проверка памяти остаётся границей. |
| `6477–64A3` | [basic-erase-array.mjs](../src/rom/basic-erase-array.mjs) | 140 сравнений с WebMSX: удаление массива и сдвиг данных; регистры и вся RAM. Поиск массива и сравнение адресов проверяются отдельно. |
| `643E–6476` | [basic-swap.mjs](../src/rom/basic-swap.mjs) | 308 сравнений с WebMSX: SWAP, проверка типов и обмен; регистры и вся RAM. Поиск переменных и копирование проверяются отдельно. |
| `6424–643D` | [basic-cont-tron.mjs](../src/rom/basic-cont-tron.mjs) | 56 сравнений с WebMSX: CONT, ошибка отсутствующего состояния и TRON; регистры и вся RAM. `$6439` также отдельный вход TROFF. |
| `63E3–6423` | [basic-stop-end.mjs](../src/rom/basic-stop-end.mjs) | 336 сравнений с WebMSX: STOP, END и сохранение состояния для CONT; регистры и вся RAM. Закрытие каналов и вывод остаются границами. |
| `63C9–63E2` | [basic-restore.mjs](../src/rom/basic-restore.mjs) | 140 сравнений с WebMSX: RESTORE с номером строки и без него, регистры и вся RAM. Поиск номера проверяется отдельно. |
| `6389–63A5, 63A8–63C8` | [basic-trap-dispatch.mjs](../src/rom/basic-trap-dispatch.mjs) | 280 сравнений с WebMSX: поиск ожидающего события и переход к обработчику; регистры и вся RAM. |
| `631B–636D` | [basic-trap-control.mjs](../src/rom/basic-trap-control.mjs) | 320 сравнений с WebMSX: включение, остановка и подтверждение событий; регистры, IFF1 и вся RAM. IFF2 отдельно не сравнивался. |
| `6286–6299` | [basic-new.mjs](../src/rom/basic-new.mjs) | 84 сравнения с WebMSX: очистка текста программы NEW; регистры и вся RAM. Дальнейшая инициализация вызывается отдельно. |
| `6275–6285` | [basic-memory-error.mjs](../src/rom/basic-memory-error.mjs) | 56 сравнений с WebMSX: подготовка ошибки нехватки памяти и стек; восстановление ссылок остаётся границей. |
| `6209–6245` | [basic-print-using-string.mjs](../src/rom/basic-print-using-string.mjs) | 308 сравнений с WebMSX: строковые поля и дополнение пробелами; регистры и вся RAM. Операции строк и вывода остаются границами. |
| `61CC–6208` | [basic-print-using-finish.mjs](../src/rom/basic-print-using-finish.mjs) | 308 сравнений с WebMSX: следующий аргумент, конец формата и освобождение строки; регистры и вся RAM. Вызовы вывода остаются границами. |
| `6192–61CB` | [basic-print-using-number.mjs](../src/rom/basic-print-using-number.mjs) | 140 сравнений с WebMSX: знак и подготовка числового значения; регистры и вся RAM. Преобразование в текст и вывод остаются границами. |
| `6173–6191` | [basic-print-using-exponent.mjs](../src/rom/basic-print-using-exponent.mjs) | 56 сравнений с WebMSX: маркер экспоненциального формата, перекрывающиеся инструкции, регистры и вся RAM. |
| `612D–6172` | [basic-print-using-numeric-scan.mjs](../src/rom/basic-print-using-numeric-scan.mjs) | 320 сравнений с WebMSX: число позиций, десятичные и денежные маркеры; регистры и вся RAM. Дальнейший разбор формата остаётся границей. |
| `60DC–612C` | [basic-print-using-scan.mjs](../src/rom/basic-print-using-scan.mjs) | 320 сравнений с WebMSX: поиск строковых и числовых маркеров формата; регистры и вся RAM. Дальнейшее форматирование и вывод остаются границами. |
| `60B1–60DB` | [basic-print-using-start.mjs](../src/rom/basic-print-using-start.mjs) | 224 сравнения с WebMSX: подготовка строки формата PRINT USING и ошибка пустого формата; регистры и вся RAM. Дальнейший разбор формата остаётся границей. |
| `6064–6081, 60AD–60B0` | [basic-array-clear.mjs](../src/rom/basic-array-clear.mjs) | 128 сравнений WebMSX: очистка массива и подготовка индексирования; регистры и вся RAM. |
| `6082–60AC` | [basic-array-index.mjs](../src/rom/basic-array-index.mjs) | 224 сравнения WebMSX: проверка индексов и смещение элемента; регистры и вся RAM. Умножение и сравнение проверяются отдельно. |
| `6023–6063` | [basic-array-create.mjs](../src/rom/basic-array-create.mjs) | 192 сравнения с WebMSX: создание описателя, размеров и резервирование памяти; регистры и вся RAM. Умножение, проверка и очистка памяти остаются границами. |
| `5FE8–6022` | [basic-array-search.mjs](../src/rom/basic-array-search.mjs) | 192 сравнения с WebMSX: поиск массива, тип и число измерений; регистры и вся RAM. Сравнение адресов и создание массива остаются границами. |
| `5FBA–5FE9` | [basic-array-subscript.mjs](../src/rom/basic-array-subscript.mjs) | 160 сравнений с WebMSX: индексы, разделители и состояние DIM; регистры и вся RAM. `$5FE8` — отдельный альтернативный вход, перенесён в поиске массива. |
| `5F5D–5FB9` | [basic-variable-search-result.mjs](../src/rom/basic-variable-search-result.mjs) | 96 случаев результата и подготовки выделения, 24 завершения выделения и 9 связанных случаев; `PRINT` переменной проверен с BIOS WebMSX. 9 связанных случаев создания переменной проверены с перемещением памяти; выход ошибки нехватки памяти остаётся границей. |
| `4880–4883, 4885–48AF, 48DE–48E3` | [basic-let-assignment.mjs](../src/rom/basic-let-assignment.mjs) | 176 случаев WebMSX: границы поиска, вычисления и записи; 6 сквозных присваиваний целой переменной. `$4884` — параметр; строковая ветвь перенесена отдельно. |
| `48B0–48DD` | [basic-let-string.mjs](../src/rom/basic-let-string.mjs) | 84 случая WebMSX: выбор обработки дескрипторов; 6 сквозных присваиваний строкового литерала. Копирование в строковую область соединено и проверено; сборка мусора остаётся границей. |
| `6611–6629, 668E–66B5, 67C7–67CF` | [basic-string-copy-allocation.mjs](../src/rom/basic-string-copy-allocation.mjs), [basic-string-allocate.mjs](../src/rom/basic-string-allocate.mjs), [basic-string-copy-bytes.mjs](../src/rom/basic-string-copy-bytes.mjs) | 204 отдельных случая WebMSX; 12 связанных копирований и 9 присваиваний с копированием. Дополнительно 12 случаев выделения после сборки и 6 случаев нехватки места сверены с WebMSX; сложные структуры требуют дополнительных проверок. |
| `66B6–66F9, 6742–6762` | [basic-string-gc-start.mjs](../src/rom/basic-string-gc-start.mjs), [basic-string-gc-variables.mjs](../src/rom/basic-string-gc-variables.mjs), [basic-string-gc-descriptor.mjs](../src/rom/basic-string-gc-descriptor.mjs) | 162 отдельных и 12 связанных случаев WebMSX: начало сборки, дескрипторы и обычные переменные. Обход массивов и перемещение строк перенесены отдельно. |
| `66FA–6741, 6763–6786` | [basic-string-gc-arrays.mjs](../src/rom/basic-string-gc-arrays.mjs), [basic-string-gc-move.mjs](../src/rom/basic-string-gc-move.mjs) | 54 отдельных и 24 связанных случая WebMSX: параметры функций, массивы и перемещение; проверены пустые структуры и массив с одной строкой. |
| `4DDC–4DFC` | [basic-expression-special-dispatch.mjs](../src/rom/basic-expression-special-dispatch.mjs) | 512 случаев WebMSX: все токены выражения; унарный плюс дополнительно проверен в двух сквозных случаях с BIOS WebMSX. |
| `4DFD–4E14, 4FCF–4FD4` | [basic-error-number-line.mjs](../src/rom/basic-error-number-line.mjs), [basic-byte-to-dac.mjs](../src/rom/basic-byte-to-dac.mjs) | 48 случаев ERR/ERL и 512 преобразования байта; два сквозных PRINT ERR и четыре PRINT ERL с BIOS WebMSX (0, 42, 32768, 65535). Дополнительно по четыре сквозных PRINT ERL + 1 и PRINT ERL - 1 с BIOS WebMSX. |
| `4E15–4E40, 4E64–4E86` | [basic-system-function-dispatch.mjs](../src/rom/basic-system-function-dispatch.mjs) | 512 случаев WebMSX: все токены графики, звука, времени и других функций; два выражения в скобках дополнительно проверены с BIOS WebMSX. |
| `4E41–4E42, 4E44–4E56, 4E58–4E63` | [basic-varptr.mjs](../src/rom/basic-varptr.mjs) | 108 случаев WebMSX: границы проверки скобок, поиска переменной и файлового канала. `$4E43` и `$4E57` — параметры проверки. |
| `51A1, 51A3–51AC` | [basic-fn-name-start.mjs](../src/rom/basic-fn-name-start.mjs) | 512 случаев WebMSX: граница проверки FN и все байты первого символа имени; `$51A2` — параметр, не инструкция. Поиск имени остаётся границей. |
| `2F8A–2F91` | [basic-to-integer-start.mjs](../src/rom/basic-to-integer-start.mjs) | 126 случаев WebMSX: целое, строка и переход к преобразованию вещественного. |
| `2FB2–2FBC` | [basic-to-single-start.mjs](../src/rom/basic-to-single-start.mjs) | 126 случаев WebMSX: выбор пути преобразования; 6 сквозных присваиваний целого в переменную одинарной точности. Другие преобразования остаются открыты. |
| `2F92–2F98, 305D–30BB` | [basic-real-to-integer-start.mjs](../src/rom/basic-real-to-integer-start.mjs), [basic-real-to-integer-digits.mjs](../src/rom/basic-real-to-integer-digits.mjs) | 224 случая WebMSX: цифры, знак и переполнение; 6 сквозных присваиваний одинарной точности целой переменной. |
| `3221–3239` | [basic-integer-negate.mjs](../src/rom/basic-integer-negate.mjs) | 84 случая WebMSX: отрицание и граница -32768; два сквозных PRINT с отрицательным целым и BIOS WebMSX. |
| `558C–5596` | [basic-syntax-character.mjs](../src/rom/basic-syntax-character.mjs) | 72 случая WebMSX: проверка символа и синтаксическая ошибка. Целочисленные TAB/SPC дополнительно проверены сквозным тестом с BIOS WebMSX. |
| `4AF3–4AF9` | [basic-print-spaces.mjs](../src/rom/basic-print-spaces.mjs) | 24 случая WebMSX: вывод пробелов до следующей зоны; 8 сквозных случаев с заглушками BIOS и 2 с реальным BIOS WebMSX. |
| `4AFA–4AFE` | [basic-print-semicolon.mjs](../src/rom/basic-print-semicolon.mjs) | 18 случаев WebMSX: возврат к тексту и переход за разделитель; 8 сквозных случаев `PRINT ...;` без перевода строки с заглушками BIOS. Два и три целочисленных выражения проверены в связанной цепочке; другие типы и операторы ещё не подтверждены. |
| `7328–7330` | [basic-newline-output.mjs](../src/rom/basic-newline-output.mjs) | 12 случаев WebMSX: хук и передача CR/LF; ещё 12 сквозных случаев PRINT до возврата, с заглушками BIOS. |
| `4C93–4CE3` | [basic-expression-precedence.mjs](../src/rom/basic-expression-precedence.mjs), [basic-expression-operand-save.mjs](../src/rom/basic-expression-operand-save.mjs) | 192 + 144 случая WebMSX: приоритет, сохранение аргумента и подготовка следующего. |
| `3042–3052, 324E–3256, 325C–3264, 3280–3292` | [basic-single-binary-setup.mjs](../src/rom/basic-single-binary-setup.mjs) | 100 случаев WebMSX: подготовка DAC и ARG для сложения и умножения single, регистры и 16 КБ RAM. Арифметическое ядро пока не перенесено. |
| `269A–26D2` | [basic-decimal-add-start.mjs](../src/rom/basic-decimal-add-start.mjs) | 162 случая WebMSX: нулевые значения, сравнение порядков, обмен операндов, регистры и 16 КБ RAM. Вызов сдвига и выбор знака перенесены отдельно; вычисление мантисс остаётся границей. |
| `27A3–27E5` | [basic-decimal-shift-right.mjs](../src/rom/basic-decimal-shift-right.mjs) | 384 случая WebMSX: три входа и сдвиги на 0–15 цифр, регистры и 16 КБ RAM. Другие значения сдвига не проверены. |
| `26D3–26E5, 26F7–26F9` | [basic-decimal-add-sign.mjs](../src/rom/basic-decimal-add-sign.mjs) | 196 случаев WebMSX: выбор сложения или вычитания по знакам, регистры и 16 КБ RAM. Сложение, вычитание и нормализация мантисс перенесены отдельно. |
| `2759–276A` | [basic-decimal-mantissa-add.mjs](../src/rom/basic-decimal-mantissa-add.mjs) | 128 случаев WebMSX: побайтовое сложение BCD с переносом, регистры и 16 КБ RAM. |
| `273C–2758` | [basic-decimal-round.mjs](../src/rom/basic-decimal-round.mjs) | 280 случаев WebMSX: BCD-округление, перенос и переполнение, регистры и 16 КБ RAM. |
| `26E6–26F6` | [basic-decimal-add-finish.mjs](../src/rom/basic-decimal-add-finish.mjs) | 64 случая WebMSX: перенос мантиссы, сдвиг и переполнение. Четыре сквозных PRINT ERL + 1. |
| `276B–2796` | [basic-decimal-mantissa-subtract.mjs](../src/rom/basic-decimal-mantissa-subtract.mjs) | 256 случаев WebMSX: BCD-вычитание, заимствование и смена знака, регистры и 16 КБ RAM. |
| `26FA–273B, 2797–27A2` | [basic-decimal-normalize.mjs](../src/rom/basic-decimal-normalize.mjs) | 250 случаев WebMSX: ноль, ведущие нули, сдвиг и переполнение; регистры и 16 КБ RAM. |
| `3257–325B` | [basic-expression-flow.mjs](../src/rom/basic-expression-flow.mjs) | Четыре сквозных PRINT ERL - 1 с оригинальными BIOS WebMSX. |
| `4D60–4D78` | [basic-double-operation-setup.mjs](../src/rom/basic-double-operation-setup.mjs) | 120 случаев WebMSX: подготовка операндов double, регистры и 16 КБ RAM. Дополнительно восемь сквозных PRINT ERL + 1# / PRINT 1# + ERL с BIOS WebMSX. |
| `4D87–4D99` | [basic-double-operand-transfer.mjs](../src/rom/basic-double-operand-transfer.mjs) | 64 случая WebMSX: сохранение операнда, выбор типа, регистры и 16 КБ RAM. |
| `4DA4–4DB7` | [basic-mixed-operand-setup.mjs](../src/rom/basic-mixed-operand-setup.mjs) | 80 случаев WebMSX: сохранение и преобразование операндов, регистры и 16 КБ RAM; проверка до вызываемых процедур. |
| `4DB8–4DC6` | [basic-division-operand-setup.mjs](../src/rom/basic-division-operand-setup.mjs) | 80 случаев WebMSX: подготовка операндов деления, регистры и 16 КБ RAM; проверка до вызываемых процедур. |
| `2EB1–2EBD` | [basic-numeric-conversion-bridge.mjs](../src/rom/basic-numeric-conversion-bridge.mjs) | 240 случаев WebMSX: помещение DAC в стек, копирование и выбор преобразования типов; регистры и 16 КБ RAM. |
| `4F78–4F90, 4F97–4F9A, 4FA1–4FA4, 4FAB–4FB2` | [basic-logical-operation-dispatch.mjs](../src/rom/basic-logical-operation-dispatch.mjs) | 160 случаев WebMSX: выбор логических операций и преобразования, регистры и 16 КБ RAM. Ядра соединены; PRINT ERL AND/OR/XOR/EQV/IMP 1 проверен в 20 сквозных случаях. |
| `4CFD–4D07` | [basic-logical-operand-setup.mjs](../src/rom/basic-logical-operand-setup.mjs) | 60 случаев WebMSX: подготовка логического операнда; четыре сквозных PRINT ERL AND 1 с BIOS. |
| `4F63–4F77` | [basic-logical-not.mjs](../src/rom/basic-logical-not.mjs) | 80 случаев WebMSX: NOT, стек и регистры; четыре сквозных PRINT NOT ERL с BIOS. |
| `4F57–4F62, 2E9A–2EA0` | [basic-comparison-result.mjs](../src/rom/basic-comparison-result.mjs), [basic-comparison-integer.mjs](../src/rom/basic-comparison-integer.mjs) | 320 и 160 случаев WebMSX: преобразование сравнения в целое BASIC, регистры и 16 КБ RAM. Сквозная проверка сравнения остаётся. |
| `4CE4–4CFC, 4D08–4D21` | [basic-comparison-operator-scan.mjs](../src/rom/basic-comparison-operator-scan.mjs), [basic-comparison-setup.mjs](../src/rom/basic-comparison-setup.mjs) | 140 и 60 случаев WebMSX: разбор сравнений, подготовка типов, регистры и 16 КБ RAM. 24 сквозных PRINT ERL со сравнениями <, =, >, <=, >=, <> совпали с WebMSX. |
| `2F21–2F4C` | [basic-single-compare.mjs](../src/rom/basic-single-compare.mjs) | 384 случая WebMSX: сравнение single по знаку и значению, регистры и 16 КБ RAM. |
| `2F4D–2F5B` | [basic-integer-compare.mjs](../src/rom/basic-integer-compare.mjs) | 200 случаев WebMSX: сравнение знаковых целых и границ; четыре сквозных PRINT целого сравнения. |
| `2F5C–2F89` | [basic-double-compare.mjs](../src/rom/basic-double-compare.mjs) | 384 + 384 случая WebMSX: сравнение double и обработка знака; восемь сквозных сравнений ERL с 1#. |
| `4FC1–4FCE` | [basic-unsigned-difference.mjs](../src/rom/basic-unsigned-difference.mjs), [basic-output-position.mjs](../src/rom/basic-output-position.mjs) | 200 и 56 случаев WebMSX: разность слов и позиции POS/LPOS; шесть сквозных PRINT POS/LPOS с BIOS. |
| `541C–5427, 5429–5438` | [basic-peek-poke.mjs](../src/rom/basic-peek-poke.mjs) | 144 случая WebMSX: PEEK/POKE и подготовка адреса, регистры и 16 КБ RAM. $5428 — параметр проверки запятой; шесть сквозных POKE с целым адресом и значением сверены с WebMSX. |
| `5439–5467` | [basic-address-conversion.mjs](../src/rom/basic-address-conversion.mjs) | 150 случаев WebMSX: границы адресов и переходы; четыре сквозных PRINT PEEK с целым адресом. Дополнительно 28 сквозных преобразований адресов single/double, включая 32767, 32768, 65535 и переполнение 65536; PRINT PEEK(1#) проверен сквозным тестом. |
| `2FBD–2FC7` | [basic-double-to-single.mjs](../src/rom/basic-double-to-single.mjs) | 200 случаев WebMSX: подготовка округления double в single; сквозной PRINT PEEK(1#). |
| `4FF4–5006, 500E–5012, 5014–501C` | [basic-usr-number.mjs](../src/rom/basic-usr-number.mjs), [basic-def-usr.mjs](../src/rom/basic-def-usr.mjs) | 64 + 64 случая WebMSX: выбор номера USR и назначение адреса, регистры и 16 КБ RAM. $5013 — параметр проверки знака =; 33 сквозных DEF USR / DEF USR0–9 проверены с WebMSX. |
| `501D–5023` | [basic-def-dispatch.mjs](../src/rom/basic-def-dispatch.mjs) | 512 случаев WebMSX: выбор DEF USR или DEF FN; сквозной DEF USR проверен отдельно. |
| `4FD5–4FF3` | [basic-usr-call.mjs](../src/rom/basic-usr-call.mjs) | 80 случаев WebMSX: подготовка вызова пользовательской процедуры и очистки строки, регистры и 16 КБ RAM. Выполнение машинного кода остаётся границей. |
| `5024–503C, 503E–503F` | [basic-def-fn.mjs](../src/rom/basic-def-fn.mjs) | 120 случаев WebMSX: сохранение DEF FN и разбор параметров; дополнительно три сквозных случая в программе до $485B и три ошибки прямого режима. $503D — параметр проверки запятой. |
| `5040–5063, 5065–5068` | [basic-fn-call-start.mjs](../src/rom/basic-fn-call-start.mjs) | 128 случаев WebMSX: поиск определения FN и подготовка аргументов; $5064 — параметр проверки скобки. Четыре вызова FNA(X)=X, четыре FNA(X,Y)=X+Y и три строковых FNA$(X$)=X$ проверены с WebMSX; другие сценарии требуют проверки. |
| `5069–509F, 50A1–50A5, 50A7–50A8` | [basic-fn-call-arguments.mjs](../src/rom/basic-fn-call-arguments.mjs) | 160 случаев WebMSX: параметры FN, проверка типов и стек до вызываемых процедур; $50A0/$50A6 — параметры проверки запятой. |
| `50A9–50E8` | [basic-fn-parameter-bind.mjs](../src/rom/basic-fn-parameter-bind.mjs) | 240 случаев WebMSX: установка параметров FN, стек и проверка размера до вызываемых процедур. |
| `50E9–50F1, 50F3–513E` | [basic-fn-call-frame.mjs](../src/rom/basic-fn-call-frame.mjs) | 160 случаев WebMSX: кадр вызова FN, сохранение параметров и подготовка выражения; $50F2 — параметр проверки скобки. |
| `513F–5179` | [basic-fn-call-finish.mjs](../src/rom/basic-fn-call-finish.mjs) | 240 случаев WebMSX: проверка результата FN и восстановление кадра, регистры и 16 КБ RAM. Четыре сквозных вызова FNA(X)=X проверены с WebMSX. |
| `4C5F, 4C61` | [basic-parenthesized-expression.mjs](../src/rom/basic-parenthesized-expression.mjs) | 24 случая WebMSX: вход выражения после =; $4C60 — параметр проверки, $4C62–$4C63 используются также альтернативным входом. |
| `3058–305C` | [basic-string-type-check.mjs](../src/rom/basic-string-type-check.mjs) | 512 случаев WebMSX: проверка типа строки; три сквозных строковых FN проверены отдельно. |
| `5229–524C, 526D–5283` | [basic-list-start.mjs](../src/rom/basic-list-start.mjs), [basic-list-output.mjs](../src/rom/basic-list-output.mjs) | 72 + 72 случая отдельных этапов; 230 случаев вывода декодированной строки и перевода строки с тестовыми обработчиками BIOS. 20 сквозных случаев LIST для диапазонов и нескольких строк с токеном END ($81) совпали с WebMSX; OUTDO, ISFLIO и ISCNTC заменены тестовыми обработчиками. |
| `524D–526C` | [basic-list-line.mjs](../src/rom/basic-list-line.mjs) | 140 случаев WebMSX: сравнение номера строки, стек и подготовка вывода; полное перечисление ещё не проверено. |
| `5284–52CD` | [basic-list-decode-text.mjs](../src/rom/basic-list-decode-text.mjs) | 180 случаев WebMSX: текст LIST, кавычки, разделители и переходы к токенам; остальные ветви декодера ещё не перенесены. |
| `371A–3751` | [basic-radix-format.mjs](../src/rom/basic-radix-format.mjs) | 240 случаев WebMSX: вывод двоичного, восьмеричного и шестнадцатеричного числа; входное преобразование DAC остаётся отдельной процедурой. |
| `52CE–52FA` | [basic-list-decode-comment.mjs](../src/rom/basic-list-decode-comment.mjs) | 180 случаев WebMSX: REM, апостроф, восстановление стека и переход к выводу. |
| `530C–5360` | [basic-list-token-start.mjs](../src/rom/basic-list-token-start.mjs), [basic-list-token-lookup.mjs](../src/rom/basic-list-token-lookup.mjs) | 250 + 64 случая WebMSX: определение DATA/REM и поиск ключевых слов в ROM с ограничением буфера. Декодирование текста, ключевых слов и отдельных целых и вещественных чисел проверено одной цепочкой (230 случаев WebMSX); полный LIST ещё не завершён. |
| `5361–537D` | [basic-list-number-start.mjs](../src/rom/basic-list-number-start.mjs) | 90 случаев WebMSX: чтение токена и выбор преобразования числа; сквозной LIST ещё требует завершения. |
| `537E–53E1` | [basic-list-number-output.mjs](../src/rom/basic-list-number-output.mjs) | 180 случаев WebMSX: вывод числа, префиксы, суффиксы и граница буфера. В составе декодера строки проверены целые и отдельные вещественные значения; крайние случаи и полный LIST требуют проверки. |
| `4D79–4D86, 4D9A–4DA3` | [basic-single-operation-dispatch.mjs](../src/rom/basic-single-operation-dispatch.mjs) | 48 случаев WebMSX: выбор операции single, стек, регистры и 16 КБ RAM; само выполнение операции остаётся границей. |
| `4D22–4D5F` | [basic-expression-operation-dispatch.mjs](../src/rom/basic-expression-operation-dispatch.mjs) | 192 случая WebMSX: выбор целой операции или границы преобразования типов. |
| `4EA9–4EB2` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `4EAA–4EB2` | [uppercase.mjs](../src/rom/uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `4F91–4F96` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4F9B–4FA0` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4FA5–4FAA` | [logic-word.mjs](../src/rom/logic-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `4666–46B7, 46BB–46E5` | [get-basic-character.mjs](../src/rom/get-basic-character.mjs) | Два входа, 2048 случаев через WebMSX: регистры, стек и RAM. Нестандартный H_CHRG и перекрытия требуют дополнительных проверок. |
| `469A–469E, 469F–46AD` | [numeric-token-literal.mjs](../src/rom/numeric-token-literal.mjs) | По 1024 случая для двух входов в WebMSX; перекрытие стека с CONLO проверено локально. Диапазон пересекается с $4666/$466A. |
| `46E8–4717` | [numeric-constant-dispatch.mjs](../src/rom/numeric-constant-dispatch.mjs) | 1280 случаев в WebMSX до перехода на $3236/$2F08; выполнение этих вызываемых процедур в проверку не входит. |
| `485B–487A` | [skip-basic-statement.mjs](../src/rom/skip-basic-statement.mjs) | 108 случаев, регистры и RAM в WebMSX. Вход $485A и произвольный H_CHRG пока не проверены. |
| `4AFF–4B0D` | [restore-screen-output.mjs](../src/rom/restore-screen-output.mjs) | 36 случаев WebMSX: регистры и вся RAM при штатном H_FINP; нестандартный хук и перекрытие стека требуют проверки. |
| `475F–479D` | [collect-basic-line-number.mjs](../src/rom/collect-basic-line-number.mjs) | 224 случая WebMSX для четырёх входов: десятичные номера, переполнение, точка и закодированные токены; регистры и вся RAM. Нестандартные хуки и крайние перекрытия не проверены. |
| `4FB3–4FB6` | [equivalence-byte.mjs](../src/rom/equivalence-byte.mjs) | 8192 H/D/F, регистры и RAM. |
| `4FB7–4FC0` | [implication-word.mjs](../src/rom/implication-word.mjs) | 8192 H/D/F и отдельно 2048 L/E, регистры и RAM. |
| `5007–500D` | [usr-table-address.mjs](../src/rom/usr-table-address.mjs) | 156 сочетаний BC/DE/F, регистры и RAM. Полный диапазон BC не проверен. |
| `52FB–5304` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5300–5304` | [flag-tails.mjs](../src/rom/flag-tails.mjs) | 1024 сочетания A/F, изменяемая ячейка, регистры и стек. Полная RAM ещё не сверена. |
| `5305–530B, 5300–5304` | [decode-flags.mjs](../src/rom/decode-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5517–5554` | [basic-line-number-to-pointer.mjs](../src/rom/basic-line-number-to-pointer.mjs) | 160 случаев этапов и 12 сквозных случаев WebMSX: номера строк, поиск и ERROR GOTO 0; сообщение об отсутствующей строке проверено по этапам. |
| `5555–5559, 556A–5582` | [basic-line-pointer-replace.mjs](../src/rom/basic-line-pointer-replace.mjs) | 72 случая отдельных этапов и 9 сквозных случаев WebMSX: замена указателей на номера строк. |
| `345D–34A0` | [basic-number-format-trim.mjs](../src/rom/basic-number-format-trim.mjs) | 144 случая WebMSX: удаление ведущих нулей и оформление числа; вывод номера строки проверен сквозным тестом в 32 случаях. |
| `36DB–3709` | [basic-integer-format-digits.mjs](../src/rom/basic-integer-format-digits.mjs) | 54 случая WebMSX: разложение целого DAC на цифры и разделители; удаление ведущих нулей подключено. |
| `340A–3424, 6677` | [basic-line-number-output.mjs](../src/rom/basic-line-number-output.mjs) | 60 случаев WebMSX: подготовка вывода номера и сообщения; вход $3441 проверен отдельно в 192 случаях. |
| `7367–7373` | [basic-character-output.mjs](../src/rom/basic-character-output.mjs) | 96 случаев WebMSX: вывод символа и обработка перевода строки до BIOS. |
| `5583–558B` | [store-token.mjs](../src/rom/store-token.mjs) | Часть 2048 случаев совместного теста с $5597, регистры, стек и RAM. |
| `5597–55A6` | [value-type.mjs](../src/rom/value-type.mjs) | Часть 2048 случаев совместного теста с $5583, все флаги WebMSX, регистры и RAM. Физические варианты Z80 для F3/F5 не проверены. |
| `55A3–55A6` | [value-type.mjs](../src/rom/value-type.mjs) | 1024 случая, A/F, регистры и RAM. |
| `55A7–55DA` | [basic-call-name.mjs](../src/rom/basic-call-name.mjs) | 96 случаев WebMSX: имя CALL, разделители, ограничение 15 символов и поиск обработчика расширения; подготовка внешнего вызова подключена; адресация и подготовка чтения подключены; BIOS остаётся границей. |
| `55DB–55F7` | [basic-call-handler.mjs](../src/rom/basic-call-handler.mjs) | 60 случаев этапов и 96 сквозных случаев WebMSX: имя, слот, регистры IX/IY, принятие и отказ; RDSLT/CALSLT заменены тестовыми обработчиками. |
| `55F8–561C` | [basic-device-name.mjs](../src/rom/basic-device-name.mjs) | 56 случаев WebMSX: длина и регистр имени, поиск слота устройства. |
| `561D–5649` | [basic-device-handler.mjs](../src/rom/basic-device-handler.mjs) | 336 случаев этапов и 80 сквозных случаев WebMSX: поиск устройства, допустимый код и отказ; BIOS заменён тестовыми обработчиками. |
| `564A–566B` | [basic-device-operation.mjs](../src/rom/basic-device-operation.mjs) | 252 случая WebMSX: маршрутизация операции и регистры, до BIOS CALSLT. |
| `566C–569E, 67D0–67D2` | [basic-music-start.mjs](../src/rom/basic-music-start.mjs), [basic-string-free-checked.mjs](../src/rom/basic-string-free-checked.mjs) | 120 + 20 случаев этапов и 32 связанных случая WebMSX: тип и дескриптор музыкальной строки, пустая строка и ошибка типа. |
| `569F–56E7` | [basic-music-dispatch.mjs](../src/rom/basic-music-dispatch.mjs) | 280 случаев этапов и 24 связанных случая WebMSX: поиск музыкальной команды и разбор параметра до вызова обработчика. |
| `56E8–5718` | [basic-music-character.mjs](../src/rom/basic-music-character.mjs) | 96 случаев WebMSX: чтение и возврат символа музыкальной строки, пробелы и регистр; синтез звука ещё не подключён. |
| `5719–5759, 5795–579B` | [basic-music-number.mjs](../src/rom/basic-music-number.mjs), [basic-music-negate.mjs](../src/rom/basic-music-negate.mjs) | 400 + 80 случаев этапов и 32 сквозных случая WebMSX: числовые параметры, знак, разделители и переполнение. |
| `575A–5794` | [basic-music-variable.mjs](../src/rom/basic-music-variable.mjs) | 104 случая этапов и 20 сквозных случаев WebMSX: имя переменной и ошибка имени до поиска значения. |
| `579C–57E4` | [basic-graphics-coordinates.mjs](../src/rom/basic-graphics-coordinates.mjs) | 360 случаев этапов и 16 сквозных случаев WebMSX: абсолютные координаты, STEP, выражения и сохранение позиции. |
| `57E5–5802` | [basic-graphics-pset.mjs](../src/rom/basic-graphics-pset.mjs) | 96 случаев этапов и 80 сквозных случаев WebMSX: PSET/PRESET до тестовых видеовызовов BIOS. |
| `5803–584C` | [basic-graphics-point.mjs](../src/rom/basic-graphics-point.mjs) | 120 случаев этапов и 40 сквозных случаев WebMSX: POINT, границы экрана и сохранение позиции; видеовызовы заменены тестовыми ответами. |
| `584D–5870, 59BC–59C4` | [basic-graphics-colour.mjs](../src/rom/basic-graphics-colour.mjs) | 192 случая WebMSX: режим экрана, выбор цвета и граница SETATR. |
| `7E1A–7E29` | [basic-expansion-slot-read.mjs](../src/rom/basic-expansion-slot-read.mjs) | 48 случаев WebMSX: подготовка RDSLT и обработка байта; BIOS остаётся внешней границей. |
| `7E2A–7E4A` | [basic-expansion-slot-address.mjs](../src/rom/basic-expansion-slot-address.mjs) | 112 случаев WebMSX: номер и страница слота, в том числе расширенные слоты. 48 сквозных CALL проверены до RDSLT. |
| `5871–587A, 5883–588D, 5898–589A` | [basic-graphics-difference.mjs](../src/rom/basic-graphics-difference.mjs) | 375 случаев WebMSX: разница координат, знак и подготовка обмена координат. |
| `58A7–58C0` | [basic-graphics-line-start.mjs](../src/rom/basic-graphics-line-start.mjs) | 96 случаев этапов и 12 связанных случаев WebMSX: координаты, цвет и выбор LINE/B/BF; рисование пока не перенесено. |
| `587B–5882` | [negate-hl.mjs](../src/rom/negate-hl.mjs) | 6144 комбинации HL/F, регистры и RAM. Недокументированные флаги физических Z80 могут отличаться. |
| `588E–5897` | [exchange-graphics-y.mjs](../src/rom/exchange-graphics-y.mjs) | 120 сочетаний DE/GYPOS/F, регистры и RAM. Перекрытие стека с GYPOS проверено локально. |
| `589B–58A6` | [exchange-graphics-x.mjs](../src/rom/exchange-graphics-x.mjs) | 120 сочетаний BC/GXPOS/F, регистры и RAM. Перекрытие стека с GXPOS проверено локально. |
| `59B4–59BB` | [shift-de-right.mjs](../src/rom/shift-de-right.mjs) | 6144 комбинации D/E/F, регистры и RAM. Для E проверены 6 значений. |
| `5E3D–5E41` | [flag-tails.mjs](../src/rom/flag-tails.mjs) | 1024 сочетания A/F, изменяемая ячейка, регистры и стек. Полная RAM ещё не сверена. |
| `5E42–5E45, 5E48–5E4D` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5E46–5E4D` | [draw-flags.mjs](../src/rom/draw-flags.mjs) | 1024 случая, регистры и изменяемая ячейка. Полная RAM ещё не сверена. |
| `5E48–5E4D` | [flag-tails.mjs](../src/rom/flag-tails.mjs) | 1024 сочетания A/F, изменяемая ячейка, регистры и стек. Полная RAM ещё не сверена. |
| `60AD–60B0` | [restore-temp2.mjs](../src/rom/restore-temp2.mjs) | 20 вариантов TEMP2/F, регистры и RAM. Полный диапазон указателя ещё не исчерпан. |
| `62F0–631A` | [reset-basic-stack.mjs](../src/rom/reset-basic-stack.mjs) | 108 случаев WebMSX: регистры и вся RAM при штатных хуках. При печати сверено до BIOS LPTOUT; продолжение цепочки после BIOS проверено локально. |
| `63DE–63E2` | [data-pointer.mjs](../src/rom/data-pointer.mjs) | 20 сочетаний памяти/F. Значения HL/DE фиксированы. |
| `636E–6388` | [clear-trap-variables.mjs](../src/rom/clear-trap-variables.mjs) | 20 сочетаний A/F, регистры и изменения RAM в WebMSX; начальное содержимое таблиц не варьировалось. |
| `63A6–63A7` | [pop-hl-return.mjs](../src/rom/pop-hl-return.mjs) | Общий прогон четырёх входов: 4096 сочетаний слова стека/F, регистры и RAM. Переполнение SP сравнено частично. |
| `6438–643D` | [trace-on.mjs](../src/rom/trace-on.mjs) | 20 случаев, регистры и RAM. |
| `6439–643D` | [trace-off.mjs](../src/rom/trace-off.mjs) | 20 случаев, регистры и RAM. |
| `64A7–64AE` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `64A8–64AE` | [is-uppercase.mjs](../src/rom/is-uppercase.mjs) | Все 256 байтов × 4 варианта F, регистры и RAM. |
| `662A–6634` | [temporary-string-descriptor.mjs](../src/rom/temporary-string-descriptor.mjs) | 20 сочетаний A/F, регистры и записи RAM. Указатель DE и SP фиксированы; перекрытия проверены локально. |
| `6635–6653` | [analyze-basic-string.mjs](../src/rom/analyze-basic-string.mjs) | 96 случаев WebMSX: четыре входа, разные разделители и строки длиннее 255 байтов; регистры и RAM до $6654. Нестандартный H_CHRG и крайние перекрытия ещё не проверены. |
| `6654–6676` | [push-string-descriptor.mjs](../src/rom/push-string-descriptor.mjs) | 48 случаев WebMSX: два входа, в том числе переполнение области дескрипторов; регистры и RAM до возврата или ошибки. Проверены не все адреса и перекрытия. |
| `6678–667A` | [prepare-basic-message.mjs](../src/rom/prepare-basic-message.mjs) | 24 случая WebMSX для цепочки $6678 → $6635 → $6654, регистры и RAM до вывода или ошибки. |
| `667B–6680` | [setup-basic-string-output.mjs](../src/rom/setup-basic-string-output.mjs) | 16 случаев WebMSX: освобождение дескриптора и подготовка регистров до $6681, регистры и вся RAM. |
| `66A7–66A8` | [pop-af-return.mjs](../src/rom/pop-af-return.mjs) | 1024 сочетания слова стека/F, регистры и RAM. Переполнение SP сверено локально. |
| `6681–668D` | [basic-string-output.mjs](../src/rom/basic-string-output.mjs) | 240 случаев WebMSX: регистры и вся RAM. Остановка перед OUTDO, сбросом позиции или возвратом вызывающему коду. |
| `67D3–67FE` | [free-basic-string.mjs](../src/rom/free-basic-string.mjs) | 64 случая WebMSX: четыре входа, временный/постоянный дескриптор и разные указатели FRETOP; штатный H_FRET, регистры и вся RAM. Крайние перекрытия и нестандартный хук не проверены. |
| `67EC–67ED` | [pop-hl-return.mjs](../src/rom/pop-hl-return.mjs) | Общий прогон четырёх входов: 4096 сочетаний слова стека/F, регистры и RAM. Переполнение SP сравнено частично. |
| `68E6–68EA` | [string-argument-stack.mjs](../src/rom/string-argument-stack.mjs) | 1024 сочетания стека/F, регистры и RAM. Адрес возврата фиксирован; переполнение SP проверено локально. |
| `695D–6965` | [instr-match-return.mjs](../src/rom/instr-match-return.mjs) | 1024 сочетания стека/F, регистры и RAM в WebMSX; H/B/C варьируются совместно. |
| `695A–695C` | [pop-de-clear-return.mjs](../src/rom/pop-de-clear-return.mjs) | 1024 сочетания слова стека/F, регистры и RAM. Оборачивание SP сверено локально. |
| `69C3–69DA` | [string-copy-prepare.mjs](../src/rom/string-copy-prepare.mjs) | 144 случая WebMSX: регистры и вся RAM, A и длины варьируются; адреса буферов и стека фиксированы. |
| `69DB–69E3` | [string-copy-loop.mjs](../src/rom/string-copy-loop.mjs) | 56 случаев через WebMSX, включая перекрывающиеся буферы; адресное переполнение проверено локально. |
| `6A6D–6A95, 6A99–6A9D` | [file-channel.mjs](../src/rom/file-channel.mjs) | 96 случаев WebMSX: регистры и вся RAM. Ошибка $6E7D и дисковый хук $FE4E — границы проверки; адреса таблиц фиксированы. |
| `6A96–6A98, 6AB6` | [file-channel-hook-return.mjs](../src/rom/file-channel-hook-return.mjs) | 40 случаев WebMSX: регистры и вся RAM после возврата хука; сами хуки не выполняются. |
| `6AAA–6AB5` | [redirect-file-channel.mjs](../src/rom/redirect-file-channel.mjs) | 96 случаев WebMSX: регистры и вся RAM. Остановка перед H_SETF/H_GETP и обработчиками ошибок; продолжение после возврата реализовано отдельно. |
| `6B24–6B3A, 6B41–6B45, 6B4A–6B5A, 6D7B–6D82` | [close-basic-channel.mjs](../src/rom/close-basic-channel.mjs) | 96 случаев WebMSX: закрытый/открытый канал, загрузка и неверный номер; регистры и вся RAM. Дисковые хуки и диспетчер устройства — границы; $6B3B–$6B3D отдельно не достигнут. |
| `6CF3–6CF4` | [pop-hl-return.mjs](../src/rom/pop-hl-return.mjs) | Общий прогон четырёх входов: 4096 сочетаний слова стека/F, регистры и RAM. Переполнение SP сравнено частично. |
| `6CF5–6CFA` | [channel-fill.mjs](../src/rom/channel-fill.mjs) | 20 сочетаний A/F, регистры и RAM. B/HL фиксированы. |
| `6CF6–6CFA` | [channel-fill.mjs](../src/rom/channel-fill.mjs) | 20 сочетаний A/F, регистры и RAM. B/HL фиксированы; B=0 проверено локально. |
| `6CFB–6D02` | [channel-position.mjs](../src/rom/channel-position.mjs) | 36 случаев, включая переполнение и половинный перенос, регистры и RAM. |
| `6D79–6D7A` | [channel-byte.mjs](../src/rom/channel-byte.mjs) | 256 байтов × 4 варианта F, регистры и RAM. |
| `6E6B–6E91` | [file-error-dispatch.mjs](../src/rom/file-error-dispatch.mjs) | 200 случаев WebMSX для десяти входов, регистры и вся RAM. Остановка перед общим обработчиком ошибки $406F. |
| `7300–7303` | [restore-output-registers.mjs](../src/rom/restore-output-registers.mjs) | 1024 сочетания значений стека/F, регистры и RAM. Полные комбинации трёх слов не исчерпаны. |
| `7304–7311, 731C–731E` | [end-printer-output.mjs](../src/rom/end-printer-output.mjs) | 60 случаев WebMSX: регистры и вся RAM. При непустой строке остановка перед BIOS LPTOUT; продолжение реализовано отдельно. |
| `7312–731B, 731F–7322` | [end-printer-output-resume.mjs](../src/rom/end-printer-output-resume.mjs) | 36 случаев WebMSX: регистры и вся RAM. Остановка перед BIOS LPTOUT либо обработчиком ошибки $73B2; адрес стека фиксирован. |
| `7331–7346` | [reset-basic-output-position.mjs](../src/rom/reset-basic-output-position.mjs) | 40 случаев WebMSX для входа и продолжения после BIOS ISFLIO; регистры и вся RAM. |
| `7343–7346` | [tty-position.mjs](../src/rom/tty-position.mjs) | 20 сочетаний A/F, регистры и RAM. |
| `7391–7396` | [finish-console-input.mjs](../src/rom/finish-console-input.mjs) | 20 сочетаний байта/F, регистры и RAM. HL фиксирован. |
| `7500–7501` | [pop-hl-return.mjs](../src/rom/pop-hl-return.mjs) | Общий прогон четырёх входов: 4096 сочетаний слова стека/F, регистры и RAM. Переполнение SP сравнено частично. |
| `7830–7832` | [parse-option-returns.mjs](../src/rom/parse-option-returns.mjs) | 1024 сочетания стека/F, регистры и RAM. Недокументированные флаги физических Z80 могут отличаться. |
| `7833–7837` | [parse-option-returns.mjs](../src/rom/parse-option-returns.mjs) | 1024 сочетания стека/F, регистры и RAM. Все слова стека не исчерпаны. |
| `7D71–7D74` | [ram-search-next-page.mjs](../src/rom/ram-search-next-page.mjs) | 256 значений H × 4 варианта F, регистры и RAM. |
| `7FB7–7FBD` | [empty-device-name.mjs](../src/rom/empty-device-name.mjs) | 1024 сочетания A/F, регистры и RAM. B в эталонной проверке фиксирован. |

## Исследование диапазонов

Ниже отмечены завершённые **индексы исследования**, а не полный разбор каждого адреса или перенос кода. Карты составлены по листингу; границы и контракты требуют подтверждения.

| Диапазон ROM | Результат | Осталось |
|---|---|---|
| `4000–4FFF` | [Индекс меток и входов](research/4000-4fff.md), [вызовы](research/4000-4fff-calls.md), [память](research/4000-4fff-memory.md) составлены. | Уточнить границы, косвенные вызовы и контракты. |
| `5000–5FFF` | [Индекс меток и входов](research/5000-5fff.md), [вызовы](research/5000-5fff-calls.md), [память](research/5000-5fff-memory.md) составлены. | Уточнить границы, косвенные вызовы и контракты. |
| `6000–6FFF` | [Индекс меток и входов](research/6000-6fff.md), [вызовы](research/6000-6fff-calls.md), [память](research/6000-6fff-memory.md) составлены. | Уточнить границы, косвенные вызовы и контракты. |
| `7000–7FFF` | [Индекс меток и входов](research/7000-7fff.md), [вызовы](research/7000-7fff-calls.md), [память](research/7000-7fff-memory.md) составлены. | Уточнить границы, косвенные вызовы и контракты. |
| `392E–3FFF` | [Таблицы](research/392e-3fff.md), [слова и обработчики](research/3444-keyword-handlers.md); [17 проб токенизатора](research/3443-tokenizer-42b2.md). | Семантика вычислителя и токенизатора проверена частично. |
| `268C–392D` | [Обзор математики и строк](research/3435-3446-observations.md), [нулевые значения](research/3446-double-sub-zero.md), [чтение дескриптора](research/3446-string-descriptor.md). | Остальные ветви и форматы чисел исследованы частично. |

Эталон и запуск BASIC подтверждены в [исследовании PAL ROM](research/3435-reference.md). WebMSX отличается от локального PAL ROM на 21 байт BIOS; при точечных сверках проверяются байты соответствующего участка.
