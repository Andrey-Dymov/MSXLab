// 65535 is outside the MSX BASIC program-line range 0..65529.
export function isDirectMode(state) {
  return state.services?.IS_MSX ? (state.B.CURLIN & 65535) === 65535 : (state.B.CURLIN >>> 8) === 255;
}
export function setDirectMode(state) {
  state.B.CURLIN = state.services?.IS_MSX ? 65535 : ((state.B.CURLIN & 255) | 0xff00);
}
