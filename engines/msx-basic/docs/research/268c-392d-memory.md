# Явные обращения к памяти $268C–$392D

Автоматический указатель инструкций исходного листинга `basic1.asm.txt`. Метка C — ближайший предыдущий кандидат, а не доказанная граница процедуры. Адреса через HL/DE/BC/IX и т. п. зависят от состояния. CALL и косвенные вызовы могут менять другие ячейки. Блочные команды и доступ через стек здесь не раскрыты. Подробный контракт определять вручную и проверять на ROM.

| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |
|---|---|---|---|
| `C268C` | HL | HL | — |
| `C269A` | ARG+8; DAC; DE; HL | ARG+8; DAC+8; DE; HL | — |
| `C26FA` | HL | DE; HL | — |
| `C2741` | HL | HL | — |
| `C2761` | DE; HL | DE | — |
| `C276B` | DE; HL | DE; HL | — |
| `C27A3` | — | HL | — |
| `C27E6` | ARG+0; HL | HL | — |
| `C282E` | DE; HL | HL | — |
| `C288A` | DE | HL | — |
| `C289F` | ARG; DE; DECCNT; DECCNT+1; DECTM2; DECTMP; HL | DE; DECCNT; DECCNT+1; DECTM2; DECTMP; HL | — |
| `C2993` | DAC | DAC | — |
| `C29AC` | DAC; DAC+1 | — | — |
| `C29FB` | ARG | — | — |
| `C2A14` | DAC | — | — |
| `C2A72` | HL; TEMP3 | HL; TEMP3 | — |
| `C2AFF` | DAC; DAC+1; TEMP3 | ARG; ARG+1; TEMP3 | — |
| `C2B4A` | HL; TEMP3 | HL; TEMP3 | — |
| `C2BDF` | — | DAC+8; HL | — |
| `C2C6F` | FBUFFR; HL | FBUFFR | — |
| `C2C80` | HL; SP | — | — |
| `C2C88` | FBUFFR | FBUFFR | — |
| `C2C9A` | FBUFFR | FBUFFR | — |
| `C2CA3` | HL | — | — |
| `C2CCC` | HL | — | — |
| `C2CE1` | HL | HL | — |
| `C2E71` | DAC+0 | DAC+0 | — |
| `C2E8D` | HL | HL | — |
| `C2EA1` | DAC+2 | — | — |
| `C2EB1` | DAC+0; DAC+2; SP | — | — |
| `C2EC1` | — | DAC+0; DAC+2 | — |
| `C2ECC` | DAC+0; DAC+2 | — | — |
| `C2ED6` | HL | — | — |
| `C2EDF` | HL | — | — |
| `C2EE1` | HL | — | — |
| `C2EF3` | VALTYP | — | — |
| `C2EF7` | DE | HL | — |
| `C2EFE` | DE | HL | — |
| `C2F10` | VALTYP | — | — |
| `C2F21` | HL | — | — |
| `C2F3B` | HL | — | — |
| `C2F5C` | DE; HL | — | — |
| `C2F8A` | DAC+2 | — | — |
| `C2F99` | — | DAC+2 | — |
| `C2F9C` | — | VALTYP | — |
| `C2FC8` | DAC+2 | — | — |
| `C2FCB` | HL; SP | DAC; DAC+0; DAC+2; HL | — |
| `C3042` | — | DAC+4; DAC+6; DAC+8 | — |
| `C305D` | DAC; DECTMP; HL | DECTMP | — |
| `C30CF` | DAC; HL | ARG; ARG+2; ARG+4; ARG+6; HL | — |
| `C3221` | DAC+2 | — | — |
| `C3267` | DAC; DAC+2; SP | DAC; DAC+2 | — |
| `C3280` | — | ARG+0; ARG+2; ARG+4; ARG+6 | — |
| `C3299` | DAC+0; HL | DAC | — |
| `C334C` | DAC | — | — |
| `C3377` | DAC; DAC+2; HL | DAC+2; HL | — |
| `C3412` | HL | HL; TEMP3 | — |
| `C3426` | TEMP3; VALTYP | HL | — |
| `C345D` | DAC; HL; TEMP3 | HL | — |
| `C34D6` | DAC; HL; TEMP2 | HL; TEMP2 | — |
| `C3666` | — | HL | — |
| `C3674` | — | HL | — |
| `C3686` | TEMP3 | — | — |
| `C368E` | — | HL; TEMP2 | — |
| `C36A3` | — | HL; TEMP2 | — |
| `C36B3` | DE | HL | — |
| `C36DB` | DAC+2; HL; SP | DAC+2; HL | — |
| `C3722` | — | DE | — |
| `C375F` | DAC | HL; TEMP3 | — |
| `C37A2` | DAC | DAC | — |
| `C37B4` | HL | — | — |
| `C37D7` | ARG; DAC; TEMP8 | TEMP8 | — |
| `C383F` | DAC; TEMP8; VALTYP | TEMP8 | — |
| `C390D` | VALTYP | — | — |
