"""Measure wiki ontology health over pages/*.md (read-only).

Usage: python -X utf8 -B docs/audit/measure.py
Prints type/project/relation/tag counts, alias collisions, unresolved and
one-directional links, constant fields and filename/title drift. Numbers in
docs/audit/2026-11-27-architecture-ontology.md come from this script.
"""
import collections as C, glob, os, re, yaml

def slug(s): return re.sub('[^a-z0-9]+', '-', s.lower()).strip('-')

P = []
for f in glob.glob('pages/*.md'):
    _, fm, body = open(f, encoding='utf-8').read().split('---', 2)
    d = yaml.safe_load(fm); d['_f'] = os.path.basename(f); d['_body'] = body; P.append(d)
print('pages', len(P)); print('types', C.Counter(p['type'] for p in P))
al = {}
for p in P:
    for a in [p['title']] + (p.get('aliases') or []): al.setdefault(a.lower(), set()).add(p['_f'])
col = {k: sorted(v) for k, v in al.items() if len(v) > 1}
print('alias collisions', len(col)); [print('  ', k, v) for k, v in col.items()]
links = [(p, l) for p in P for l in p.get('links') or []]
rel = C.Counter(l['relation'] for _, l in links); print('relation types', len(rel), rel.most_common(30))
print('links', len(links), 'unresolved', [l['target'] for _, l in links if l['target'].lower() not in al])
titles = {p['title'].lower(): p for p in P}
print('one-directional', sum(1 for p, l in links if (q := titles.get(l['target'].lower())) and not any(x['target'].lower() == p['title'].lower() for x in q.get('links') or [])))
print('projects', C.Counter(x for p in P for x in p.get('projects') or []).most_common())
tags = C.Counter(x for p in P for x in p.get('tags') or []); print('tags', len(tags), 'singletons', sum(v == 1 for v in tags.values()))
for k in ('confidence', 'status', 'canonicity'): print(k, C.Counter(p.get(k) for p in P).most_common(5))
print('filename drift', [p['_f'] for p in P if p['_f'] != f"{slug(p['type'])}--{slug(p['title'])}.md"])
