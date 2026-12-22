# Явные обращения к памяти $6000–$6FFF

Автоматический указатель инструкций исходного листинга `basic2.asm.txt`. Метка C — ближайший предыдущий кандидат, а не доказанная граница процедуры. Адреса через HL/DE/BC/IX и т. п. зависят от состояния. CALL и косвенные вызовы могут менять другие ячейки. Блочные команды и доступ через стек здесь не раскрыты. Подробный контракт определять вручную и проверять на ROM.

| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |
|---|---|---|---|
| `C6253` | HL; SP | BC | — |
| `C625E` | STREND | — | — |
| `C6267` | -120; -120 >> 8; STKTOP | SAVSTK | — |
| `C6287` | TXTTAB | AUTFLG; HL; PTRFLG; VARTAB | — |
| `C629A` | TXTTAB | — | — |
| `C62A1` | — | TEMP | — |
| `C62A7` | MEMSIZ; NLONLY; VARTAB | ARYTAB; FRETOP; HL; NLONLY; OLDTXT; ONEFLG; ONELIN; STREND | — |
| `C62E5` | HL; STKTOP; TEMP | FUNACT; HL; NOFUNS; PRMLEN; PRMLN2; PRMSTK; SAVSTK; SUBFLG; TEMPPT | — |
| `C6331` | HL | HL | — |
| `C633E` | HL; ONGSBF | HL; ONGSBF | — |
| `C6358` | HL; ONGSBF | HL; ONGSBF | — |
| `C636E` | — | HL; ONGSBF | — |
| `C6389` | CURLIN; HL; ONEFLG; SP | — | — |
| `C63C9` | TXTTAB | DATPTR | — |
| `C63EA` | CURLIN; SAVTXT | OLDLIN; OLDTXT; ONEFLG; SAVTXT; TEMPPT | — |
| `C6424` | OLDLIN; OLDTXT | CURLIN | — |
| `C6439` | — | TRCFLG | — |
| `C643E` | ARYTAB; SP | — | — |
| `C6477` | DE; HL; STREND | BC; STREND; SUBFLG | — |
| `C64A7` | HL | — | — |
| `C64AF` | 256+9+2; HIMEM; MAXFIL; MEMSIZ; SP; TEMP; VARTAB | HIMEM; MEMSIZ; STKTOP | — |
| `C652A` | BC; HL; SP; TEMP; VALTYP | CURLIN; HL; SAVSTK; TEMP; VALTYP | — |
| `C6611` | HL | — | — |
| `C662A` | — | HL | — |
| `C6639` | HL; SP | — | — |
| `C6658` | HL; TEMPPT | DAC+2; TEMPPT; VALTYP | — |
| `C667B` | BC | — | — |
| `C668E` | FRETOP; STKTOP | FRETOP | — |
| `C66B6` | ARYTA2; ARYTAB; HL; MEMSIZ; STREND; TEMP8; TEMP9; TEMPPT; VARTAB | ARYTA2; FRETOP; TEMP8; TEMP9 | — |
| `C6743` | DAC+2; DSCTMP+1; FRETOP; HL; SP | HL | — |
| `C67BF` | HL; SP | — | — |
| `C67C7` | BC | DE | — |
| `C67D3` | DAC+2 | — | — |
| `C67D7` | FRETOP; HL | FRETOP | — |
| `C67EE` | HL; TEMPPT | TEMPPT | — |
| `C6803` | HL | — | — |
| `C680F` | DE; HL | — | — |
| `C6821` | DSCTMP+1; SP | HL | — |
| `C684D` | DSCTMP+1 | HL | — |
| `C6861` | SP | — | — |
| `C6868` | HL | — | — |
| `C6891` | DE | — | — |
| `C689A` | HL; SP | — | — |
| `C68BB` | HL; SP | HL; VLZADR; VLZDAT | — |
| `C68E6` | DAC+2; DE; HL; SP; STREND; TXTTAB | HL | — |
| `C69F2` | FRETOP; STKTOP; STREND | — | — |
| `C6A0E` | FILNAM+0; HL | BC | — |
| `C6A6D` | FILTAB; HL; MAXFIL; NLONLY | — | — |
| `C6A9E` | SP | — | — |
| `C6AAA` | — | PTRFIL | — |
| `C6AB7` | HL | — | — |
| `C6AFA` | SP | HL | — |
| `C6B24` | HL; NLONLY | HL; PTRFIL | — |
| `C6B5E` | HL; PTRFIL | FILNAM+0; NLONLY | — |
| `C6BA3` | HL; PTRFIL; SP | — | — |
| `C6C14` | MAXFIL | — | — |
| `C6C1C` | MAXFIL; NLONLY | — | — |
| `C6C2A` | — | PRTFLG | — |
| `C6C62` | HL; PTRFIL | — | — |
| `C6C71` | HL; PTRFIL; SP | HL; PTRFIL | — |
| `C6CF5` | — | HL | — |
| `C6CFB` | PTRFIL | — | — |
| `C6D57` | HL | — | — |
| `C6D7B` | — | HL | — |
| `C6E61` | — | FLBMEM; HL; NLONLY | — |
| `C6E92` | — | SAVEND; SAVENT | — |
| `C6EC6` | HL; RUNBNF; SAVENT | RUNBNF | — |
| `C6F15` | DE; HL; SP | — | — |
| `C6F8F` | HL; SP | — | — |
| `C6FB7` | SAVEND; SAVENT; TXTTAB; VARTAB; hl | SAVEND; SAVENT; hl | — |
