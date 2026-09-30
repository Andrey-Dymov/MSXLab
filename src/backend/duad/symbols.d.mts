/** Complete logical CPU memory image, exactly 65,536 bytes. */
export type CpuMemory = ArrayLike<number>;
export interface DuadSymbol { address: number; name: string; }
export interface SymbolRange { start: number; end: number; }
export interface SymbolsOptions {
  symbols?: readonly DuadSymbol[];
  symbolRanges?: readonly SymbolRange[];
  freeBytes?: number;
  capacity?: number;
  sortInitial?: boolean;
}
export interface SymbolSearchResult { found: boolean; index: number; }
export interface SymbolsMemoryOptions extends Omit<SymbolsOptions, 'symbols' | 'symbolRanges'> {
  tableStart: number;
  tableEnd: number;
  rangeStart: number;
  rangeEnd: number;
}
export function normalizeSymbolName(input: string | ArrayLike<number>): string;
export function autoSymbolName(address: number): string;
export function formatNumericAddress(address: number): string;
export function displaySymbolName(name: string | ArrayLike<number>): string;
export class Symbols {
  constructor(options?: SymbolsOptions);
  symbols: DuadSymbol[];
  symbolRanges: SymbolRange[];
  freeBytes: number;
  failed: boolean;
  search(address: number): SymbolSearchResult;
  lookup(address: number): DuadSymbol | null;
  format(address: number): string;
  insert(address: number, name: string | ArrayLike<number>): DuadSymbol | null;
  collect(address: number): DuadSymbol | null;
  clear(): void;
  deleteAddress(address: number): boolean;
  deleteName(name: string | ArrayLike<number>): boolean;
  define(address: number, name: string | ArrayLike<number>): DuadSymbol | null;
  addRange(start: number, end: number): SymbolRange | null;
  deleteRange(index: number): boolean;
  clearRanges(): void;
  records(): DuadSymbol[];
  ranges(): SymbolRange[];
  recordBytes(): number[];
  static fromMemory(memory: Uint8Array, options: SymbolsMemoryOptions): Symbols;
}
