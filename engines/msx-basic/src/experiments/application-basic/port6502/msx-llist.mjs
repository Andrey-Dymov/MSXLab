// LLIST sends the current program listing to the existing virtual printer.
// This shares LIST parsing and formatting, including its current limitations.
import {TOKENS} from './tables.mjs';

export function tryMsxLlist(state, services) {
  if (!services?.IS_MSX || state.A!==76) return false;
  const {MEM,B}=state, at=offset=>MEM[(B.TXTPTR+offset)&65535];
  if (at(1)!==TOKENS.LISTK) return false;
  services.CHRGET();services.CHRGET();
  services.io_begin_printer();
  try { services.LIST(); } finally { services.io_end_printer(); }
  return true;
}
