import re
import urllib.request
import html as html_lib

url = "https://brainstellar.com/puzzles/easy/1"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, timeout=30).read().decode()

# try patterns
for pat in [
    r'<p[^>]*class="[^"]*question[^"]*"[^>]*>(.*?)</p>',
    r'"question"\s*:\s*"([^"]+)"',
    r'<meta[^>]+name="description"[^>]+content="([^"]+)"',
    r'<article[^>]*>(.*?)</article>',
]:
    m = re.search(pat, html, re.S | re.I)
    if m:
        print("MATCH", pat[:40], "->", html_lib.unescape(re.sub(r"<[^>]+>", " ", m.group(1)))[:200])

ps = re.findall(r"<p[^>]*>(.*?)</p>", html, re.S)
print("p count", len(ps))
for i, p in enumerate(ps[:15]):
    t = html_lib.unescape(re.sub(r"<[^>]+>", " ", p)).strip()
    if len(t) > 40:
        print(i, t[:120])
