"""Dialog coverage check for reconciled games (read-only).

Usage (repo root): python -X utf8 -B lore/coverage.py [--min 10] [queue-id ...]
For each game row (default: every reconciled game with a cached extract in
lore/cache/games/), lists scenes (a map or common event) with at least --min lines
of dialog that no claim in lore/claims/<id>.jsonl cites. Comments and choices
don't count toward the line total. Run it before closing a game.
For a duplicate project name, extract to lore/cache/games/<queue-id>.txt. An uncited scene is
either a gap to harvest or something to dismiss explicitly in the queue note
("Map050 exit prompts only").
"""
import collections, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv):
    mn = int(argv[argv.index("--min") + 1]) if "--min" in argv else 10
    ids = [a for a in argv if re.fullmatch(r"[0-9a-f]{10}", a)]
    rows = [json.loads(l) for l in open(os.path.join(ROOT, "lore/queue.jsonl"), encoding="utf-8") if l.strip()]
    rows = [r for r in rows if r["ext"] == "game" and (r["id"] in ids if ids else r["status"] == "reconciled")]
    total = 0
    for r in rows:
        cache_dir = os.path.join(ROOT, "lore", "cache", "games")
        expected = os.path.normcase(os.path.normpath(r["path"]))
        lines_from_cache = None
        for filename in (r["id"] + ".txt", os.path.basename(r["path"]) + ".txt"):
            path = os.path.join(cache_dir, filename)
            if not os.path.isfile(path):
                continue
            with open(path, encoding="utf-8", errors="replace") as dump:
                heading = dump.readline().rstrip()
                match = re.search(r"  \((.*)\)$", heading)
                if match and os.path.normcase(os.path.normpath(match.group(1))) == expected:
                    lines_from_cache = dump.readlines()
                    break
        if lines_from_cache is None:
            print(f"-- {r['id']} {r['path']}: no matching extract cached (run lore/extract_game.py)")
            continue
        lines, names, first = collections.Counter(), {}, {}
        for l in lines_from_cache:
            m = re.match(r'^\[((?:Map|CE|Troop)\d+) "([^"]*)"[^\]]*\] (.*)', l)
            if m and not m.group(3).startswith("["):
                lines[m.group(1)] += 1
                names[m.group(1)] = m.group(2)
                first.setdefault(m.group(1), m.group(3)[:70])
        cf = os.path.join(ROOT, "lore/claims", r["id"] + ".jsonl")
        claims = open(cf, encoding="utf-8").read() if os.path.exists(cf) else ""
        def cited(k):
            # Accept the extract's locator (CE7, Map012) and the source-file forms claims use
            # (CommonEvents.json#7, Troops.json#14, Map012.json, Map0012.lmu).
            kind, num = re.match(r"(Map|CE|Troop)(\d+)", k).groups()
            n = int(num)
            pats = [re.escape(k) + r"(?!\d)"]
            if kind == "CE":
                pats.append(r"CommonEvents?\.(?:json|rvdata2?|rxdata)#0*%d(?!\d)" % n)
            elif kind == "Troop":
                pats.append(r"Troops?\.(?:json|rvdata2?|rxdata)#0*%d(?!\d)" % n)
            else:
                pats.append(r"Map0*%d\.(?:json|lmu|rvdata2?|rxdata)" % n)
            return any(re.search(p, claims) for p in pats)
        miss = [(k, v) for k, v in lines.most_common() if v >= mn and not cited(k)]
        if miss:
            total += len(miss)
            print(f"{r['id']} {r['path']}")
            for k, v in miss:
                print(f"   {k} \"{names[k]}\" {v} lines: {first[k]}")
    print(f"{len(rows)} games checked, {total} uncited scenes with >= {mn} dialog lines")


if __name__ == "__main__":
    main(sys.argv[1:])
