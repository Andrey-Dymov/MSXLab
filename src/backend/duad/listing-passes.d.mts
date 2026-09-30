import type { CpuMemory, DuadSymbol, SymbolRange, SymbolsOptions } from './symbols.mjs';
import type { TypedDataType } from './data-listing.mjs';
import type { DecodedInstruction } from './decoder.mjs';
export type ListingRange = SymbolRange | { address: number; end: number };
export type ListingTypedRange = ListingRange & { type: TypedDataType };
export interface ListingOptions extends Omit<SymbolsOptions, 'symbolRanges'> {
  start: number;
  end: number;
  offset?: number;
  symbolRanges?: readonly ListingRange[];
  typedRanges?: readonly ListingTypedRange[];
  sourceMode?: boolean;
  symbolizeImmediate16?: boolean;
  limit?: number;
}
export type ListingStopReason = 'end' | 'limit' | 'symbol-table-overflow' | 'original-cursor-did-not-advance' | 'original-cursor-moved-backwards' | 'typed-range-did-not-advance';
export type ListingRowKind = 'org' | 'separator' | 'equ-external' | 'equ-data-byte' | 'data' | 'instruction' | 'equ-instruction-byte' | 'end';
export interface ListingRow {
  address: number;
  bytes: number[];
  length: number;
  text: string;
  kind: ListingRowKind;
  showAddress: boolean;
  /** Preserved original buffer text, including original formatting defects. */
  rawText: string;
  /** Logical presentation without the data generators' formatting defects. */
  logicalText: string;
  /** Rendered output (address and opcode columns in screen mode). */
  outputText: string;
  originalText?: string;
  originalPrefix?: string;
  directiveText?: string;
  label?: string;
  equ?: boolean;
  reserved?: boolean;
  displayAddress?: number;
  quirks?: string[];
  target?: number;
  supported?: boolean;
  nextAddress?: number;
  originalCursor?: number;
  inspectedBytes?: number;
}
export interface CollectedSymbols {
  symbols: DuadSymbol[];
  instructions: DecodedInstruction[];
  nextAddress: number;
  reason: ListingStopReason;
  quirks: string[];
  success: boolean;
}
export interface GeneratedListing {
  rows: ListingRow[];
  text: string;
  sourceText: string;
  rawText: string;
  symbols: DuadSymbol[];
  nextAddress: number;
  reason: ListingStopReason;
  instructionCount: number;
}
/** Original command 1 clears existing symbols before collecting eligible references. */
export function collectSymbols(memory: CpuMemory, options: ListingOptions): CollectedSymbols;
/** Original command 2 / W generates a listing with existing symbols and data ranges. */
export function generateListing(memory: CpuMemory, options: ListingOptions): GeneratedListing;
/** Explicitly destructive collection followed by generation using the new symbols. */
export function analyzeAndList(memory: CpuMemory, options: ListingOptions): { collected: CollectedSymbols; listing: GeneratedListing };
/** Public panel API aliases. */
export type ListingResult = GeneratedListing;
export type SymbolRecord = DuadSymbol;
export type TypedRange = ListingTypedRange;
