// Deliberately narrow, fail-closed source subset. Not a general BASIC lexer.
import {writeExplicitMsxProgram} from './tokenized-program-write.mjs';
import {parseMsxPrintListSubset, parseMsxScalarExpressionSubset, parseMsxArgumentListSubset} from './tokenized-expression-subset.mjs';

function splitPlainStatements(statement) {
  // REM owns the rest of the line, including any colons.
  if (/^REM(?:\s|$)/i.test(statement)) return [statement];
  const segments = [];
  let quoted = false, start = 0;
  for (let i = 0; i < statement.length; i++) {
    if (statement[i] === '"') quoted = !quoted;
    else if (!quoted && statement[i] === ':') { segments.push(statement.slice(start, i).trim()); start = i + 1; }
  }
  if (quoted) throw new SyntaxError('Unterminated quote');
  segments.push(statement.slice(start).trim());
  if (segments.length > 1 && segments.some(part => !part || /^(IF|REM|DATA)(?:\s|$)/i.test(part))) {
    throw new SyntaxError('Conditional or literal compound line is unsupported');
  }
  return segments;
}

export function parseMsxSourceSubset(source) {
  if (typeof source !== 'string') throw new TypeError('Expected BASIC source text');
  const lines = [];
  for (const raw of source.split(/\r\n|\n|\r/)) {
    if (!raw.trim()) continue;
    const header = /^\s*(\d+)\s+(.*)$/.exec(raw);
    if (!header) throw new SyntaxError('Expected a numbered BASIC line');
    const number = Number(header[1]);
    const statement = header[2];
    const segments = splitPlainStatements(statement);
    if (segments.length > 1) {
      const parts = [];
      for (const segment of segments) {
        if (parts.length) parts.push({kind:'syntax',value:':'});
        parts.push(...parseMsxSourceSubset(`${number} ${segment}`)[0].parts);
      }
      lines.push({number, parts});
      continue;
    }
    let match;
    let parts;
    if ((match = /^(END|STOP|RETURN|CLS|CONT|NEXT|RESTORE|RUN|PRINT|LPRINT|RESUME|CLOSE|FILES|LFILES)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword', value:match[1].toUpperCase()}];
    } else if ((match = /^RESUME\s+(NEXT|\d+)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'RESUME'}, {kind:'syntax',value:' '}, /^NEXT$/i.test(match[1]) ? {kind:'keyword',value:'NEXT'} : {kind:'line',value:Number(match[1])}];
    } else if ((match = /^KEY\s+(ON|OFF|STOP)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'KEY'}, {kind:'syntax',value:' '}, {kind:'keyword',value:match[1].toUpperCase()}];
    } else if ((match = /^NEXT\s+([A-Z][A-Z0-9]?%?(?:\s*,\s*[A-Z][A-Z0-9]?%?)*)\s*$/i.exec(statement))) {
      for (const name of match[1].split(',')) parseMsxScalarExpressionSubset(name.trim());
      parts = [{kind:'keyword',value:'NEXT'}, {kind:'syntax',value:' '+match[1].toUpperCase()}];
    } else if ((match = /^DIM\s+([A-Z][A-Z0-9]?(?:[%!#$])?\s*\(\s*\d+\s*(?:,\s*\d+\s*)?\))\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'DIM'}, {kind:'syntax',value:' '}, ...parseMsxScalarExpressionSubset(match[1])];
    } else if ((match = /^DIM\s+(.+)$/i.exec(statement))) {
      const source = match[1];
      const item = /\s*([A-Z][A-Z0-9]?(?:[%!#$])?\s*\(\s*\d+\s*(?:,\s*\d+\s*)?\))\s*(,|$)/giy;
      const arrays = [];
      let position = 0;
      while (position < source.length) {
        item.lastIndex = position;
        const found = item.exec(source);
        if (!found || found.index !== position || (found[2] === ',' && item.lastIndex === source.length)) throw new SyntaxError('Unsupported DIM list');
        arrays.push(found[1]); position = item.lastIndex;
        if (!found[2]) break;
      }
      if (position !== source.length || arrays.length < 2) throw new SyntaxError('Unsupported DIM list');
      parts = [{kind:'keyword',value:'DIM'}, {kind:'syntax',value:' '}];
      arrays.forEach((value, index) => {
        if (index) parts.push({kind:'syntax',value:','});
        parts.push(...parseMsxScalarExpressionSubset(value));
      });
    } else if ((match = /^(READ|INPUT)\s+([A-Z][A-Z0-9]?[%!#$]?(?:\s*,\s*[A-Z][A-Z0-9]?[%!#$]?)*)\s*$/i.exec(statement))) {
      for (const name of match[2].split(',')) parseMsxScalarExpressionSubset(name.trim());
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '+match[2].toUpperCase()}];
    } else if ((match = /^INPUT\s+"([^"\r\n]*)"\s*([;,])\s*([A-Z][A-Z0-9]?[%!#$]?(?:\s*,\s*[A-Z][A-Z0-9]?[%!#$]?)*)\s*$/i.exec(statement))) {
      for (const name of match[3].split(',')) parseMsxScalarExpressionSubset(name.trim());
      parts = [{kind:'keyword',value:'INPUT'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:match[2]+match[3].toUpperCase()}];
    } else if ((match = /^(LINE\s+)?INPUT\s*#(\d+)\s*,\s*([A-Z][A-Z0-9]?[%!#$]?(?:\s*,\s*[A-Z][A-Z0-9]?[%!#$]?)*)\s*$/i.exec(statement))) {
      const channel = Number(match[2]);
      if (!Number.isSafeInteger(channel) || channel > 255) throw new RangeError(`Unsupported channel on line ${number}`);
      const names = match[3].split(',').map(name => name.trim().toUpperCase());
      if (match[1] && (names.length !== 1 || !names[0].endsWith('$'))) throw new SyntaxError('LINE INPUT requires one string variable');
      for (const name of names) parseMsxScalarExpressionSubset(name);
      parts = [];
      if (match[1]) parts.push({kind:'keyword',value:'LINE'}, {kind:'syntax',value:' '});
      parts.push({kind:'keyword',value:'INPUT'}, {kind:'syntax',value:' #'}, {kind:'integer',value:channel}, {kind:'syntax',value:','+names.join(',')});
    } else if ((match = /^LINE\s+INPUT\s+(?:"([^"\r\n]*)"\s*;\s*)?([A-Z][A-Z0-9]?\$)\s*$/i.exec(statement))) {
      parseMsxScalarExpressionSubset(match[2]);
      parts = [{kind:'keyword',value:'LINE'}, {kind:'syntax',value:' '}, {kind:'keyword',value:'INPUT'}, {kind:'syntax',value:' '}];
      if (match[1] !== undefined) parts.push({kind:'string',value:match[1]}, {kind:'syntax',value:';'});
      parts.push({kind:'syntax',value:match[2].toUpperCase()});
    } else if ((match = /^OPEN\s+"([^"\r\n]*)"\s+FOR\s+(INPUT|OUTPUT|APPEND)\s+AS\s+#(\d+)\s*$/i.exec(statement))) {
      const channel = Number(match[3]);
      if (!Number.isSafeInteger(channel) || channel > 255) throw new RangeError(`Unsupported channel on line ${number}`);
      const mode = match[2].toUpperCase();
      parts = [{kind:'keyword',value:'OPEN'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:' '}, {kind:'keyword',value:'FOR'}, {kind:'syntax',value:' '}, {kind:mode === 'INPUT' ? 'keyword' : 'syntax',value:mode}, {kind:'syntax',value:' AS #'}, {kind:'integer',value:channel}];
    } else if ((match = /^(LOAD|SAVE|MERGE)\s+"([^"\r\n]*)"(?:\s*,\s*([AR]))?\s*$/i.exec(statement))) {
      const name = match[1].toUpperCase();
      const option = match[3]?.toUpperCase();
      if (option && !((name === 'LOAD' && option === 'R') || (name === 'SAVE' && option === 'A'))) throw new SyntaxError('Unsupported file option');
      parts = [{kind:'keyword',value:name}, {kind:'syntax',value:' '}, {kind:'string',value:match[2]}];
      if (option) parts.push({kind:'syntax',value:','+option});
    } else if ((match = /^BLOAD\s+"([^"\r\n]*)"(?:\s*,\s*([RS]))?\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'BLOAD'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}];
      if (match[2]) parts.push({kind:'syntax',value:','+match[2].toUpperCase()});
    } else if ((match = /^BLOAD\s+"([^"\r\n]*)"\s*,\s*(\d+)(?:\s*,\s*(S))?\s*$/i.exec(statement))) {
      const offset = Number(match[2]);
      if (!Number.isSafeInteger(offset) || offset > 32767) throw new RangeError(`Unsupported offset on line ${number}`);
      parts = [{kind:'keyword',value:'BLOAD'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:','}, {kind:'integer',value:offset}];
      if (match[3]) parts.push({kind:'syntax',value:',S'});
    } else if ((match = /^BLOAD\s+"([^"\r\n]*)"\s*,\s*(&[HO][A-Z0-9]+)(?:\s*,\s*(S))?\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'BLOAD'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:','}, ...parseMsxScalarExpressionSubset(match[2])];
      if (match[3]) parts.push({kind:'syntax',value:',S'});
    } else if ((match = /^BSAVE\s+"([^"\r\n]*)"\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(\d+))?(?:\s*,\s*(S))?\s*$/i.exec(statement))) {
      const addresses = [Number(match[2]), Number(match[3])];
      if (match[4] !== undefined) addresses.push(Number(match[4]));
      if (addresses.some(value => !Number.isSafeInteger(value) || value > 32767)) throw new RangeError(`Unsupported address on line ${number}`);
      parts = [{kind:'keyword',value:'BSAVE'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:','}, {kind:'integer',value:addresses[0]}, {kind:'syntax',value:','}, {kind:'integer',value:addresses[1]}];
      if (match[4] !== undefined) parts.push({kind:'syntax',value:','}, {kind:'integer',value:addresses[2]});
      if (match[5]) parts.push({kind:'syntax',value:',S'});
    } else if ((match = /^BSAVE\s+"([^"\r\n]*)"\s*,\s*(&[HO][A-Z0-9]+|\d+)\s*,\s*(&[HO][A-Z0-9]+|\d+)(?:\s*,\s*(&[HO][A-Z0-9]+|\d+))?(?:\s*,\s*(S))?\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'BSAVE'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}];
      for (const address of [match[2], match[3], match[4]].filter(value => value !== undefined)) parts.push({kind:'syntax',value:','}, ...parseMsxScalarExpressionSubset(address));
      if (match[5]) parts.push({kind:'syntax',value:',S'});
    } else if ((match = /^(KILL|FILES|LFILES)\s+"([^"\r\n]*)"\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, {kind:'string',value:match[2]}];
    } else if ((match = /^NAME\s+"([^"\r\n]*)"\s+AS\s+"([^"\r\n]*)"\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'NAME'}, {kind:'syntax',value:' '}, {kind:'string',value:match[1]}, {kind:'syntax',value:' AS '}, {kind:'string',value:match[2]}];
    } else if ((match = /^CLOSE\s+#\d+(?:\s*,\s*#\d+)*\s*$/i.exec(statement))) {
      const channels = statement.replace(/^CLOSE\s+/i, '').trim().split(',').map(value => Number(value.trim().slice(1)));
      if (channels.some(value => !Number.isSafeInteger(value) || value > 255)) throw new RangeError(`Unsupported channel on line ${number}`);
      parts = [{kind:'keyword',value:'CLOSE'}, {kind:'syntax',value:' '}];
      channels.forEach((value,index) => {
        parts.push({kind:'syntax',value:index ? ',#' : '#'}, {kind:'integer',value});
      });
    } else if ((match = /^ERASE\s+([A-Z][A-Z0-9]?[%!#$]?(?:\s*,\s*[A-Z][A-Z0-9]?[%!#$]?)*)\s*$/i.exec(statement))) {
      for (const name of match[1].split(',')) parseMsxScalarExpressionSubset(name.trim());
      parts = [{kind:'keyword',value:'ERASE'}, {kind:'syntax',value:' '+match[1].toUpperCase()}];
    } else if ((match = /^SWAP\s+([A-Z][A-Z0-9]?[%!#$]?)\s*,\s*([A-Z][A-Z0-9]?[%!#$]?)\s*$/i.exec(statement))) {
      parseMsxScalarExpressionSubset(match[1]); parseMsxScalarExpressionSubset(match[2]);
      parts = [{kind:'keyword',value:'SWAP'}, {kind:'syntax',value:' '+match[1].toUpperCase()+','+match[2].toUpperCase()}];
    } else if ((match = /^(DEFINT|DEFSTR|DEFSNG|DEFDBL)\s+([A-Z](?:\s*-\s*[A-Z])?(?:\s*,\s*[A-Z](?:\s*-\s*[A-Z])?)*)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}];
      const ranges = match[2].split(',');
      ranges.forEach((range, index) => {
        if (index) parts.push({kind:'syntax',value:','});
        const letters = range.split('-').map(value => value.trim().toUpperCase());
        parts.push({kind:'syntax',value:letters[0]});
        if (letters.length === 2) parts.push({kind:'keyword',value:'-'}, {kind:'syntax',value:letters[1]});
      });
    } else if ((match = /^(SCREEN|WIDTH|COLOR)\s+(.+)$/i.exec(statement))) {
      const name = match[1].toUpperCase();
      parts = [{kind:'keyword',value:name}, {kind:'syntax',value:' '}, ...parseMsxArgumentListSubset(match[2], name === 'COLOR' ? 3 : name === 'SCREEN' ? 2 : 1, 1, name !== 'WIDTH')];
    } else if ((match = /^ERROR\s+(.+)$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'ERROR'}, {kind:'syntax',value:' '}, ...parseMsxScalarExpressionSubset(match[1])];
    } else if ((match = /^TIME\s*=\s*(.+)$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'TIME'}, {kind:'keyword',value:'='}, ...parseMsxScalarExpressionSubset(match[1])];
    } else if ((match = /^VDP\s*\(([^()]*)\)\s*=\s*(.+)$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'VDP'}, {kind:'syntax',value:'('}, ...parseMsxScalarExpressionSubset(match[1]), {kind:'syntax',value:')'}, {kind:'keyword',value:'='}, ...parseMsxScalarExpressionSubset(match[2])];
    } else if ((match = /^(POKE|VPOKE|LOCATE|OUT)\s+(.+)$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, ...parseMsxArgumentListSubset(match[2], 2, 2)];
    } else if ((match = /^(GOTO|GOSUB|RESTORE|RUN)\s+(\d+)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, {kind:'line',value:Number(match[2])}];
    } else if ((match = /^IF\s+(.+?)\s+THEN\s+(?:(GOTO)\s+)?(\d+)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'IF'}, {kind:'syntax',value:' '}, ...parseMsxScalarExpressionSubset(match[1]), {kind:'syntax',value:' '}, {kind:'keyword',value:'THEN'}, {kind:'syntax',value:' '}];
      if (match[2]) parts.push({kind:'keyword',value:'GOTO'}, {kind:'syntax',value:' '});
      parts.push({kind:'line',value:Number(match[3])});
    } else if ((match = /^IF\s+(.+?)\s+THEN\s+(.+)$/i.exec(statement))) {
      if (/^(IF|REM|DATA)\b/i.test(match[2])) throw new SyntaxError('Unsupported IF branch');
      const branch = parseMsxSourceSubset(`${number} ${match[2]}`);
      if (branch.length !== 1) throw new SyntaxError('Unsupported IF branch');
      parts = [{kind:'keyword',value:'IF'}, {kind:'syntax',value:' '}, ...parseMsxScalarExpressionSubset(match[1]), {kind:'syntax',value:' '}, {kind:'keyword',value:'THEN'}, {kind:'syntax',value:' '}, ...branch[0].parts];
    } else if ((match = /^ON\s+ERROR\s+GOTO\s+(\d+)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'ON'}, {kind:'syntax',value:' '}, {kind:'keyword',value:'ERROR'}, {kind:'syntax',value:' '}, {kind:'keyword',value:'GOTO'}, {kind:'syntax',value:' '}, {kind:'line',value:Number(match[1])}];
    } else if ((match = /^ON\s+(.+?)\s+(GOTO|GOSUB)\s+(\d+(?:\s*,\s*\d+)*)\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:'ON'}, {kind:'syntax',value:' '}, ...parseMsxScalarExpressionSubset(match[1]), {kind:'syntax',value:' '}, {kind:'keyword',value:match[2].toUpperCase()}, {kind:'syntax',value:' '}];
      for (const [index, target] of match[3].split(',').entries()) {
        if (index) parts.push({kind:'syntax',value:','});
        parts.push({kind:'line',value:Number(target.trim())});
      }
    } else if ((match = /^PRINT\s*#(\d+)\s*,\s*(.+)$/i.exec(statement))) {
      const channel = Number(match[1]);
      if (!Number.isSafeInteger(channel) || channel > 255) throw new RangeError(`Unsupported channel on line ${number}`);
      parts = [{kind:'keyword',value:'PRINT'}, {kind:'syntax',value:' #'}, {kind:'integer',value:channel}, {kind:'syntax',value:','}, ...parseMsxPrintListSubset(match[2])];
    } else if ((match = /^(PRINT|LPRINT)\s+"([^"\r\n]*)"\s*$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, {kind:'string',value:match[2]}];
    } else if ((match = /^(PRINT|LPRINT)\s+(\d+)\s*$/i.exec(statement))) {
      const value = Number(match[2]);
      if (!Number.isSafeInteger(value) || value > 32767) throw new RangeError(`Unsupported integer on line ${number}`);
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, {kind:'integer',value}];
    } else if ((match = /^(PRINT|LPRINT)\s+(.+)$/i.exec(statement))) {
      parts = [{kind:'keyword',value:match[1].toUpperCase()}, {kind:'syntax',value:' '}, ...parseMsxPrintListSubset(match[2])];
    } else if ((match = /^FOR\s+([A-Z][A-Z0-9]?%?)\s*=\s*(\d+)\s+TO\s+(\d+)(?:\s+STEP\s+(-?\d+))?\s*$/i.exec(statement))) {
      const values = [match[2], match[3], match[4]].filter(value => value !== undefined).map(Number);
      if (values.some(value => !Number.isSafeInteger(value) || Math.abs(value) > 32767)) throw new RangeError(`Unsupported integer on line ${number}`);
      parts = [{kind:'keyword',value:'FOR'}, {kind:'syntax',value:' '+match[1].toUpperCase()}, {kind:'keyword',value:'='}, {kind:'integer',value:values[0]}, {kind:'syntax',value:' '}, {kind:'keyword',value:'TO'}, {kind:'syntax',value:' '}, {kind:'integer',value:values[1]}];
      if (match[4] !== undefined) {
        parts.push({kind:'syntax',value:' '}, {kind:'keyword',value:'STEP'}, {kind:'syntax',value:' '});
        if (match[4].startsWith('-')) parts.push({kind:'keyword',value:'-'});
        parts.push({kind:'integer',value:Math.abs(values[2])});
      }
    } else if ((match = /^(?:(LET)\s+)?([A-Z][A-Z0-9]?(?:[%!#$])?\s*\([^()]*\))\s*=\s*(.+)$/i.exec(statement))) {
      parts = [];
      if (match[1]) parts.push({kind:'keyword',value:'LET'}, {kind:'syntax',value:' '});
      parts.push(...parseMsxScalarExpressionSubset(match[2]), {kind:'keyword',value:'='}, ...parseMsxScalarExpressionSubset(match[3]));
    } else if ((match = /^(?:(LET)\s+)?([A-Z][A-Z0-9]?(?:[%!#$])?)\s*=\s*(\d+|"[^"\r\n]*")\s*$/i.exec(statement))) {
      const variable = match[2].toUpperCase();
      const literal = match[3];
      const isString = literal.startsWith('"');
      if (variable.endsWith('$') !== isString) throw new SyntaxError(`Literal type mismatch on line ${number}`);
      const value = isString ? literal.slice(1, -1) : Number(literal);
      if (!isString && (!Number.isSafeInteger(value) || value > 32767)) throw new RangeError(`Unsupported integer on line ${number}`);
      parts = [];
      if (match[1]) parts.push({kind:'keyword',value:'LET'}, {kind:'syntax',value:' '});
      parts.push({kind:'syntax',value:variable}, {kind:'keyword',value:'='}, {kind:isString?'string':'integer',value});
    } else if ((match = /^(?:(LET)\s+)?([A-Z][A-Z0-9]?(?:[%!#$])?)\s*=\s*(.+)$/i.exec(statement))) {
      parts = [];
      if (match[1]) parts.push({kind:'keyword',value:'LET'}, {kind:'syntax',value:' '});
      parts.push({kind:'syntax',value:match[2].toUpperCase()}, {kind:'keyword',value:'='}, ...parseMsxScalarExpressionSubset(match[3]));
    } else if ((match = /^REM((?:\s.*)?)$/i.exec(statement))) {
      parts = [{kind:'rem',value:match[1]}];
    } else if ((match = /^DATA((?:\s.*)?)$/i.exec(statement))) {
      parts = [{kind:'data',value:match[1]}];
    } else {
      throw new SyntaxError(`Unsupported BASIC statement on line ${number}`);
    }
    lines.push({number, parts});
  }
  return lines;
}

export function writeMsxSourceSubset(source, options) {
  return writeExplicitMsxProgram(parseMsxSourceSubset(source), options);
}
