# MSX BASIC source

Independent ES modules implementing the approved roadmap in `../docs/PLAN.md`. A04 establishes device and runtime contracts before dependent implementation tasks.

`index.mjs` exports `createEnvironment`, `Memory` and `DeviceNotImplementedError` without browser dependencies. `createEnvironment({ memory, vdp, psg, input })` accepts independently implemented devices. Memory provides `read(address)` and `write(address, value)`; the default is the existing flat 64 KiB `Memory` and supports named aliases and live buffers.

The VDP contract has `readVram(address)`, `writeVram(address, value)` and `writeRegister(index, value)`. PSG has `readRegister(index)` and `writeRegister(index, value)`. Input has `readKeyboardRow(row)` and `readJoystick(port)`. Missing devices expose these methods and throw `DeviceNotImplementedError` when called, so unsupported hardware cannot silently produce invented values. Injected devices keep their identity and state. These initial host-facing contracts are subject to refinement as the ROM and hardware are studied.

No slot mapping, ROM protection, VDP, PSG, keyboard or joystick hardware behaviour is implemented by this environment. BASIC routines are transferred and validated separately against the original ROM.

`createBasicSlotEnvironment({ slots, basicRomSlot, selection, vdp, psg, input })` is an explicit opt-in for the existing four-primary-slot model. It exposes the translated RENUM message only when the host-designated, fixed BASIC ROM slot is selected; it never writes the ROM or modifies the caller's slot array. All other reads and writes go to the host's slot device. The host must supply an unexpanded, non-bank-switching ROM device and control primary-slot selection. This does not populate other ROM data, implement an expanded slot, or complete BASIC startup. The ordinary `createEnvironment` remains unchanged.
