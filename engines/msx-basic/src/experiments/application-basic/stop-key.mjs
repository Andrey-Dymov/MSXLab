// Escape is the application's existing MSX STOP-key substitute.
export function isStopEventKey(event) {
  return !!event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat &&
    (event.key === 'Escape' || event.key === 'Pause');
}
