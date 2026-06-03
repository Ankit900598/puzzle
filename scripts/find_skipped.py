import json
import re
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ALBUMS = ["easy", "medium", "hard", "deadly", "probability", "discrete", "strategy", "general"]


def norm(t):
    t = t.lower()
    t = re.sub(r"[^\w\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def sim(a, b):
    na, nb = norm(a), norm(b)
    if not na or not nb:
        return 0
    if len(na) > 40 and len(nb) > 40 and (na in nb or nb in na):
        return 0.85
    return SequenceMatcher(None, na, nb).ratio()


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


existing = []
text = (ROOT / "questions.js").read_text(encoding="utf-8")
for m in re.finditer(r'question:\s*"((?:\\.|[^"\\])*)"', text):
    existing.append(m.group(1).replace('\\"', '"'))

ids_in_all = set(int(x) for x in re.findall(r"brainstellarId: (\d+)", (ROOT / "brainstellar-all.js").read_text()))

by_id = {}
for album in ALBUMS:
    html = fetch(f"https://brainstellar.com/puzzles/{album}/")
    for pid in set(re.findall(rf"/puzzles/{album}/(\d+)", html)):
        by_id[int(pid)] = album

missing = sorted(set(by_id) - ids_in_all)
print("Skipped duplicates (%d):" % len(missing))
for pid in missing:
    album = by_id[pid]
    html = fetch(f"https://brainstellar.com/puzzles/{album}/{pid}")
    meta = re.search(r'name=["\']description["\'][^>]+content=["\']([^"\']+)', html, re.I)
    q = meta.group(1) if meta else ""
    title = re.search(r"<title>([^<|]+)", html)
    title = title.group(1).strip() if title else str(pid)
    best_sim, best_ex = 0, ""
    for ex in existing:
        s = sim(q, ex)
        if s > best_sim:
            best_sim, best_ex = s, ex[:100]
    print(f"  [{pid}] {title}")
    print(f"       matched ({best_sim:.0%}): {best_ex}...")
