# Пропуски каталога инструкций MSX1

Сверены каталог `application-basic-standards-catalog.json`, локальный `command-audit.csv` (163 записи) и индексы MSX Wiki: [MSX-BASIC Instructions](https://www.msx.org/wiki/Category:MSX-BASIC_Instructions), [MSX-BASIC Reserved Words](https://www.msx.org/wiki/Category:MSX-BASIC_Reserved_Words), [Disk BASIC](https://www.msx.org/wiki/Disk_BASIC). Это проверка полноты индекса, а не реализаций или поведения команд.

Добавлены пять записей: `CALL SYSTEM` из Disk BASIC 1.0, зарезервированное `SET` в MSX1, а также отдельные сложные для аудита формы `PRINT USING`, `LPRINT USING` и `PRINT# USING` (это формы печати, не новые самостоятельные операторы). Их карточки — #3889–#3893. Область обычных PRINT и LPRINT уточнена в комментариях к #3855 и #3776, чтобы не повторять форматированные формы.

Из локального `command-audit.csv`: `GO TO` рассматривается как вариант `GOTO` в #3835; `MAX` относится к `MAXFILES`; `TO` и `STEP` — к `FOR...NEXT` в #3831; `OFF` — часть управляющих команд событий; `USING` — часть трёх указанных форм печати. Отдельные повторные карточки для этих служебных слов не создавались.

`RANDOMIZE` обнаруживается в некоторых других диалектах BASIC и совместимых компиляторах, но стандартной командой MSX BASIC 1 не подтверждён: в [описании RND](https://www.msx.org/wiki/RND()) и MSX Technical Data Book начальное значение задаётся отрицательным аргументом `RND`, часто через `RND(-TIME)`. В примечании реестра и #3867 указана необходимость проверить отрицательный, нулевой и положительный аргументы. Наличие нестандартных расширений не исключается; утверждать, что все машины MSX отвергают `RANDOMIZE`, без отдельной проверки ROM нельзя.

Из индекса Disk BASIC не включались Nextor v3 (`CALL CURDRV`, `CALL DRIVERS`, `CALL DRVINFO`, `CALL NEXTOR`, `CALL FDISK`, `CALL LOCKDRV`, `CALL MAPDRV`, `CALL MAPDRVL`, `CALL USR`, `CALL SYSTEM2`) и `CALL RAMDISK`: последний требует Disk BASIC 2 или 3, а не Disk BASIC 1. Область этой проверки — MSX1 и Disk BASIC 1; дополнительные расширения требуют отдельного согласованного объёма.
