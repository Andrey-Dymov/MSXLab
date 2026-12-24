// errors.c from BASIC-M6502-CPORT, translated for the separate 6502 experiment.
// Machine-facing helpers are explicit dependencies; no MSX compatibility is implied.
import {isDirectMode} from './direct-mode.mjs';
export const ERRORS = Object.freeze(['NF', 'SN', 'RG', 'OD', 'FC', 'OV', 'OM', 'US', 'BS', 'DD', '/0', 'ID', 'TM', 'LS', 'FD', 'ST', 'CN', 'UF']);
export const ERRSN = 2, ERRFC = 8, ERROM = 12;

const ERROR_DESCRIPTIONS = Object.freeze({
  NF:'NEXT без FOR', SN:'Ошибка синтаксиса', RG:'RETURN без GOSUB', OD:'Недостаточно данных для READ',
  FC:'Недопустимый аргумент функции', OV:'Переполнение числа', OM:'Недостаточно памяти',
  US:'Несуществующий номер строки', BS:'Индекс массива вне допустимых границ', DD:'Массив уже объявлен',
  '/0':'Деление на ноль', ID:'Недопустимо в прямом режиме', TM:'Несовпадение типов',
  LS:'Слишком длинная строка', FD:'Ошибка файла или канала', ST:'Слишком сложное выражение',
  CN:'Продолжение невозможно', UF:'Неизвестная функция',
});
const DETAIL_DESCRIPTIONS = Object.freeze({
  file_not_found:'Файл не найден', truncated:'Файл BLOAD обрезан',
  out_of_string_space:'Недостаточно места в строковой области',
  invalid_format:'Неверный формат файла BLOAD', invalid_range:'Неверный диапазон файла BLOAD',
  outside_vram:'Данные BLOAD выходят за пределы VRAM',
});
const DISK_ERROR_DESCRIPTIONS = Object.freeze({
  50:'Переполнение буфера записи',51:'Внутренняя ошибка диска',52:'Недопустимый номер файла',
  53:'Файл не найден',54:'Файл уже открыт',55:'Чтение за концом файла',56:'Недопустимое имя файла',
  57:'Прямая команда в файле',58:'Допустим только последовательный ввод-вывод',59:'Файл не открыт',
  60:'Ошибка таблицы размещения файлов',61:'Недопустимый режим файла',62:'Недопустимый дисковод',
  63:'Недопустимый номер сектора',64:'Файл ещё открыт',65:'Файл уже существует',66:'Диск заполнен',
  67:'Слишком много открытых файлов',68:'Диск защищён от записи',69:'Ошибка ввода-вывода диска',
  70:'Дисковод недоступен',71:'Нельзя переименовать файл на другой диск',
});

export function createErrorHandlers(state, { releaseChannel, crdo, out, stkini, recover, reportError }) {
  function INPRT() { out(' IN '); out(String(state.B.CURLIN & 0xffff)); }
  function ERROR() {
    const msxMissingOperand = state.services?.IS_MSX && state.X === 36;
    const code = ERRORS[(state.X & 0xff) >> 1];
    if (code === undefined && !msxMissingOperand) throw new RangeError('Invalid BASIC error code');
    const detail = state.msxNextErrorDetail;
    const diskNumber = state.services?.IS_MSX ? state.msxNextErrorNumber : undefined;
    state.msxNextErrorDetail = undefined;
    state.services?.msxTrapError?.(code, msxMissingOperand);
    const line = isDirectMode(state) ? null : state.B.CURLIN & 0xffff;
    reportError?.({ code: msxMissingOperand ? 'MISSING_OPERAND' : code, line,
      message: msxMissingOperand ? 'Отсутствует операнд' : (DETAIL_DESCRIPTIONS[detail?.kind] ?? DISK_ERROR_DESCRIPTIONS[diskNumber] ?? ERROR_DESCRIPTIONS[code] ?? 'Ошибка BASIC'),
      ...(diskNumber===undefined?{}:{number:diskNumber}),
      ...(detail?.kind ? {kind: detail.kind} : {}) });
    state.B.CNTWFL = (state.B.CNTWFL & 0xff) >>> 1;
    releaseChannel();
    crdo();
    const msxMessage = msxMissingOperand ? 'Missing operand' : state.services?.IS_MSX ? ({US:'Undefined line number',OV:'Overflow'})[code] : undefined;
    if (msxMessage) out(msxMessage);
    else { out('?'); out(code); }
    stkini();
    if (msxMessage) {
      if (!isDirectMode(state)) { out(' in '); out(String(state.B.CURLIN & 0xffff)); }
    } else {
      out(' ERROR');
      if (!isDirectMode(state)) INPRT();
    }
    if (state.RECOVER_ARMED) recover();
  }
  function OMERR() { state.X = ERROM; ERROR(); }
  function SNERR() { state.X = ERRSN; ERROR(); }
  function FCERR() { state.X = ERRFC; ERROR(); }
  function MISSING_OPERAND() { state.X = 36; ERROR(); }
  return { INPRT, ERROR, OMERR, SNERR, FCERR, MISSING_OPERAND };
}
