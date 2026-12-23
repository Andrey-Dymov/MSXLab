import { createEnvironment } from './environment.mjs';
import { PrimarySlots } from './primary-slots.mjs';
import { readBasicRenumMessageByte } from '../rom/basic-renum-message-data.mjs';
import { readBasicDrawCommandByte } from '../rom/basic-draw-command-data.mjs';

// The host explicitly identifies a fixed, unexpanded BASIC ROM slot. Overlay
// only translated data when that slot is selected; never mutate host ROM/RAM.
// This is not a mapper for bank-switching or expanded slot devices.
export function createBasicSlotEnvironment({ slots, basicRomSlot, selection = 0, vdp, psg, input } = {}) {
  if (!Array.isArray(slots) || slots.length !== 4) throw new TypeError('Expected four primary slots');
  if (!Number.isInteger(basicRomSlot) || basicRomSlot < 0 || basicRomSlot > 3) throw new RangeError('Expected BASIC ROM slot index 0–3');
  const base = slots[basicRomSlot];
  if (!base || typeof base.read !== 'function' || typeof base.write !== 'function') throw new TypeError('Expected a fixed BASIC ROM slot device');
  const mapped = slots.slice();
  mapped[basicRomSlot] = {
    read(address) {
      const translated = readBasicRenumMessageByte(address) ?? readBasicDrawCommandByte(address);
      return translated === undefined ? base.read(address) : translated;
    },
    // Writes go to the original device, preserving its ROM/mapper semantics.
    write(address, value) { base.write(address, value); },
  };
  return createEnvironment({ memory: new PrimarySlots(mapped, selection), vdp, psg, input });
}
