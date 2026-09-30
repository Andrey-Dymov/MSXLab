import type { CpuMemory } from './symbols.mjs';
export type AddressOperandKind = 'jump' | 'call' | 'memory' | 'immediate' | 'relative';
export interface DecoderOptions {
  offset?: number;
  limit?: number;
  symbolizeImmediate16?: boolean;
  symbols?: ReadonlyMap<number, string> | Readonly<Record<number, string>>;
  formatAddress?: (value: number, context?: { kind: string }) => string;
  formatByte?: (value: number) => string;
}
export interface DecodedInstruction {
  text: string;
  length: number;
  supported: boolean;
  address: number;
  bytes: number[];
  nextAddress: number;
  originalCursor: number;
  inspectedBytes: number;
  target?: number;
  quirks?: string[];
}
export function decodeDuad(bytes: ArrayLike<number>, options?: DecoderOptions & { address?: number }): DecodedInstruction;
export function decodeDuadAt(memory: CpuMemory, address: number, options?: DecoderOptions): DecodedInstruction;
export function decodeDuadRange(memory: CpuMemory, start: number, end: number, options?: DecoderOptions): DecodedInstruction[];
