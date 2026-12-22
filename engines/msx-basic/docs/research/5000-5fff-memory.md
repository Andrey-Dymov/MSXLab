# Явные обращения к памяти $5000–$5FFF

Автоматический указатель инструкций исходного листинга `basic2.asm.txt`. Метка C — ближайший предыдущий кандидат, а не доказанная граница процедуры. Адреса через HL/DE/BC/IX и т. п. зависят от состояния. CALL и косвенные вызовы могут менять другие ячейки. Блочные команды и доступ через стек здесь не раскрыты. Подробный контракт определять вручную и проверять на ROM.

| Предыдущая C-метка | Явное чтение | Явная запись | Прямые порты |
|---|---|---|---|
| `C501D` | DAC+2; FUNACT; HL; PRMLEN; PRMLN2; PRMSTK; SP; TEMP2; TEMP3; VALTYP | FUNACT; HL; NOFUNS; PRMLEN; PRMLN2; PRMSTK; SUBFLG; TEMP2; TEMP3; VALTYP | — |
| `C517A` | DE | HL | — |
| `C5193` | CURLIN | — | — |
| `C51A1` | HL | SUBFLG | — |
| `C51C9` | LINLEN; OLDSCR | CLMLST; LINL32; LINL40; LINLEN | — |
| `C5229` | — | PRTFLG | — |
| `C522E` | HL; SP | CURLIN; DOT | — |
| `C527B` | HL | — | — |
| `C5284` | BC; DORES; HL | BC; DORES | — |
| `C52FB` | DORES | DORES | — |
| `C5305` | CONLO; CONSAV; CONTYP; DORES; HL | BC | — |
| `C53AE` | HL | BC | — |
| `C53B5` | BC; CONTXT; CONTYP | BC | — |
| `C53E2` | SP | — | — |
| `C5405` | DE; VARTAB | ARYTAB; BC; STREND; VARTAB | — |
| `C541C` | HL | — | — |
| `C5423` | — | DE | — |
| `C5468` | HL; SP | — | — |
| `C54C4` | HL; SP | HL | — |
| `C54EA` | PTRFLG | — | — |
| `C54F6` | CONTXT; HL; PTRFLG; TXTTAB | PTRFLG | — |
| `C5583` | — | HL | — |
| `C558C` | HL; SP | — | — |
| `C5597` | VALTYP | — | — |
| `C55A8` | DE; HL; MCLFLG; MCLTAB | DE; DEVICE; MCLLEN; MCLPTR; MCLTAB | — |
| `C56EE` | HL; MCLPTR | HL; MCLPTR | — |
| `C570B` | HL; MCLPTR | HL; MCLPTR | — |
| `C575A` | — | DE | — |
| `C5782` | MCLLEN; MCLPTR; SP | — | — |
| `C579C` | HL | — | — |
| `C57AB` | GRPACX; GRPACY; HL | GRPACX; GRPACY; GXPOS; GYPOS | — |
| `C57E5` | BAKCLR | — | — |
| `C57EA` | FORCLR; GRPACX; GRPACY; GXPOS; GYPOS | GRPACX; GRPACY; GXPOS; GYPOS | — |
| `C584D` | FORCLR | — | — |
| `C5871` | GXPOS | — | — |
| `C5883` | GYPOS | — | — |
| `C588E` | GYPOS | GYPOS | — |
| `C589B` | GXPOS; SP | GXPOS | — |
| `C58FC` | GRPACX; GRPACY; GXPOS; GYPOS | GXPOS; GYPOS | — |
| `C593C` | MAXDEL; MINDEL; SP | MAXDEL; MAXUPD+1; MINDEL; MINUPD+1 | — |
| `C59BC` | SCRMOD | — | — |
| `C59C5` | ATRBYT; CSAVEA; CSAVEM; LOHADR; LOHCNT; LOHDIR; LOHMSK; MOVCNT; PDIREC; SKPCNT | LOHADR; LOHCNT; LOHDIR; LOHMSK; PDIREC | — |
| `C5AC2` | LFPROG; PDIREC; RTPROG | — | — |
| `C5AD3` | SP | — | — |
| `C5ADC` | — | MOVCNT; RTPROG; SKPCNT | — |
| `C5AED` | CSAVEA; CSAVEM | CSAVEA; CSAVEM; LFPROG | — |
| `C5B11` | CLINEF; CRCSUM; GXPOS; SP | ASPECT; CENCNT; CLINEF; CNPNTS; CPLOTF; CRCSUM; CSCLXY; CSTCNT; GXPOS | — |
| `C5BFA` | CSCLXY | — | — |
| `C5C06` | CNPNTS; CPCNT; CXOFF | CPCNT; CPCNT8; CXOFF; CYOFF | — |
| `C5C48` | CENCNT; CLINEF; CNPNTS; CPCNT; CPCNT8; CPLOTF; CSTCNT; CXOFF; CYOFF | CPCNT8; CXOFF; CYOFF | — |
| `C5CCD` | GRPACX; GRPACY | GXPOS; GYPOS | — |
| `C5CDC` | GRPACX; GRPACY | — | — |
| `C5CEB` | ASPECT | — | — |
| `C5D17` | CNPNTS; HL; SP | HL | — |
| `C5D6E` | SCRMOD | DRWFLG; MCLFLG | — |
| `C5DD8` | DRWANG; DRWFLG | DRWFLG; GRPACX; GRPACY | — |
| `C5E46` | HL | HL | — |
| `C5E4E` | — | DRWANG | — |
| `C5E59` | — | DRWSCL | — |
| `C5E66` | DRWSCL | — | — |
| `C5EA4` | ARYTA2+0; ARYTA2+1; ARYTAB; DE; HL; NOFUNS; PRMFLG; PRMLEN; SUBFLG; VALTYP; VARTAB | ARYTA2; DIMFLG; PRMFLG; SUBFLG; VALTYP | — |
| `C5F5D` | ARYTAB; DAC+2; DIMFLG; FLGINP; HL; SP; STREND; TEMP2; TEMP3; VALTYP | ARYTAB; DAC+0; DAC+2; DIMFLG; FLGINP; HL; STREND; TEMP2; TEMP3 | — |
