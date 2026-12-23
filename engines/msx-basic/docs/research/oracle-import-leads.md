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

## Что можно подтвердить по самим сценариям

В исходниках перечисленных тестов нашлись прямые тестовые входы. Числа ниже — размеры заданных выборок, а не новый запуск или доказательство всех ветвей; ранее результаты сравнений указаны в [адресном реестре](../rom-addresses.md).

| Вход | Что задаёт существующий тест | Граница |
|---|---|---|
| `$409B`, `$411F` | [warm-prompt](../../tests/oracle/basic-warm-prompt-check.mjs): оба адреса в группе из 72 запусков | Не вся группа относится к одному адресу; полная загрузка и устройства отдельно |
| `$4406` | [apostrophe-radix](../../tests/oracle/basic-apostrophe-radix-check.mjs): 48 наборов для входа | Границы буфера и полные строки отдельно |
| `$44B4` | Тот же тест: 44 набора для входа | Полное преобразование и ошибки отдельно; входы `$44CC/$44D0` отдельно в сценариях не перечислены |
| `$52FB`, `$5305` | [basic-flags](../../tests/oracle/basic-flags-check.mjs) явно перечисляет оба входа; реестр описывает по 1024 случая | Полная RAM в этих проверках не сверена |
| `$5583`, `$5597` | [value-type-store](../../tests/oracle/value-type-store-check.mjs): 1024 сочетания на каждый вход | Аппаратные варианты флагов Z80 отдельно |
| `$55A3` | [value-type-tail](../../tests/oracle/value-type-tail-check.mjs) задаёт вход `$55A3`; реестр описывает 1024 случая | Аппаратные варианты и контексты отдельно |
| `$6246` | [sign-memory-error](../../tests/oracle/basic-sign-memory-error-check.mjs): вход в составе 56 случаев группы | Вывод BIOS за границей |
| `$6A6A` | [file-channel-start](../../tests/oracle/basic-file-channel-start-check.mjs): вход в составе 72 случаев группы | Реальный дисковый хук за границей |

Для `$4A77/$4A81/$4A89` и `$6825` пока найдены только импорты общих исполнителей. Проверку этих конкретных входов по одному импорту считать подтверждённой нельзя.
