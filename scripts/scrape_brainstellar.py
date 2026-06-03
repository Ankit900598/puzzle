"""
Scrape ALL Brainstellar puzzles from album listings, dedupe vs local bank, emit brainstellar-all.js
"""
import html as html_lib
import json
import re
import time
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path
from urllib.parse import urljoin

BASE = "https://brainstellar.com/"
ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "scripts" / "brainstellar-scraped.json"
OUT_JS = ROOT / "brainstellar-all.js"

ALBUMS = ["easy", "medium", "hard", "deadly", "probability", "discrete", "strategy", "general"]

ALBUM_TO_CATEGORY = {
    "easy": "general",
    "medium": "general",
    "hard": "general",
    "deadly": "general",
    "probability": "probability",
    "discrete": "discrete",
    "strategy": "strategy",
    "general": "general",
}

ALBUM_TO_DIFFICULTY = {
    "easy": 1,
    "medium": 2,
    "hard": 3,
    "deadly": 4,
    "probability": 2,
    "discrete": 3,
    "strategy": 3,
    "general": 2,
}

ALBUM_WORDS = {
    "easy", "medium", "hard", "deadly", "probability", "discrete",
    "strategy", "general", "puzzles", "auto", "light", "dark",
}

NAV_NOISE = re.compile(
    r"Easy Medium Hard Deadly Auto Light Dark\s*"
    r"\|?\s*BRAINSTELLAR\s*"
    r"(?:general puzzles\s*)?",
    re.I,
)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; PuzzleCoach/1.0)"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", errors="replace")


def normalize(text):
    if not text:
        return ""
    t = html_lib.unescape(text).lower()
    t = re.sub(r"[^\w\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def similarity(a, b):
    na, nb = normalize(a), normalize(b)
    if not na or not nb:
        return 0.0
    if len(na) > 40 and len(nb) > 40 and (na in nb or nb in na):
        return 0.85
    return SequenceMatcher(None, na, nb).ratio()


def collect_puzzle_entries():
    """Returns list of {album, id, url} — one URL per puzzle id (first album wins)."""
    by_id = {}
    for album in ALBUMS:
        try:
            page = urljoin(BASE, f"puzzles/{album}/")
            html = fetch(page)
            ids = sorted(set(int(x) for x in re.findall(rf"/puzzles/{album}/(\d+)", html)))
            for pid in ids:
                if pid not in by_id:
                    by_id[pid] = {
                        "album": album,
                        "brainstellar_id": pid,
                        "url": f"{BASE}puzzles/{album}/{pid}",
                    }
            print(f"  {album}: {len(ids)} puzzles")
        except Exception as e:
            print(f"  warn {album}: {e}")
    return list(by_id.values())


def clean_tail(text):
    text = re.sub(r"\s*Previous\s+Next\s+Puzzle\s*$", "", text, flags=re.I)
    text = re.sub(r"\s*Next\s+Puzzle\s*$", "", text, flags=re.I)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_section(filtered, start_label, end_labels):
    start_i = None
    for i, ln in enumerate(filtered):
        if ln.lower() == start_label.lower():
            start_i = i
            break
    if start_i is None:
        return ""
    end_i = len(filtered)
    for j in range(start_i + 1, len(filtered)):
        if filtered[j].lower() in [e.lower() for e in end_labels]:
            end_i = j
            break
        if filtered[j].lower() == "comments":
            end_i = j
            break
    return " ".join(filtered[start_i + 1 : end_i]).strip()


def extract_question_from_body(filtered, title):
    title_clean = html_lib.unescape(re.sub(r"\s+", " ", title)).strip()
    # Join early lines and strip nav
    blob = " ".join(filtered[:30])
    blob = NAV_NOISE.sub("", blob)
    blob = html_lib.unescape(blob)

    low_title = title_clean.lower()
    idx = blob.lower().find(low_title)
    if idx >= 0:
        rest = blob[idx + len(title_clean) :].strip()
    else:
        rest = blob

    # Drop leading album/category/title tokens
    tokens = rest.split()
    out = []
    skipped_title = False
    for tok in tokens:
        low = tok.lower().strip("|,&;")
        if low in ALBUM_WORDS:
            continue
        if not skipped_title and low == low_title.split()[0].lower() if low_title else False:
            continue
        if not skipped_title and low_title.lower() in " ".join(out).lower():
            skipped_title = True
        out.append(tok)
        if " ".join(out).count("?") >= 1 and len(out) > 12:
            break

    q = " ".join(out)
    # Trim to first full question block (up to Hint if present)
    if " Hint " in q:
        q = q.split(" Hint ")[0]
    # Prefer text from first capital letter sentence after noise
    m = re.search(
        r"((?:[A-Z0-9][^.?!]*[.?!]\s*){1,6}[A-Z][^.?!]*\?[^?]*)",
        q,
    )
    if m:
        q = m.group(1).strip()
    elif "?" in q:
        q = q[: q.rfind("?") + 1]

    return clean_tail(q)


def strip_html(fragment):
    t = re.sub(r"<[^>]+>", " ", fragment)
    t = html_lib.unescape(t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def parse_puzzle_html(html_page, entry):
    html_clean = re.sub(r"<script[^>]*>.*?</script>", "", html_page, flags=re.S | re.I)
    html_clean = re.sub(r"<style[^>]*>.*?</style>", "", html_clean, flags=re.S | re.I)

    title_m = re.search(r"<title>([^<|]+)", html_clean, re.I)
    title = html_lib.unescape(title_m.group(1).strip()) if title_m else ""

    # Best source: meta description = puzzle statement
    meta_m = re.search(
        r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']+)["\']',
        html_clean,
        re.I,
    )
    question = strip_html(meta_m.group(1)) if meta_m else ""

    paragraphs = [strip_html(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", html_clean, re.S)]
    paragraphs = [p for p in paragraphs if len(p) > 15]

    if len(question) < 25 and paragraphs:
        question = paragraphs[0]

    hint = ""
    answer_parts = []
    state = "pre"
    for p in paragraphs:
        low = p.lower()
        if low == "hint":
            state = "hint"
            continue
        if low == "answer":
            state = "answer"
            continue
        if low in ("solution", "solutions"):
            state = "answer"
            continue
        if low == "comments":
            break
        if state == "hint" and not hint:
            hint = p
        elif state == "answer":
            answer_parts.append(p)

    # Fallback: second paragraph often hint, rest answer
    if not hint and len(paragraphs) >= 2:
        hint = paragraphs[1]
    if not answer_parts and len(paragraphs) >= 3:
        answer_parts = paragraphs[2:]

    full_answer = clean_tail(" ".join(answer_parts))

    if len(question) < 20:
        return None

    album = entry["album"]
    return {
        "brainstellar_id": entry["brainstellar_id"],
        "url": entry["url"],
        "title": title.replace("| Brainstellar Puzzles", "").strip(),
        "album": album,
        "question": question[:2200],
        "hint": (hint or "Think step by step about the constraints.")[:900],
        "answer": (full_answer or "See Brainstellar solution.")[:3000],
        "category": ALBUM_TO_CATEGORY.get(album, "general"),
        "difficulty": ALBUM_TO_DIFFICULTY.get(album, 2),
    }


def load_existing_questions():
    """Dedupe only against original questions.js — not against prior Brainstellar imports."""
    existing = []
    path = ROOT / "questions.js"
    if not path.exists():
        return existing
    text = path.read_text(encoding="utf-8")
    for m in re.finditer(r'question:\s*"((?:\\.|[^"\\])*)"', text):
        q = m.group(1).replace('\\"', '"').replace("\\n", " ")
        existing.append(q)
    return existing


def is_duplicate(question, existing, threshold=0.58):
    for ex in existing:
        if similarity(question, ex) >= threshold:
            return True
    return False


def js_escape(s):
    s = html_lib.unescape(str(s))
    return s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ").replace("\r", "")


def emit_js(puzzles):
    lines = [
        "// Full Brainstellar catalog — deduped vs questions.js",
        "// Regenerate: python scripts/scrape_brainstellar.py",
        "// Source: https://brainstellar.com/",
        "const brainstellarAll = [",
    ]
    for p in sorted(puzzles, key=lambda x: x["brainstellar_id"]):
        lines.append("    {")
        lines.append(f'        id: "bs-{p["brainstellar_id"]}",')
        lines.append(f'        brainstellarId: {p["brainstellar_id"]},')
        lines.append(f'        difficulty: {p["difficulty"]},')
        lines.append(f'        category: "{p["category"]}",')
        lines.append(f'        album: "{p["album"]}",')
        lines.append('        source: "brainstellar",')
        lines.append(f'        title: "{js_escape(p.get("title", ""))}",')
        lines.append(f'        url: "{p["url"]}",')
        lines.append(f'        question: "{js_escape(p["question"])}",')
        lines.append(f'        hint: "{js_escape(p["hint"])}",')
        lines.append(f'        answer: "{js_escape(p["answer"])}"')
        lines.append("    },")
    lines.append("];")
    OUT_JS.write_text("\n".join(lines), encoding="utf-8")


def main():
    print("Collecting puzzle IDs from all albums...")
    entries = collect_puzzle_entries()
    print(f"Unique puzzle IDs: {len(entries)}")

    existing = load_existing_questions()
    print(f"Local bank for dedup: {len(existing)} questions")

    scraped = []
    dup_count = 0
    fail_count = 0

    for i, entry in enumerate(entries):
        try:
            html_page = fetch(entry["url"])
            parsed = parse_puzzle_html(html_page, entry)
            if not parsed:
                fail_count += 1
                continue
            if is_duplicate(parsed["question"], existing):
                dup_count += 1
                continue
            scraped.append(parsed)
            existing.append(parsed["question"])
            if (i + 1) % 25 == 0:
                print(f"  {i+1}/{len(entries)} — kept {len(scraped)}, dup {dup_count}")
            time.sleep(0.12)
        except Exception as e:
            fail_count += 1
            print(f"  fail {entry['url']}: {e}")

    OUT_JSON.write_text(json.dumps(scraped, indent=2, ensure_ascii=False), encoding="utf-8")
    emit_js(scraped)
    print(f"\nDone: {len(scraped)} Brainstellar puzzles -> {OUT_JS}")
    print(f"Skipped as duplicate: {dup_count}, parse/fetch fails: {fail_count}")


if __name__ == "__main__":
    main()
