# Аудит ROM $6B00–$6BFF

PAL MSX1 ROM: блок файловых операций. Границы ниже относятся к участкам страницы, а не обязательно к началу или концу процедуры: код продолжается за её пределами. Сверены листинг, байты ROM и соответствующие реализации JavaScript.

| Диапазон | Назначение | Реализация и проверка |
| --- | --- | --- |
| $6B00–$6B23 | Продолжение OPEN с $6AFA: проверка оператора, поиск и подготовка канала, диспетчер устройства. | [basic-open-channel.mjs](../../src/rom/basic-open-channel.mjs), [oracle](../../tests/oracle/basic-open-channel-check.mjs), 144 случая. |
| $6B24–$6B5A | CLOSE: поиск канала, дисковый хук, обработка полей канала и PTRFIL. | [close-basic-channel.mjs](../../src/rom/close-basic-channel.mjs), [continuation](../../src/rom/basic-close-channel-continuation.mjs), [oracle продолжения](../../tests/oracle/basic-close-channel-continuation-check.mjs). Новый [oracle пересечения стека](../../tests/oracle/basic-close-channel-stack-alias-check.mjs): 160 случаев прошли на WebMSX до границ дискового хука, ошибки и очистки. |
| $6B5B–$6BA2 | RUN с файлом, LOAD и MERGE: имя файла, опция `,R`, открытие и переключение канала. | [basic-load-run.mjs](../../src/rom/basic-load-run.mjs), [oracle](../../tests/oracle/basic-load-run-check.mjs), 264 случая. |
| $6BA3–$6BD9 | SAVE и переход к бинарной загрузке: имя файла, опция `,A`, хуки, открытие канала. | [basic-save.mjs](../../src/rom/basic-save.mjs), [oracle](../../tests/oracle/basic-save-check.mjs), 336 случаев. |
| $6BDA–$6BE6 | Дополнительный путь поиска файлового устройства и работы с PTRFIL. | [basic-channel-extra.mjs](../../src/rom/basic-channel-extra.mjs), [oracle](../../tests/oracle/basic-channel-extra-check.mjs). |
| $6BE7–$6BFF | Цикл CLOSE для списка или всех каналов; продолжение находится за $6BFF. | [basic-close-list.mjs](../../src/rom/basic-close-list.mjs), [basic-close-all-channels.mjs](../../src/rom/basic-close-all-channels.mjs), [oracle списка](../../tests/oracle/basic-close-list-check.mjs), [oracle всех каналов](../../tests/oracle/basic-close-all-channels-check.mjs). |

## Встроенные параметры и перекрытие

RST SYNCHR использует следующий байт как обязательный символ; в PAL ROM непосредственно внутри страницы находятся:

| Вызов | Адрес параметра | Байт | Символ |
| --- | --- | --- | --- |
| $6B71 | $6B72 | $52 | `R` |
| $6BB0 | $6BB1 | $2C | `,` |
| $6BB2 | $6BB3 | $41 | `A` |

Входы $6B5B, $6B5D и $6B5E намеренно перекрываются: инструкция `LD DE,nn` с $6B5C читает $F6 и $AF как операнд, но при отдельных входах $6B5D и $6B5E эти же байты исполняются как инструкции. Их нельзя считать только данными.

## Границы подтверждения

Проверки отдельных этапов сравнивают состояние с оригинальной ROM, но останавливаются на границах вызовов. Они не подтверждают полную работу физического или виртуального файлового устройства, дисковых хуков, ошибок и всех сочетаний каналов. Пересечение стека проверено новым oracle без подмены промежуточного состояния; устройства, дисковый хук и продолжение очистки остаются за границей этой проверки. Реестр покрытия и общий процент этим аудитом не изменялись.
