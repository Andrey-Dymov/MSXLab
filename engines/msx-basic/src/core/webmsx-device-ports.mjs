// Adapter to an already loaded WebMSX machine. No Z80 execution or device
// source is embedded here; the host owns WebMSX lifecycle and clocking.
export function createWebMsxDevicePorts(machine, { bus } = {}) {
  const vdp = machine?.vdp, psg = machine?.psg;
  if (!vdp || !psg || !['input98','input99','output98','output99'].every(k => typeof vdp[k] === 'function') || !['inputA2','outputA0','outputA1'].every(k => typeof psg[k] === 'function')) {
    throw new TypeError('Expected an initialized WebMSX machine with VDP and PSG');
  }
  return {
    read(port) {
      switch (port) {
        case 0x98: return vdp.input98();
        case 0x99: return vdp.input99();
        case 0xa2: return psg.inputA2();
        case 0xa8: case 0xa9: case 0xaa:
          if (typeof bus?.input === 'function') return bus.input(port);
          throw new TypeError('WebMSX bus required for PPI input');
        default: throw new RangeError(`Unsupported WebMSX input port ${port}`);
      }
    },
    write(port, value) {
      if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Port value must be a byte');
      switch (port) {
        case 0x98: vdp.output98(value); break;
        case 0x99: vdp.output99(value); break;
        case 0xa0: psg.outputA0(value); break;
        case 0xa1: psg.outputA1(value); break;
        case 0xa8: case 0xaa: case 0xab:
          if (typeof bus?.output !== 'function') throw new TypeError('WebMSX bus required for PPI output');
          bus.output(port, value); break;
        default: throw new RangeError(`Unsupported WebMSX output port ${port}`);
      }
    },
  };
}
