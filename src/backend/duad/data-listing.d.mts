import type { CpuMemory, DuadSymbol } from './symbols.mjs';
export type TypedDataType = number | 'DB' | 'DW' | 'MSG' | 'DS' | 'DEFS' | 'STRING' | 'BYTES' | 'WORDS' | 'RESERVE' | 'DATA DB' | 'DATA DW' | 'DATA MSG';
export interface TypedDataRange { start: number; end: number; type: TypedDataType; }
export type DataSymbols = readonly DuadSymbol[] | ReadonlyMap<number, string | DuadSymbol> | Readonly<Record<number, string | DuadSymbol>>;
export interface TypedDataOptions {
  offset?: number;
  symbols?: DataSymbols;
  sourceMode?: boolean;
  limitEnd?: number;
  /** Accepted for compatibility; original DEFW always formats numerically. */
  formatWord?: (value: number) => string;
  formatByte?: (value: number) => string;
}
export interface TypedDataRow {
  address: number;
  bytes: number[];
  text: string;
  length: number;
  originalText: string;
  originalPrefix: string;
  label?: string;
  equ?: boolean;
  reserved?: boolean;
  displayAddress?: number;
  quirks?: string[];
}
export function dataHex(value: number, width: number): string;
export function printableDataByte(value: number): boolean;
export function generateTypedRange(memory: CpuMemory, options: TypedDataOptions & TypedDataRange): TypedDataRow[];
export function consumeTypedRange(memory: CpuMemory, address: number, range: TypedDataRange, options?: TypedDataOptions): { rows: TypedDataRow[]; nextAddress: number };
export function findTypedRange<T extends TypedDataRange>(address: number, ranges: readonly T[]): T | null;
