import re
import urllib.request
from urllib.parse import urljoin

BASE = "https://brainstellar.com/"
ALBUMS = ["easy", "medium", "hard", "deadly", "probability", "discrete", "strategy", "general"]


def fetch(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception:
        return 0, ""


def main():
    found = set()
    for album in ALBUMS:
        st, html = fetch(urljoin(BASE, f"puzzles/{album}/"))
        if st == 200:
            ids = re.findall(rf"/puzzles/{album}/(\d+)", html)
            found.update((album, int(i)) for i in ids)
            print(album, len(ids), "from listing")

    # probe numeric /puzzles/N
    for n in list(range(1, 250)) + list(range(200, 240)) + list(range(1000, 1035)):
        st, html = fetch(urljoin(BASE, f"puzzles/{n}"))
        if st == 200 and "Hint" in html:
            found.add((None, n))
    print("total unique ids", len(found))
    print(sorted(found, key=lambda x: x[1])[:30], "...", len(found))


if __name__ == "__main__":
    main()
