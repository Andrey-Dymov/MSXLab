#!/usr/bin/env python3
"""Index entry points and static external references in the annotated MSX1 listing."""
import argparse
import collections
import hashlib
import json
from pathlib import Path
import re

LABEL = re.compile(r'^([A-Z][0-9A-F]{4}):')
ADDRESS_LABEL = re.compile(r'^([CJ])([0-9A-F]{4})$')
EXTERNAL = re.compile(r'^\s*EXTERN\s+([A-Z][A-Z0-9_]*)')
INSTRUCTION = re.compile(r'\b(CALL|JP|JR|RST)\s+(?:(?:NZ|Z|NC|C|PO|PE|P|M)\s*,\s*)?([A-Z_][A-Z0-9_]*)\b')
HOOK = re.compile(r'\bH_[A-Z0-9_]+\b')


def inspect_file(path):
    lines = path.read_text().splitlines()
    externals = {m.group(1) for line in lines if (m := EXTERNAL.match(line))}
    labels, calls, hooks = [], [], []
    current, routine = None, None
    for number, line in enumerate(lines, 1):
        match = LABEL.match(line)
        if match:
            current = match.group(1)
            if current.startswith('C'):
                routine = current
            if ADDRESS_LABEL.fullmatch(current):
                preface = []
                for previous in reversed(lines[max(0, number - 8):number - 1]):
                    if LABEL.match(previous):
                        break
                    if 'Subroutine' in previous:
                        preface.append(previous.split('Subroutine', 1)[1].strip())
                        break
                labels.append({'label': current, 'address': int(current[1:], 16),
                               'line': number, 'kind': current[0],
                               'purpose_hint': preface[0] if preface else None})
        code = line.partition(';')[0]
        if match := INSTRUCTION.search(code):
            operation, target = match.groups()
            calls.append({'line': number, 'owner': current, 'routine_hint': routine,
                          'operation': operation, 'target': target,
                          'external': target in externals})
        for hook in HOOK.findall(code):
            hooks.append({'line': number, 'owner': current, 'routine_hint': routine, 'hook': hook})
    return {'file': path.name, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            'line_count': len(lines), 'labels': labels, 'calls': calls, 'hooks': hooks,
            'externals': sorted(externals)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('listing_dir', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    results = [inspect_file(args.listing_dir / name) for name in ('basic1.asm.txt', 'basic2.asm.txt')]
    result = {'source_revision': '69710da4868c601c8166aea775df78a451bd6967',
              'method': 'Static source index; nearest C label is a hint, not a proven caller. '
                        'Hooks and indirect calls are not resolved. Labels and names are not verified ROM addresses.',
              'files': results}
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
    for item in results:
        print(item['file'], 'C/J labels:', len(item['labels']),
              'calls:', len(item['calls']), 'external:', sum(call['external'] for call in item['calls']),
              'hook references:', len(item['hooks']))


if __name__ == '__main__':
    main()
