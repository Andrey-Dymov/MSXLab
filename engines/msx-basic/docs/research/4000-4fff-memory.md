# Явные обращения к памяти $4000–$4FFF

Автоматический указатель инструкций исходного листинга `basic2.asm.txt`. Метка C — ближайший предыдущий кандидат, а не доказанная граница процедуры. Адреса через HL/DE/BC/IX и т. п. зависят от состояния. CALL и косвенные вызовы могут менять другие ячейки. Блочные команды и доступ через стек здесь не раскрыты. Подробный контракт определять вручную и проверять на ROM.

| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |
|---|---|---|---|
| `C4001` | — | — | IN A,(C) |
| `C4016` | — | — | OUT (C),A |
| `C401C` | AUTFLG; AUTINC; AUTLIN; CURLIN; DATLIN; ERRLIN; HL; ONEFLG; ONELIN; SAVSTK; SAVTXT; SP; VLZADR; VLZDAT | AUTFLG; AUTLIN; CURLIN; DOT; ERRFLG; ERRLIN; ERRTXT; HL; NLONLY; OLDLIN; OLDTXT; SAVTXT; VLZADR | IN A,(C) |
| `C41ED` | DE; PTRFIL; SP; TEMP2; VARTAB | HL; ONELIN; PTRFIL; TEMP2; VARTAB | — |
| `C4253` | TXTTAB | — | — |
| `C4257` | HL | HL | — |
| `C4293` | SP | — | — |
| `C4295` | TXTTAB | — | — |
| `C4298` | HL | — | — |
| `C42B2` | DAC+2; DE; DONUM; DORES; HL; SP; VALTYP | DE; DONUM; DORES | — |
| `C44E0` | DONUM; HL | DE; DONUM | — |
| `C4514` | HL | — | — |
| `C4524` | CURLIN; ENDFOR; HL; SP; TEMP | ENDFOR; SAVSTK; SUBFLG | — |
| `C4601` | HL; ONGSBF; TRCFLG | CURLIN; SAVSTK; SAVTXT | — |
| `C466A` | CONSAV; CONTXT; HL | CONLO; CONSAV; CONTXT; CONTYP | — |
| `C46E8` | CONLO; CONSAV; CONTYP; HL | DAC+2; VALTYP | — |
| `C4721` | HL; SP | HL | — |
| `C475F` | DOT; HL | — | — |
| `C4771` | CONLO | CONSAV | — |
| `C47B2` | CURLIN; SP | SAVSTK; SAVTXT | — |
| `C47EB` | CONSAV; CONTXT; CURLIN; SP | PTRFLG | — |
| `C4821` | HL; SP; TEMP | CURLIN; SAVSTK; TEMP | — |
| `C4880` | DAC+2; HL; SP; STREND; VALTYP | TEMP | — |
| `C48E4` | ERRFLG; HL; ONEFLG | ONELIN | — |
| `C495D` | ERRLIN; ERRTXT; HL; ONEFLG | CURLIN; ERRFLG; ONEFLG; ONELIN+0; ONELIN+1 | — |
| `C49B5` | AUTINC; SP | AUTFLG; AUTINC; AUTLIN | — |
| `C49E5` | CONLO; HL | — | — |
| `C4A1D` | — | PRTFLG | — |
| `C4A24` | CLMLST; DAC+2; HL; LINLEN; LPTPOS; PRTFLG; PTRFIL; TTYPOS | HL | — |
| `C4AFF` | — | PRTFLG; PTRFIL | — |
| `C4B0E` | FLGINP; SAVTXT | — | — |
| `C4B7B` | HL | HL | — |
| `C4B9F` | DATPTR; FLGINP; HL; SP | FLGINP | — |
| `C4C25` | HL | DATLIN | — |
| `C4C67` | DAC+0; DAC+2; DAC+4; DAC+6; DORES; HL; TEMP2; TEMP3; VALTYP | DAC+0; DAC+2; DAC+4; DAC+6; DORES; TEMP2; TEMP3; VALTYP | — |
| `C4DC7` | ERRFLG; ERRLIN | — | — |
| `C4E87` | TEMP2 | — | — |
| `C4E9B` | — | DAC+2 | — |
| `C4EA9` | HL | — | — |
| `C4EB8` | DAC+2; HL; SP | — | — |
| `C4F41` | HL | — | — |
| `C4F47` | — | DAC+2 | — |
| `C4FC7` | LPTPOS | — | — |
| `C4FCC` | TTYPOS | — | — |
| `C4FCF` | HL; SP; VALTYP | — | — |
| `C4FF4` | CONLO; SP | HL | — |
