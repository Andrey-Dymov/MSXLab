# MSX BASIC 1.0 на JavaScript — план реализации

[Техническое задание и обязательные границы реализации](SPEC.md).

[Проект MSX BASIC в OpenProject](http://localhost:8080/projects/msx-basic/work_packages) · [Родительская карточка #3424](http://localhost:8080/work_packages/3424)

## Цель и границы

Нативный JavaScript-интерпретатор MSX BASIC 1.0 для браузера с возможностью подключения к MSX Lab. Изучаем поведение оригинальных процедур Z80, включая связанные функции и таблицы ниже $4000, затем реализуем эквивалентные функции на JavaScript. Для каждой процедуры сохраняем адрес ROM, назначение, контракт, зависимости, имя реализации и результат сравнительной проверки. Математические примитивы реализуем на JavaScript с правилами числовой точности, форматирования и ошибок MSX.

Обязательный принцип реализации — перенос каждой относящейся к BASIC процедуры по её коду в ROM с сохранением контракта, взаимодействий и наблюдаемого поведения. Процедура считается перенесённой только после привязки к адресу, проверки входов и выходов, побочных эффектов и сравнительного теста с оригиналом. Арифметические примитивы допускается выполнять средствами JavaScript с соблюдением числовых правил MSX. Видеопроцессор, звуковой процессор и аппаратные сервисы реализуются за определёнными границами устройств. Временный демонстрационный разборщик `src/basic.mjs` не является переносом процедур ROM и не входит в зачёт готовности интерпретатора.

Базовый профиль — MSX1 PAL. WebMSX с той же версией ROM служит эталоном при проверках. В реестре будут отдельно отмечены подтверждённые возможности, обнаруженные расхождения и непокрытые операции. Для произвольного машинного кода, USR и аппаратных портов предусмотрен отдельный адаптер. Disk BASIC выделен в независимую подсистему.

## Каталог и архитектура

Каталог движка — `MSXLab/engines/msx-basic/`. Исходники будут независимыми ES-модулями. Эталонный WebMSX и ROM остаются в имеющихся локальных каталогах.

| Планируемый путь | Назначение |
|---|---|
| `src/core/` | Состояние BASIC, память, хранилище программы, диспетчер и управление выполнением |
| `src/language/` | Токенизация, разбор выражений, типы, арифметика, строки и команды |
| `src/devices/vdp/` | VRAM, регистры, таблицы символов, SCREEN 0–3, спрайты |
| `src/devices/psg/` | Три тона, шум, микшер, огибающая, регистры, звук |
| `src/devices/input/`, `src/devices/clock/` | Клавиатура, джойстики, виртуальное время и события |
| `src/io/` | Файлы, носители, расширения и адаптер машинного кода |
| `src/browser/` | Консоль, Canvas и Web Audio, локальное хранилище |
| `src/adapters/` | Взаимодействие с MSX Lab и эталонной средой |
| `tests/` | Модульные, дифференциальные и сквозные проверки |
| `docs/` | Реестр процедур ROM, контракты, матрица совместимости и результаты исследования |

Пути описывают предполагаемые границы зон разработки. Конкретный интерфейс утверждается в A04. Группы могут иметь несколько независимых исполнителей, работающих в своих зонах после фиксации общих интерфейсов. OpenProject хранит актуальные статусы, зависимости и результаты приёмки.

## Исходные материалы

- [Аннотированный BIOS](https://github.com/apoloval/msx-system/blob/master/base/1.0/bios.asm).
- [Аннотированный BASIC — нижняя часть](https://github.com/apoloval/msx-system/blob/master/base/1.0/basic1.asm).
- [Аннотированный BASIC — таблицы и основная часть](https://github.com/apoloval/msx-system/blob/master/base/1.0/basic2.asm).
- Локальная поставка WebMSX 6.0.8 — `MSXLab/engines/webmsx-6.0.8/`.
- Локальный MSX1 PAL BIOS — `/Users/smokebook13/Documents/Development/MSXStudio/wmsx/src/runtime/sysroms/files/MSX1_PAL.bios`. Версию и хеш фиксирует A01.
- Справочные материалы MSX — `MSXLab/docs/reference/` (локальная ссылка на MSXProjects).

## Порядок работ

Сначала независимо выполняются A01 (эталон) и A04 (модульная архитектура). После них можно параллельно изучать четыре части ROM, строить адаптер WebMSX, файловое хранилище и браузерную оболочку. Следующие задачи запускаются, как только закрыты их конкретные предшественники. Модель VDP, модель PSG, виртуальное время, математика и часть ядра BASIC имеют независимые ветви.

На этапе исследования список процедур уточняется по реальным адресам ROM. Перед пакетной реализацией крупные карточки при необходимости разбиваются на короткие проверяемые задачи по отдельным процедурам и командам. Приёмка каждой группы включает запуск одинаковых проб на WebMSX и новом движке. Неподтверждённое поведение сохраняется в матрице совместимости.

Обязательные требования к каждой карточке уточнены в OpenProject ссылкой на SPEC.md. A02 и A07 ведут полный реестр адресов, контрактов, вызовов, состояний, ошибок, аналогов и результатов проверок. B03 и B04 также ждут завершения A03, определяющей границу BASIC и BIOS. J05 требует полного покрытия относящихся к BASIC процедур, а незавершённые участки остаются открытыми.

## Задачи и зависимости

### A. Эталон MSX1 и фундамент ([#3425](http://localhost:8080/work_packages/3425))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [A01](http://localhost:8080/work_packages/3435) | Зафиксировать ROM и конфигурацию эталона | — | Записаны SHA-1 PAL BIOS, регион, частота, версия WebMSX. проверена загрузка BASIC. |
| [A02](http://localhost:8080/work_packages/3438) | Свести реестр процедур и таблиц ROM | [A08](http://localhost:8080/work_packages/3443), [A09](http://localhost:8080/work_packages/3444), [A10](http://localhost:8080/work_packages/3446), [A11](http://localhost:8080/work_packages/3445) | Объединены адреса, имена, типы, входы, выходы, зависимости. выявлены пропуски и пересечения. |
| [A03](http://localhost:8080/work_packages/3439) | Определить границы BASIC, BIOS и устройств | [A02](http://localhost:8080/work_packages/3438) | Каждый известный внешний вызов классифицирован, указан контракт и поведение, включая неизвестные участки. |
| [A04](http://localhost:8080/work_packages/3436) | Подготовить структуру JS-пакета и интерфейсы устройств | — | Независимый ES-модуль с интерфейсом среды и заглушками RAM/VDP/PSG/ввода. импортируется без браузера. |
| [A05](http://localhost:8080/work_packages/3440) | Создать адаптер эталона WebMSX | [A01](http://localhost:8080/work_packages/3435) | Автоматизированные запуск программы, клавиши и чтение текста, RAM, VRAM, регистров. фиксируется исходное состояние. |
| [A06](http://localhost:8080/work_packages/3437) | Создать дифференциальный тестовый стенд | [A04](http://localhost:8080/work_packages/3436), [A05](http://localhost:8080/work_packages/3440) | Одинаковый тест выполняется двумя движками. различия текста, ошибок, памяти и событий выводятся в отчёт. |
| [A07](http://localhost:8080/work_packages/3441) | Вести матрицу процедур, команд и подтверждённой совместимости | [A02](http://localhost:8080/work_packages/3438), [A06](http://localhost:8080/work_packages/3437) | Каждой записи сопоставляется карточка и тест, учёт статуса завершения проверяем. |
| [A08](http://localhost:8080/work_packages/3443) | Инвентаризировать ядро BASIC $4000–$7FFF | [A01](http://localhost:8080/work_packages/3435) | Карта точек входа, обработчиков команд, выражений и переходов привязана к ROM. |
| [A09](http://localhost:8080/work_packages/3444) | Инвентаризировать таблицы и диспетчер BASIC ниже $4000 | [A01](http://localhost:8080/work_packages/3435) | Адреса таблиц операторов, функций, токенов, сообщений и ссылок в ядро найдены. |
| [A10](http://localhost:8080/work_packages/3446) | Инвентаризировать математические и строковые процедуры ниже $4000 | [A01](http://localhost:8080/work_packages/3435) | Найдены используемые операции, форматы чисел и строк, вспомогательные контракты. |
| [A11](http://localhost:8080/work_packages/3445) | Инвентаризировать BIOS-вызовы BASIC и работу с устройствами | [A01](http://localhost:8080/work_packages/3435) | Граф вызовов BASIC к BIOS, VDP, PSG, клавиатуре и таймерам с адресами и побочными эффектами. |
| [A12](http://localhost:8080/work_packages/3709) | Реализовать холодную инициализацию MSX BASIC | [A03](http://localhost:8080/work_packages/3439), [A04](http://localhost:8080/work_packages/3436) | Связать существующие этапы запуска; проверить RAM, слоты, системные переменные, экран и расширения на эталоне, явно зафиксировать неподдержанное. |

### B. Память, значения и вычисления ([#3431](http://localhost:8080/work_packages/3431))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [B01](http://localhost:8080/work_packages/3442) | Реализовать адресное пространство и системные переменные | [A03](http://localhost:8080/work_packages/3439), [A04](http://localhost:8080/work_packages/3436) | Чтение/запись памяти MSX1, области ROM/RAM и начальные системные переменные совпадают на выбранных пробах. |
| [B02](http://localhost:8080/work_packages/3447) | Реализовать хранение скалярных значений и имён | [B01](http://localhost:8080/work_packages/3442) | Имена, суффиксы типов, DEFINT/DEFSNG/DEFDBL/DEFSTR и значения по умолчанию совпадают с эталоном. |
| [B03](http://localhost:8080/work_packages/3448) | Реализовать 16-битные целые и логические операции | [A06](http://localhost:8080/work_packages/3437), [A03](http://localhost:8080/work_packages/3439) | Граничные значения, AND/OR/XOR/NOT и переполнение проходят сравнение. |
| [B04](http://localhost:8080/work_packages/3450) | Реализовать одинарную и двойную точность | [A06](http://localhost:8080/work_packages/3437), [A03](http://localhost:8080/work_packages/3439) | Вектор чисел, округление, переполнение, деление на ноль и преобразования типов сопоставлены с MSX. |
| [B05](http://localhost:8080/work_packages/3449) | Реализовать арифметические и математические функции | [B03](http://localhost:8080/work_packages/3448), [B04](http://localhost:8080/work_packages/3450) | Операции + − * / \\ MOD ^, ABS, SGN, INT, FIX, SQR, LOG, EXP, SIN/COS/TAN/ATN проверены на эталоне. |
| [B06](http://localhost:8080/work_packages/3452) | Реализовать RND и случайные последовательности | [B04](http://localhost:8080/work_packages/3450) | RND с положительными, нулевыми и отрицательными аргументами проверяется по закреплённым исходным состояниям. |
| [B07](http://localhost:8080/work_packages/3451) | Реализовать строки MSX и символьные функции | [B02](http://localhost:8080/work_packages/3447) | Байтовая кодировка, ASC/CHR$, LEN, LEFT$/RIGHT$/MID$, INSTR, STRING$/SPACE$ и крайние случаи проверены. |
| [B08](http://localhost:8080/work_packages/3453) | Реализовать преобразования и числовое форматирование | [B03](http://localhost:8080/work_packages/3448), [B04](http://localhost:8080/work_packages/3450), [B07](http://localhost:8080/work_packages/3451) | VAL, STR$, HEX$, OCT$, BIN$, CINT/CSNG/CDBL и формат чисел совпадают с эталоном. |
| [B09](http://localhost:8080/work_packages/3454) | Реализовать массивы и DIM | [B02](http://localhost:8080/work_packages/3447), [B03](http://localhost:8080/work_packages/3448) | DIM, DEFAULT dimensions, индексация, ошибки и ERASE при наличии в ROM сопоставлены. |
| [B10](http://localhost:8080/work_packages/3455) | Реализовать выделение памяти, FRE и ограничения | [B01](http://localhost:8080/work_packages/3442), [B02](http://localhost:8080/work_packages/3447), [B07](http://localhost:8080/work_packages/3451), [B09](http://localhost:8080/work_packages/3454) | FRE и сброс, границы строк и переменных, переполнение памяти проверены на реальных программах. |

### C. Редактор, строки программы и синтаксис ([#3428](http://localhost:8080/work_packages/3428))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [C01](http://localhost:8080/work_packages/3458) | Воссоздать таблицы токенов, команд и функций | [A02](http://localhost:8080/work_packages/3438) | Таблицы ROM сверены по байтам, узнаются все токены BASIC 1.0. |
| [C02](http://localhost:8080/work_packages/3457) | Реализовать токенизацию строки BASIC | [C01](http://localhost:8080/work_packages/3458), [B08](http://localhost:8080/work_packages/3453) | Ключевые слова, константы, строки, REM, DATA, пробелы, двоеточия соответствуют токенизированным BAS. |
| [C03](http://localhost:8080/work_packages/3456) | Реализовать обратное декодирование токенов и LIST | [C01](http://localhost:8080/work_packages/3458), [C02](http://localhost:8080/work_packages/3457) | Текст LIST совпадает для проверочных программ, включая нестандартные интервалы и числовые литералы. |
| [C04](http://localhost:8080/work_packages/3459) | Реализовать хранилище нумерованных строк | [B01](http://localhost:8080/work_packages/3442), [C02](http://localhost:8080/work_packages/3457) | Добавление, замена, удаление, сортировка, NEW, DELETE и диапазоны проверены по состоянию программы. |
| [C05](http://localhost:8080/work_packages/3464) | Реализовать курсор и редактор строки | [A04](http://localhost:8080/work_packages/3436), [B07](http://localhost:8080/work_packages/3451) | Клавиши движения, вставки, удаления и Enter проверены на интерактивных сеансах. |
| [C06](http://localhost:8080/work_packages/3463) | Реализовать разбор выражений, приоритетов и скобок | [C02](http://localhost:8080/work_packages/3457), [B05](http://localhost:8080/work_packages/3449), [B07](http://localhost:8080/work_packages/3451), [B08](http://localhost:8080/work_packages/3453), [B09](http://localhost:8080/work_packages/3454) | Вычисление выражений и ошибки совпадают для операндов, функций, строк и логики. |
| [C07](http://localhost:8080/work_packages/3461) | Реализовать разбор присваиваний и аргументов | [C06](http://localhost:8080/work_packages/3463) | LET, присваивания без LET, элементы массивов, последовательности аргументов и синтаксические ошибки проверены. |
| [C08](http://localhost:8080/work_packages/3462) | Реализовать прямой режим и диспетчер команд | [C04](http://localhost:8080/work_packages/3459), [C07](http://localhost:8080/work_packages/3461) | Команды выполняются сразу или из строк, выдаются Ready и штатные ошибки. |

### D. Управление выполнением BASIC ([#3430](http://localhost:8080/work_packages/3430))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [D01](http://localhost:8080/work_packages/3460) | Реализовать RUN и цикл выполнения строк | [C08](http://localhost:8080/work_packages/3462), [B01](http://localhost:8080/work_packages/3442) | Порядок строк и операторов, RUN с номером, NEW и завершение совпадают. |
| [D02](http://localhost:8080/work_packages/3466) | Реализовать GOTO, GOSUB и RETURN | [D01](http://localhost:8080/work_packages/3460) | Вложенные вызовы, стек возврата и отсутствующая строка проверены. |
| [D03](http://localhost:8080/work_packages/3465) | Реализовать IF/THEN/ELSE и ON GOTO/GOSUB | [D02](http://localhost:8080/work_packages/3466), [C06](http://localhost:8080/work_packages/3463) | Условия, ветвления, вложенность, выбор из списка и ошибки соответствуют эталону. |
| [D04](http://localhost:8080/work_packages/3468) | Реализовать FOR/NEXT, STEP и вложенные циклы | [D01](http://localhost:8080/work_packages/3460), [C06](http://localhost:8080/work_packages/3463) | Границы, отрицательный/нулевой шаг, тип переменной и ошибки NEXT проверены. |
| [D05](http://localhost:8080/work_packages/3467) | Реализовать DATA, READ и RESTORE | [D01](http://localhost:8080/work_packages/3460), [C02](http://localhost:8080/work_packages/3457), [B07](http://localhost:8080/work_packages/3451) | Типы данных, пустые поля, повторное чтение и RESTORE совпадают. |
| [D06](http://localhost:8080/work_packages/3470) | Реализовать STOP, CONT, END и прерывание пользователем | [D01](http://localhost:8080/work_packages/3460) | Состояние программы сохраняется и продолжается в тех же местах, что на эталоне. |
| [D07](http://localhost:8080/work_packages/3469) | Реализовать ошибки, ON ERROR, ERR, ERL и RESUME | [D02](http://localhost:8080/work_packages/3466), [D06](http://localhost:8080/work_packages/3470) | Коды ошибок, сообщения, номер строки и восстановление потока проверены. |
| [D08](http://localhost:8080/work_packages/3471) | Реализовать DEF FN, CLEAR, SWAP, LPRINT и прочие основные команды по реестру | [D01](http://localhost:8080/work_packages/3460), [B10](http://localhost:8080/work_packages/3455), [C06](http://localhost:8080/work_packages/3463) | Для каждого подтверждённого ROM-токена есть тест. внешние I/O-эффекты подключены через интерфейс среды. |
| [D09](http://localhost:8080/work_packages/3472) | Подключить PEEK/POKE, INP/OUT и контракт USR | [B01](http://localhost:8080/work_packages/3442), [C06](http://localhost:8080/work_packages/3463), [A03](http://localhost:8080/work_packages/3439) | Доступные RAM/порты проверены, для USR и машинного кода определён проверяемый отдельный адаптер. |

### E. VDP, текст и графика ([#3432](http://localhost:8080/work_packages/3432))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [E01](http://localhost:8080/work_packages/3475) | Реализовать VRAM и регистры VDP MSX1 | [A03](http://localhost:8080/work_packages/3439), [A04](http://localhost:8080/work_packages/3436) | 16 КБ VRAM, адресация, регистры и маски проверены по трассам WebMSX. |
| [E02](http://localhost:8080/work_packages/3476) | Реализовать таблицы и отрисовку SCREEN 0 и 1 | [E01](http://localhost:8080/work_packages/3475) | Размеры 40×24 и 32×24, шрифт, цвета и смещения совпадают по VRAM и кадру. |
| [E03](http://localhost:8080/work_packages/3474) | Реализовать таблицы и отрисовку SCREEN 2 и 3 | [E01](http://localhost:8080/work_packages/3475) | SCREEN 2 256×192 с банками и ограничениями цвета. SCREEN 3 64×48 проверены по пикселям. |
| [E04](http://localhost:8080/work_packages/3473) | Реализовать текстовые операции VDP | [E02](http://localhost:8080/work_packages/3476), [B07](http://localhost:8080/work_packages/3451) | COLOR, LOCATE, CLS, позиция курсора, прокрутка и управляющие символы проверены. |
| [E05](http://localhost:8080/work_packages/3477) | Реализовать PRINT, INPUT, LINE INPUT и форматированный вывод | [C08](http://localhost:8080/work_packages/3462), [E04](http://localhost:8080/work_packages/3473), [B08](http://localhost:8080/work_packages/3453), [C05](http://localhost:8080/work_packages/3464) | Вывод, поля, разделители, TAB/SPC, PRINT USING и интерактивный ввод совпадают. |
| [E06](http://localhost:8080/work_packages/3479) | Реализовать SCREEN, VDP, VPEEK и VPOKE | [E02](http://localhost:8080/work_packages/3476), [E03](http://localhost:8080/work_packages/3474), [C08](http://localhost:8080/work_packages/3462) | Переходы между режимами, очистка, доступ к регистрам и видеопамяти проверены BASIC-пробами. |
| [E07](http://localhost:8080/work_packages/3478) | Реализовать PSET, PRESET, POINT и координаты | [E03](http://localhost:8080/work_packages/3474), [C06](http://localhost:8080/work_packages/3463) | Координаты, STEP, цвета, границы и чтение точки совпадают. |
| [E08](http://localhost:8080/work_packages/3482) | Реализовать LINE и прямоугольники | [E07](http://localhost:8080/work_packages/3478) | Линии всех направлений, прямоугольники и заливка B/BF сравниваются по VRAM. |
| [E09](http://localhost:8080/work_packages/3481) | Реализовать CIRCLE и PAINT | [E08](http://localhost:8080/work_packages/3482) | Окружности, дуги, эллипсы и заливки сравниваются по VRAM. |
| [E10](http://localhost:8080/work_packages/3480) | Реализовать DRAW и его язык команд | [E08](http://localhost:8080/work_packages/3482), [B07](http://localhost:8080/work_packages/3451) | Точки, перемещения, масштаб, поворот и строки DRAW проверены. |
| [E11](http://localhost:8080/work_packages/3485) | Реализовать SPRITE$, PUT SPRITE и коллизии | [E01](http://localhost:8080/work_packages/3475), [E03](http://localhost:8080/work_packages/3474), [C07](http://localhost:8080/work_packages/3461) | Таблицы шаблонов/атрибутов, приоритеты, ограничения строки и флаг коллизии совпадают. |
| [E12](http://localhost:8080/work_packages/3488) | Подключить VDP к браузерному Canvas | [E02](http://localhost:8080/work_packages/3476), [E03](http://localhost:8080/work_packages/3474), [E11](http://localhost:8080/work_packages/3485) | Кадр из модели VDP отображается с правильной геометрией во всех четырёх режимах. |

### F. PSG и музыкальные команды ([#3427](http://localhost:8080/work_packages/3427))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [F01](http://localhost:8080/work_packages/3487) | Реализовать регистры и генераторы трёх тонов PSG | [A03](http://localhost:8080/work_packages/3439), [A04](http://localhost:8080/work_packages/3436) | Записи и чтение регистров AY, период и громкость проверены по трассе. |
| [F02](http://localhost:8080/work_packages/3484) | Реализовать шум, микшер и огибающие | [F01](http://localhost:8080/work_packages/3487) | Настройки шума и формы огибающей проверены на циклах и отключениях каналов. |
| [F03](http://localhost:8080/work_packages/3486) | Реализовать SOUND и BEEP | [F01](http://localhost:8080/work_packages/3487), [C08](http://localhost:8080/work_packages/3462) | Вызовы BASIC создают те же записи регистров и обрабатывают ошибочные аргументы. |
| [F04](http://localhost:8080/work_packages/3483) | Реализовать разбор строк PLAY | [B07](http://localhost:8080/work_packages/3451), [C07](http://localhost:8080/work_packages/3461) | Ноты, паузы, октавы, темп, длительности, громкость и макроподстановки сверены. |
| [F05](http://localhost:8080/work_packages/3489) | Реализовать очередь PLAY на трёх каналах и тайминг | [F02](http://localhost:8080/work_packages/3484), [F04](http://localhost:8080/work_packages/3483), [G01](http://localhost:8080/work_packages/3492) | События нот и пауз совпадают по виртуальному времени, длительность и параллельность проверены. |
| [F06](http://localhost:8080/work_packages/3493) | Подключить звук к Web Audio | [F02](http://localhost:8080/work_packages/3484) | Тоны, шум и огибающие слышимы в браузере, управление громкостью и паузой корректно. |
| [F07](http://localhost:8080/work_packages/3490) | Проверить реальную трёхголосную музыкальную программу | [F03](http://localhost:8080/work_packages/3486), [F05](http://localhost:8080/work_packages/3489), [F06](http://localhost:8080/work_packages/3493) | Трёхголосное вступление STARS.BAS воспроизводится, сравниваются регистры и тайминг. |

### G. Время, события и внешние устройства ([#3434](http://localhost:8080/work_packages/3434))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [G01](http://localhost:8080/work_packages/3492) | Реализовать виртуальное время и кадровые такты | [A04](http://localhost:8080/work_packages/3436), [A06](http://localhost:8080/work_packages/3437) | Режимы 50/60 Гц, пауза и повторяемый порядок событий проверены. |
| [G02](http://localhost:8080/work_packages/3494) | Реализовать TIME и системный счётчик | [G01](http://localhost:8080/work_packages/3492), [B01](http://localhost:8080/work_packages/3442), [C08](http://localhost:8080/work_packages/3462) | Чтение, запись и переполнение TIME проверены по эталону. |
| [G03](http://localhost:8080/work_packages/3491) | Реализовать клавиатуру, INKEY$ и функциональные клавиши | [C05](http://localhost:8080/work_packages/3464), [G01](http://localhost:8080/work_packages/3492) | Буфер, модификаторы, повтор и преобразование символов проверены. |
| [G04](http://localhost:8080/work_packages/3495) | Реализовать джойстик, STICK/STRIG/PAD и поддерживаемый ввод | [G01](http://localhost:8080/work_packages/3492), [C06](http://localhost:8080/work_packages/3463) | Входные состояния и результаты BASIC совпадают на тестовых последовательностях. |
| [G05](http://localhost:8080/work_packages/3498) | Реализовать систему обработчиков событий | [G01](http://localhost:8080/work_packages/3492), [D02](http://localhost:8080/work_packages/3466), [D06](http://localhost:8080/work_packages/3470) | ON/OFF/STOP, очередь, сохранение контекста и возврат из обработчика проверены. |
| [G06](http://localhost:8080/work_packages/3500) | Подключить ON INTERVAL, ON KEY, ON STRIG и ON STOP | [G02](http://localhost:8080/work_packages/3494), [G03](http://localhost:8080/work_packages/3491), [G04](http://localhost:8080/work_packages/3495), [G05](http://localhost:8080/work_packages/3498) | Частота и порядок вызовов, повтор и отключение событий соответствуют эталону. |
| [G07](http://localhost:8080/work_packages/3496) | Подключить ON SPRITE к коллизиям VDP | [G05](http://localhost:8080/work_packages/3498), [E11](http://localhost:8080/work_packages/3485) | Коллизии вызывают обработчик в ожидаемый момент, прерывание и повтор проверены. |

### H. Программы, носители и расширения ([#3433](http://localhost:8080/work_packages/3433))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [H01](http://localhost:8080/work_packages/3499) | Реализовать импорт и экспорт текстовых BAS | [C03](http://localhost:8080/work_packages/3456), [C04](http://localhost:8080/work_packages/3459) | Текстовые файлы, кодировка, окончания строк и номера проходят круговой тест. |
| [H02](http://localhost:8080/work_packages/3497) | Реализовать импорт и экспорт токенизированных BAS | [C02](http://localhost:8080/work_packages/3457), [C03](http://localhost:8080/work_packages/3456), [C04](http://localhost:8080/work_packages/3459) | Файлы из оригинального BASIC читаются, обратный экспорт проверяется в WebMSX. |
| [H03](http://localhost:8080/work_packages/3502) | Реализовать интерфейс виртуального файлового хранилища | [A04](http://localhost:8080/work_packages/3436) | Байтовое чтение, запись, позиция, ошибки, отдельные каналы и тестовые носители работают без UI. |
| [H04](http://localhost:8080/work_packages/3501) | Реализовать LOAD/SAVE/MERGE и кассетный ввод-вывод | [H01](http://localhost:8080/work_packages/3499), [H02](http://localhost:8080/work_packages/3497), [H03](http://localhost:8080/work_packages/3502), [D01](http://localhost:8080/work_packages/3460) | Одинаковые программы сохраняются, загружаются и объединяются. доступные режимы проверены. |
| [H05](http://localhost:8080/work_packages/3503) | Реализовать OPEN/CLOSE и канальный ввод-вывод | [H03](http://localhost:8080/work_packages/3502), [E05](http://localhost:8080/work_packages/3477), [C08](http://localhost:8080/work_packages/3462) | Каналы, EOF, INPUT#/PRINT#, доступные режимы и ошибки сравниваются с эталоном. |
| [H06](http://localhost:8080/work_packages/3504) | Исследовать ROM и команды Disk BASIC | [A01](http://localhost:8080/work_packages/3435), [A02](http://localhost:8080/work_packages/3438) | Отдельная карта Disk BASIC, поддерживаемые команды, системные вызовы, форматы и зависимости зафиксированы. |
| [H07](http://localhost:8080/work_packages/3506) | Реализовать файловые операции Disk BASIC | [H06](http://localhost:8080/work_packages/3504), [H04](http://localhost:8080/work_packages/3501), [H05](http://localhost:8080/work_packages/3503) | FILES/NAME/KILL и секторные/файловые операции из реестра проверены на тестовых DSK. |
| [H08](http://localhost:8080/work_packages/3505) | Реализовать адаптер машинного кода USR и расширений | [D09](http://localhost:8080/work_packages/3472), [H03](http://localhost:8080/work_packages/3502) | Вызов тестового машинного кода с возвратом и состоянием проверен. непокрытые расширения явно зарегистрированы. |

### I. Интерфейс и интеграция с MSX Lab ([#3426](http://localhost:8080/work_packages/3426))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [I01](http://localhost:8080/work_packages/3507) | Создать браузерную оболочку и связь с JS-движком | [A04](http://localhost:8080/work_packages/3436) | Страница запускается локально, имеет экран, ввод, управление состоянием и сообщения ошибок. |
| [I02](http://localhost:8080/work_packages/3512) | Подключить редактор исходного кода и консоль | [I01](http://localhost:8080/work_packages/3507), [C05](http://localhost:8080/work_packages/3464), [D01](http://localhost:8080/work_packages/3460), [E05](http://localhost:8080/work_packages/3477) | Редактирование, прямые команды, RUN, LIST и остановка доступны в браузере. |
| [I03](http://localhost:8080/work_packages/3511) | Подключить графический экран, звук и ввод | [I01](http://localhost:8080/work_packages/3507), [E12](http://localhost:8080/work_packages/3488), [F06](http://localhost:8080/work_packages/3493), [G03](http://localhost:8080/work_packages/3491), [G04](http://localhost:8080/work_packages/3495) | Все экранные режимы, звук и клавиши доступны через общий интерфейс. |
| [I04](http://localhost:8080/work_packages/3510) | Подключить импорт/экспорт BAS и локальное хранилище | [I02](http://localhost:8080/work_packages/3512), [H04](http://localhost:8080/work_packages/3501), [H05](http://localhost:8080/work_packages/3503) | Пользователь открывает и сохраняет свои BASIC-программы без потери данных. |
| [I05](http://localhost:8080/work_packages/3509) | Подготовить адаптер интерпретатора для MSX Lab | [I02](http://localhost:8080/work_packages/3512), [I03](http://localhost:8080/work_packages/3511), [I04](http://localhost:8080/work_packages/3510), [A03](http://localhost:8080/work_packages/3439) | Движок выбирается в лаборатории. доступны только подтверждённые возможности адаптера, обычный WebMSX продолжает работать. |

### J. Приёмка и совместимость ([#3429](http://localhost:8080/work_packages/3429))

| Карточка | Задача | Предшественники | Критерий приёмки |
|---|---|---|---|
| [J01](http://localhost:8080/work_packages/3508) | Проверить интерактивный BASIC и формы ошибок | [D03](http://localhost:8080/work_packages/3465), [D04](http://localhost:8080/work_packages/3468), [D05](http://localhost:8080/work_packages/3467), [D07](http://localhost:8080/work_packages/3469), [D08](http://localhost:8080/work_packages/3471), [E05](http://localhost:8080/work_packages/3477), [B06](http://localhost:8080/work_packages/3452), [B10](http://localhost:8080/work_packages/3455) | Реестр основных команд, типов и ошибок сверяется автоматизированным тестовым набором. |
| [J02](http://localhost:8080/work_packages/3513) | Проверить экранные режимы и графические программы | [E06](http://localhost:8080/work_packages/3479), [E09](http://localhost:8080/work_packages/3481), [E10](http://localhost:8080/work_packages/3480), [E12](http://localhost:8080/work_packages/3488), [G07](http://localhost:8080/work_packages/3496) | Синусоида, линии, заливки, экран и спрайты совпадают с эталоном на проверочных кадрах. |
| [J03](http://localhost:8080/work_packages/3514) | Проверить звук, таймеры и обработчики ввода | [F07](http://localhost:8080/work_packages/3490), [G06](http://localhost:8080/work_packages/3500) | Музыка, состояние регистров, TIME и последовательность событий проходят повторяемый тест. |
| [J04](http://localhost:8080/work_packages/3515) | Проверить файлы и реальный Disk BASIC | [H07](http://localhost:8080/work_packages/3506), [H08](http://localhost:8080/work_packages/3505), [I04](http://localhost:8080/work_packages/3510) | Круговые тесты оригинальных BAS и дисковых операций, USR-пробы и ограничения документированы. |
| [J05](http://localhost:8080/work_packages/3516) | Провести итоговую сверку матрицы ROM и браузерную приёмку | [A07](http://localhost:8080/work_packages/3441), [J01](http://localhost:8080/work_packages/3508), [J02](http://localhost:8080/work_packages/3513), [J03](http://localhost:8080/work_packages/3514), [J04](http://localhost:8080/work_packages/3515), [I05](http://localhost:8080/work_packages/3509) | Список реализованных и проверенных функций, всех расхождений и неподтверждённых областей. пользовательские сценарии пройдены в браузере и MSX Lab. |

## Слои зависимостей

Это топологические слои текущего плана. Исполнитель может начинать задачу сразу после подтверждения её предшественников.

- 1. A01, A04
- 2. A05, A08, A09, A10, A11, H03, I01
- 3. A02, A06
- 4. A03, A07, C01, G01, H06
- 5. B01, B03, B04, E01, F01
- 6. B02, B05, B06, E02, E03, F02
- 7. B07, B09, F06
- 8. B08, B10, C05, E04
- 9. C02, G03
- 10. C03, C04, C06
- 11. C07, D09, E07, G04, H01, H02
- 12. C08, E08, E11, F04, H08
- 13. D01, E05, E06, E09, E10, E12, F03, F05, G02
- 14. D02, D04, D05, D06, D08, F07, H04, H05, I02, I03
- 15. D03, D07, G05, H07, I04
- 16. G06, G07, I05, J01, J04
- 17. J02, J03
- 18. J05

## Итоговая проверка

Проект принят после прохождения J05 и документирования всех расхождений и ограничений. Пользовательские сценарии включают прямой режим и сохранение программ, вычисления и ошибки, графику, трёхканальную музыку, клавиатуру, таймеры, файловые операции и браузерный запуск. Эталонные тесты сравнивают текст и коды ошибок, токены, значения, RAM/VRAM, регистры устройств, последовательности событий и кадры. Степень совместимости определяется фактическим покрытием тестами.
