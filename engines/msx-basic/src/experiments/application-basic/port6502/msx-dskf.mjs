// Disk BASIC 1.x reports free allocation units, not browser quota bytes.
// The host must supply actual drive geometry/allocation information.
export function createMsxDiskInfo(host) {
  return {
    freeClusters(drive) {
      if(typeof host.getDiskFreeClusters!=='function') throw new Error('DSKF: модель свободного места диска не подключена');
      const count=host.getDiskFreeClusters(drive);
      if(count===null || count===undefined) throw new Error('DSKF: данные о дисководе недоступны');
      if(!Number.isSafeInteger(count)||count<0) throw new Error('DSKF: устройство вернуло некорректное число кластеров');
      return count;
    },
  };
}
