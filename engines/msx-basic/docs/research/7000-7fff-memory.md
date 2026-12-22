# Явные обращения к памяти $7000–$7FFF

Автоматический указатель инструкций исходного листинга `basic2.asm.txt`. Метка C — ближайший предыдущий кандидат, а не доказанная граница процедуры. Адреса через HL/DE/BC/IX и т. п. зависят от состояния. CALL и косвенные вызовы могут менять другие ячейки. Блочные команды и доступ через стек здесь не раскрыты. Подробный контракт определять вручную и проверять на ROM.

| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |
|---|---|---|---|
| `C703F` | CURLIN; DAC+2; SAVEND; TXTTAB; VARTAB; de; hl | DAC+2; FRCNEW; VARTAB; hl | — |
| `C7182` | SCRMOD | — | — |
| `C71A2` | — | HL; PTRFIL | — |
| `C71DB` | hl | CASPRV; hl | — |
| `C723F` | hl | CASPRV; hl | — |
| `C72BE` | HL | HL | — |
| `C7304` | LPTPOS | LPTPOS; PRTFLG | — |
| `C7323` | TTYPOS | — | — |
| `C7331` | PRTFLG | DAC+2; LPTPOS; TTYPOS; VALTYP | — |
| `C7374` | — | HL | — |
| `C739A` | FILNAM; NLONLY | NLONLY | — |
| `C73E5` | HL; INTFLG; MCLLEN; MCLPTR; PRSCNT; SAVSP; SP; VOICEN | HL; MCLFLG; MCLLEN; MCLPTR; MCLTAB; PRSCNT; SAVSP; VOICEN | — |
| `C7507` | PRSCNT | PRSCNT | — |
| `C7510` | VOICEN | — | — |
| `C7521` | VOICEN | — | — |
| `C7586` | HL | HL | — |
| `C759E` | HL | HL | — |
| `C75C8` | — | HL | — |
| `C75FC` | HL | HL; SAVVOL | — |
| `C763E` | HL; SAVVOL; SP | HL | — |
| `C7766` | CSRY; HL; SP | — | — |
| `C77E8` | HL | HL | — |
| `C7810` | — | INTCNT; INTVAL | — |
| `C785C` | — | HL | — |
| `C786C` | CSRY; DE; HL; JIFFY; SP | HL | — |
| `C7911` | MUSICF | JIFFY | — |
| `C7980` | FORCLR | ATRBYT; BDRCLR; FORCLR | — |
| `C79CC` | LINLEN; RG1SAV | CLIKSW; NTMSXP; RG1SAV | — |
| `C7A48` | DSCTMP+1; HL; SCRMOD; SP | — | — |
| `C7AA0` | SCRMOD; SP | — | — |
| `C7B37` | hl | — | — |
| `C7B5A` | SCRMOD; hl; sp | hl | — |
| `C7BE2` | sp | — | — |
| `C7C76` | BOTTOM; CGTABL | BOTTOM; BUFMIN; CGPNT+1; CSRY; ENDBUF; HIMEM; HL; KBFMIN; MEMSIZ; NLONLY; PRMPRV; STKTOP; TXTTAB; VARTAB+1 | — |
| `C7D29` | STKTOP; VARTAB | CNSDFG | — |
| `C7D5D` | HL | HL | — |
| `C7D75` | $8000+8; DE; HL; SP; VARTAB | BASROM; HL; TXTTAB; VARTAB | — |
| `C7E2D` | HL | — | — |
| `C7E4B` | — | TEMP | — |
| `C7E6B` | $A8; 256+9+2; HIMEM; HL; IX; MAXFIL; MEMSIZ; STKTOP; VARTAB | FILTAB; HL; MAXFIL; MEMSIZ; NULBUF; STKTOP | OUT ($A8),A |
| `C7FB7` | HL | HL | — |
| `C7FCB` | D.FFFF | D.FFFF | — |
