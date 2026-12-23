#!/usr/bin/env python3
"""Heuristic table cross-reference; output is not proof of missing contracts."""
import csv, re, sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
registry=(root/'docs/rom-addresses.md').read_text().split('## Исследование диапазонов')[0]
inventory=(root/'docs/rom-inventory.md').read_text()

def rows(text, n):
    return [line.split('|')[1:-1] for line in text.splitlines()
            if line.startswith('| `') and len(line.split('|')[1:-1]) >= n]

def addresses(text):
    pattern=r'\$?([0-9A-Fa-f]{4})\s*[–-]\s*\$?([0-9A-Fa-f]{4})'
    pairs=[(int(a,16),int(b,16)) for a,b in re.findall(pattern,text)]
    remainder=re.sub(pattern,' ',text)
    starts={a for a,b in pairs}|{int(a,16) for a in re.findall(r'\$?([0-9A-Fa-f]{4})(?![0-9A-Fa-f])',remainder)}
    all_addresses=set(starts)
    for first,last in pairs:
        if first<=last:all_addresses.update(range(first,last+1))
    return starts,all_addresses

def files(text):
    return set(re.findall(r'src/(?:core|rom)/([a-zA-Z0-9_-]+\.mjs)',text))

candidates=[]
for row in rows(inventory,5):
    starts,all_addresses=addresses(row[0]);candidates.append((starts,all_addresses,files(' '.join(row))))
contract_docs=[(p, p.read_text().upper()) for p in (root/'docs/research').glob('contracts*.md')]
audit_docs=[(p, p.read_text()) for p in (root/'docs/research').glob('accept-*.md')]
writer=csv.writer(sys.stdout, lineterminator="\n")
writer.writerow(['registry_range','registry_js','address_only','candidate_contract_docs','candidate_audit_docs','meaning'])
for row in rows(registry,3):
    if '../src/' not in row[1]:continue
    starts,all_addresses=addresses(row[0]);js=files(' '.join(row))
    if not any(0x4000<=x<=0x7fff for x in starts):continue
    if any((names & js) and (addrs & all_addresses) for _,addrs,names in candidates):continue
    if any(starts & beginning for beginning,_,_ in candidates):category='same_start_different_filename'
    elif any(all_addresses & addrs for _,addrs,_ in candidates):category='different_start_address_overlap'
    else:category='no_address_overlap'
    mentions=sorted(p.name for p,text in contract_docs if any(re.search(r'(?<![A-F0-9])'+f'{start:04X}'+r'(?![A-F0-9])',text) for start in starts))
    audits=sorted(p.name for p,text in audit_docs if any(name in text for name in js))
    writer.writerow([row[0].strip(),', '.join(sorted(js)),category,', '.join(mentions),', '.join(audits),'No same-file and overlapping-address row in inventory; document mentions are leads, not proof of contract'])
