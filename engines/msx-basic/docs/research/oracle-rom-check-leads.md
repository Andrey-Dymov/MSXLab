# Возможные границы проверки ROM в oracle-тестах

Машинный поиск: только файлы `tests/oracle/*.mjs`, где есть текст `mapped ROM`, ровно один цикл вида `for(let i=0x…; i<=0x…)` и буквальный `PC=0x…` вне диапазона этого цикла. Это **не обнаруженные ошибки тестов и не список всех непроверенных тестов**: поиск не понимает переменные, функции, другие сравнения и комментарии. Результаты требуют адресной проверки; число не является процентом готовности. Тесты при создании списка не запускались.

При общем просмотре исходников всех 84 тестов найдены конфигурация `MSX1E` и проверка SHA-1 локального PAL ROM; закреплённого SHA-256 поставки WebMSX в самих этих файлах не найдено. Движок передаётся путём из окружения, поэтому одна старая проверка конкретной поставки не устанавливает, какой файл использовался при каждом прежнем запуске. Это проверка исходников тестов, не проверка журналов их исполнения.

Групповой поиск по 969 файлам `/tmp/msx*.log` нашёл только одно точное имя из этих 84 тестов; ни один из этих логов не содержит SHA-256 WebMSX или имени переменной пути. Это ограниченный поиск по именам и тексту логов, а не доказательство отсутствия других журналов. Поэтому по доступным материалам версию движка каждого прежнего запуска подтвердить нельзя.

Для каждого случая проверить, какая конфигурация WebMSX использовалась и подтверждено ли совпадение реально выполняемого ROM отдельно. Ранее в [исследовании эталона](3435-reference.md) для одной конфигурации установлен иной, более широкий результат сравнения; нельзя переносить его на другую конфигурацию без подтверждения. Не считать тест недействительным только на основании этой таблицы. Работа относится к существующим [#3435](http://localhost:8080/work_packages/3435), [#3438](http://localhost:8080/work_packages/3438) и [#3441](http://localhost:8080/work_packages/3441).

| Тест | Найденный диапазон сравнения | Буквальный PC вне диапазона |
|---|---|---|
| [basic-def-call-fn-connected-check.mjs](../../tests/oracle/basic-def-call-fn-connected-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-delete-complete-flow-check.mjs](../../tests/oracle/basic-delete-complete-flow-check.mjs) | `$4279–$42B1` | `$53E2` |
| [basic-delete-flow-check.mjs](../../tests/oracle/basic-delete-flow-check.mjs) | `$4279–$42B1` | `$53E2` |
| [basic-direct-dispatch-flow-check.mjs](../../tests/oracle/basic-direct-dispatch-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-expression-flow-check.mjs](../../tests/oracle/basic-direct-expression-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-factor-flow-check.mjs](../../tests/oracle/basic-direct-factor-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-integer-add-flow-check.mjs](../../tests/oracle/basic-direct-integer-add-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-number-format-flow-check.mjs](../../tests/oracle/basic-direct-number-format-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-number-text-flow-check.mjs](../../tests/oracle/basic-direct-number-text-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-numeric-expression-check.mjs](../../tests/oracle/basic-direct-numeric-expression-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-operator-flow-check.mjs](../../tests/oracle/basic-direct-operator-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-output-bios-flow-check.mjs](../../tests/oracle/basic-direct-output-bios-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-print-complete-flow-check.mjs](../../tests/oracle/basic-direct-print-complete-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-print-flow-check.mjs](../../tests/oracle/basic-direct-print-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-print-newline-flow-check.mjs](../../tests/oracle/basic-direct-print-newline-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-print-output-flow-check.mjs](../../tests/oracle/basic-direct-print-output-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-direct-print-value-flow-check.mjs](../../tests/oracle/basic-direct-print-value-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-line-number-output-flow-check.mjs](../../tests/oracle/basic-line-number-output-flow-check.mjs) | `$4279–$42B1` | `$3412` |
| [basic-line-number-to-pointer-flow-check.mjs](../../tests/oracle/basic-line-number-to-pointer-flow-check.mjs) | `$4279–$42B1` | `$54F6` |
| [basic-line-pointer-replace-flow-check.mjs](../../tests/oracle/basic-line-pointer-replace-flow-check.mjs) | `$4279–$42B1` | `$54EA` |
| [basic-list-complete-flow-check.mjs](../../tests/oracle/basic-list-complete-flow-check.mjs) | `$4279–$42B1` | `$522E` |
| [basic-list-hook-flow-check.mjs](../../tests/oracle/basic-list-hook-flow-check.mjs) | `$4279–$42B1` | `$522E` |
| [basic-number-digit-integer-check.mjs](../../tests/oracle/basic-number-digit-integer-check.mjs) | `$33A9–$33CD` | `$0028` |
| [basic-print-comma-flow-check.mjs](../../tests/oracle/basic-print-comma-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-comma-real-bios-check.mjs](../../tests/oracle/basic-print-comma-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-comparison-real-bios-check.mjs](../../tests/oracle/basic-print-comparison-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-double-comparison-real-bios-check.mjs](../../tests/oracle/basic-print-double-comparison-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-erl-and-real-bios-check.mjs](../../tests/oracle/basic-print-erl-and-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-erl-double-real-bios-check.mjs](../../tests/oracle/basic-print-erl-double-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-erl-minus-real-bios-check.mjs](../../tests/oracle/basic-print-erl-minus-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-erl-plus-real-bios-check.mjs](../../tests/oracle/basic-print-erl-plus-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-erl-real-bios-check.mjs](../../tests/oracle/basic-print-erl-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-err-real-bios-check.mjs](../../tests/oracle/basic-print-err-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-execution-check.mjs](../../tests/oracle/basic-print-execution-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-fn-real-bios-check.mjs](../../tests/oracle/basic-print-fn-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-fn-string-real-bios-check.mjs](../../tests/oracle/basic-print-fn-string-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-fn-two-args-real-bios-check.mjs](../../tests/oracle/basic-print-fn-two-args-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-integer-comparison-real-bios-check.mjs](../../tests/oracle/basic-print-integer-comparison-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-logical-real-bios-check.mjs](../../tests/oracle/basic-print-logical-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-multiple-expressions-check.mjs](../../tests/oracle/basic-print-multiple-expressions-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-multiple-real-bios-check.mjs](../../tests/oracle/basic-print-multiple-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-not-erl-real-bios-check.mjs](../../tests/oracle/basic-print-not-erl-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-parentheses-real-bios-check.mjs](../../tests/oracle/basic-print-parentheses-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-peek-double-real-bios-check.mjs](../../tests/oracle/basic-print-peek-double-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-peek-real-bios-check.mjs](../../tests/oracle/basic-print-peek-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-pos-real-bios-check.mjs](../../tests/oracle/basic-print-pos-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-real-bios-check.mjs](../../tests/oracle/basic-print-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-relational-real-bios-check.mjs](../../tests/oracle/basic-print-relational-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-return-real-bios-check.mjs](../../tests/oracle/basic-print-return-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-semicolon-flow-check.mjs](../../tests/oracle/basic-print-semicolon-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-statement-return-check.mjs](../../tests/oracle/basic-print-statement-return-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-tab-argument-flow-check.mjs](../../tests/oracle/basic-print-tab-argument-flow-check.mjs) | `$4640–$4665` | `$6D4B` |
| [basic-print-tab-real-bios-check.mjs](../../tests/oracle/basic-print-tab-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-unary-minus-real-bios-check.mjs](../../tests/oracle/basic-print-unary-minus-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-unary-plus-real-bios-check.mjs](../../tests/oracle/basic-print-unary-plus-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-variable-real-bios-check.mjs](../../tests/oracle/basic-print-variable-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-print-zero-real-bios-check.mjs](../../tests/oracle/basic-print-zero-real-bios-check.mjs) | `$4A24–$4A93` | `$6D4B` |
| [basic-renum-complete-flow-check.mjs](../../tests/oracle/basic-renum-complete-flow-check.mjs) | `$4279–$42B1` | `$5468` |
| [basic-renum-missing-reference-flow-check.mjs](../../tests/oracle/basic-renum-missing-reference-flow-check.mjs) | `$4279–$42B1` | `$5468` |
| [basic-renum-reference-flow-check.mjs](../../tests/oracle/basic-renum-reference-flow-check.mjs) | `$4279–$42B1` | `$5468` |
| [basic-run-error-handler-flow-check.mjs](../../tests/oracle/basic-run-error-handler-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-for-flow-check.mjs](../../tests/oracle/basic-run-for-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-gosub-program-flow-check.mjs](../../tests/oracle/basic-run-gosub-program-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-if-program-flow-check.mjs](../../tests/oracle/basic-run-if-program-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-negative-step-flow-check.mjs](../../tests/oracle/basic-run-negative-step-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-nested-for-flow-check.mjs](../../tests/oracle/basic-run-nested-for-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-positive-step-flow-check.mjs](../../tests/oracle/basic-run-positive-step-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-print-program-check.mjs](../../tests/oracle/basic-run-print-program-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-print-real-bios-check.mjs](../../tests/oracle/basic-run-print-real-bios-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-program-flow-check.mjs](../../tests/oracle/basic-run-program-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-read-flow-check.mjs](../../tests/oracle/basic-run-read-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-read-string-print-check.mjs](../../tests/oracle/basic-run-read-string-print-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-ready-flow-check.mjs](../../tests/oracle/basic-run-ready-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-resume-line-flow-check.mjs](../../tests/oracle/basic-run-resume-line-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-resume-next-flow-check.mjs](../../tests/oracle/basic-run-resume-next-flow-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-string-print-program-check.mjs](../../tests/oracle/basic-run-string-print-program-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-run-string-print-real-bios-check.mjs](../../tests/oracle/basic-run-string-print-real-bios-check.mjs) | `$4601–$4665` | `$479E` |
| [basic-source-runtime-play-accidentals-check.mjs](../../tests/oracle/basic-source-runtime-play-accidentals-check.mjs) | `$4173–$41B3` | `$113B` |
| [basic-source-runtime-play-body-check.mjs](../../tests/oracle/basic-source-runtime-play-body-check.mjs) | `$4173–$41B3` | `$113B` |
| [basic-source-runtime-play-initio-irq-check.mjs](../../tests/oracle/basic-source-runtime-play-initio-irq-check.mjs) | `$4173–$41B3` | `$003B`, `$0C73` |
| [basic-source-runtime-play-irq-check.mjs](../../tests/oracle/basic-source-runtime-play-irq-check.mjs) | `$4173–$41B3` | `$0C73` |
| [basic-source-runtime-play-queue-check.mjs](../../tests/oracle/basic-source-runtime-play-queue-check.mjs) | `$4173–$41B3` | `$113B` |
| [basic-source-to-run-flow-check.mjs](../../tests/oracle/basic-source-to-run-flow-check.mjs) | `$4173–$41B3` | `$479E` |
| [basic-width-real-bios-flow-check.mjs](../../tests/oracle/basic-width-real-bios-flow-check.mjs) | `$51C9–$520D` | `$6D4B` |
