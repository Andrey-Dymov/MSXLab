// Input bytes survive across polls; this object is a building block for a
// real expression continuation and does not restart or evaluate statements.
export function createMsxKeyboardInput(count, readKey) {
  if (!Number.isInteger(count) || count < 1 || count > 255) throw new RangeError('INPUT$: invalid length');
  if (typeof readKey !== 'function') throw new TypeError('INPUT$: keyboard reader required');
  const bytes = new Uint8Array(count);
  let length = 0, cancelled = false;
  return {
    poll() {
      if (cancelled) throw new Error('INPUT$: cancelled');
      while (length < count) {
        const key = readKey();
        if (key === -1) return false;
        if (!Number.isInteger(key) || key < 0 || key > 255) throw new RangeError('INPUT$: invalid keyboard byte');
        bytes[length++] = key;
      }
      return true;
    },
    result() {
      if (cancelled || length !== count) throw new Error('INPUT$: incomplete');
      return bytes.slice();
    },
    cancel() { cancelled = true; bytes.fill(0); length = 0; },
  };
}
