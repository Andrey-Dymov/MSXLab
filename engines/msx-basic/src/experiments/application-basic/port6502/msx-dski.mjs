// Disk BASIC DSKI$ reads a sector into the buffer pointed to by F351/F352.
// The host supplies real sector bytes and a reserved RAM address; no disk is
// invented and no cassette audio is involved.
export function createMsxSectorReader(host,state) {
  return {
    read(drive,sector) {
      if(typeof host.readDiskSector!=='function'||typeof host.getDiskSectorBufferAddress!=='function')
        throw new Error('DSKI$: секторная модель диска или резервный буфер не подключены');
      const address=host.getDiskSectorBufferAddress(drive);
      if(!Number.isInteger(address)||address<0||address+512>65536)
        throw new Error('DSKI$: некорректный адрес буфера');
      const overlaps=(a,b)=>address<b && address+512>a;
      if(overlaps(0xf351,0xf353)||overlaps(state.B.TXTTAB,state.B.STREND)||overlaps(state.B.FRETOP,state.B.MEMSIZ))
        throw new Error('DSKI$: буфер пересекает активную память BASIC');
      const bytes=host.readDiskSector(drive,sector);
      if(!(bytes instanceof Uint8Array)||bytes.length!==512)throw new Error('DSKI$: устройство не вернуло сектор из 512 байтов');
      state.MEM.set(bytes,address);state.MEM[0xf351]=address&255;state.MEM[0xf352]=address>>>8;
      state.msxSectorBuffer=address;
      return new Uint8Array(0);
    },
    write(drive,sector) {
      if(typeof host.writeDiskSector!=='function')throw new Error('DSKO$: секторная запись не подключена');
      const address=state.MEM[0xf351]|(state.MEM[0xf352]<<8);
      if(state.msxSectorBuffer===undefined || address!==state.msxSectorBuffer)
        throw new Error('DSKO$: безопасный буфер не подготовлен через DSKI$');
      // Copy before delegating so the host cannot mutate interpreter memory.
      const bytes=state.MEM.slice(address,address+512);
      if(host.writeDiskSector(drive,sector,bytes)!==true)throw new Error('DSKO$: запись сектора не подтверждена устройством');
    },
  };
}
