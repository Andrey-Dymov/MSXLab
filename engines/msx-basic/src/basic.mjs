/** Temporary demonstration parser. This does not implement the ROM routines. */
export function runBasic(source) {
  const lines = [];
  for (const rawLine of source.split(/\r?\n/)) {
    const text = rawLine.trim();
    if (!text) continue;
    const match = /^(\d+)\s*(.*)$/.exec(text);
    if (!match) throw new Error('Expected a line number');
    const number = Number(match[1]);
    const previous = lines.findIndex(line => line.number === number);
    if (previous !== -1) lines.splice(previous, 1);
    if (match[2]) lines.push({ number, statement: match[2].trim() });
  }
  lines.sort((a, b) => a.number - b.number);

  const output = [];
  for (const { statement } of lines) {
    if (/^(END|STOP)$/i.test(statement)) break;
    if (/^REM(?:\s|$)/i.test(statement) || statement.startsWith("'")) continue;
    const print = /^(?:PRINT|\?)\s*(.*)$/i.exec(statement);
    if (!print) throw new Error(`Unsupported statement: ${statement}`);
    const expression = print[1].trim();
    if (!expression) {
      output.push('');
      continue;
    }
    const string = /^"([^"]*)"$/.exec(expression);
    if (string) {
      output.push(string[1]);
      continue;
    }
    const addition = /^(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)$/.exec(expression);
    if (!addition) throw new Error(`Unsupported expression: ${expression}`);
    output.push(String(Number(addition[1]) + Number(addition[2])));
  }
  return output.join('\n') + (output.length ? '\n' : '');
}
