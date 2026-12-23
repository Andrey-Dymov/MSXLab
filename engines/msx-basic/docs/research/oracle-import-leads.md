# Тесты, найденные по прямому импорту

Групповой поиск проверил 21 метку, для которых в [указателе](candidate-label-crosswalk.md) не было явной ссылки на тест или совпадения имени. Для 17 меток найдены тестовые файлы, прямо импортирующие связанный JS. Импорт **не подтверждает**, что тест выполняет конкретную метку или проходил успешно. Результаты прежних тестов и ограничения остаются в [реестре](remaining-work-index.md); тесты при этом поиске не запускались.

| Метки | Найденные кандидаты тестов |
|---|---|
| `$409B`, `$411F` | [basic-warm-prompt-check.mjs](../../tests/oracle/basic-warm-prompt-check.mjs) |
| `$4406`, `$44B4`, `$44CC`, `$44D0` | [basic-apostrophe-radix-check.mjs](../../tests/oracle/basic-apostrophe-radix-check.mjs) |
| `$4A77`, `$4A81`, `$4A89` | Девять тестов прямо импортируют `basic-print-output-flow.mjs`, в том числе [basic-print-execution-check.mjs](../../tests/oracle/basic-print-execution-check.mjs) |
| `$52FB`, `$5305` | [basic-flags-check.mjs](../../tests/oracle/basic-flags-check.mjs) |
| `$5583` | [value-type-store-check.mjs](../../tests/oracle/value-type-store-check.mjs) |
| `$5597`, `$55A3` | Десять тестов прямо импортируют `value-type.mjs`, в том числе [value-type-tail-check.mjs](../../tests/oracle/value-type-tail-check.mjs) |
| `$6246` | [basic-sign-memory-error-check.mjs](../../tests/oracle/basic-sign-memory-error-check.mjs) |
| `$6825` | 188 тестов прямо импортируют общий `basic-expression-flow.mjs`; одного импорта недостаточно, чтобы выбрать проверку этой метки |
| `$6A6A` | [basic-file-channel-start-check.mjs](../../tests/oracle/basic-file-channel-start-check.mjs) |

Оставшиеся четыре метки `$7182`, `$71A2`, `$71C7`, `$72A6` находятся в таблицах устройств и отмечены как [данные ROM](../rom-data.md), а не как отсутствующие функции. Для всех меток фактический охват ветвей по-прежнему необходимо устанавливать по конкретному свидетельству. Существующие задачи: [#3438](http://localhost:8080/work_packages/3438), [#3441](http://localhost:8080/work_packages/3441).
