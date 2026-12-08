"""Read public detail pages. Retain aggregate counts only. Never submit a search form."""

from source import *
import re, bs4


def day(text):
    m = re.search(r"[A-Za-z]+ \d{1,2}, \d{4}", text)
    return dt.datetime.strptime(m[0], "%B %d, %Y").date().isoformat() if m else ""


def parse(id, raw):
    if not raw.strip():
        return None
    s = bs4.BeautifulSoup(raw, "html.parser")
    h = s.select_one("main h1")
    if not h or not h.get_text(strip=True).startswith(id + " "):
        raise ValueError("Unexpected petition page")
    events = {
        a.get_text(" ", strip=True): a.find_next_sibling("dd").get_text(" ", strip=True)
        for a in s.select(".history-section dt")
    }
    opened = next(
        (v for k, v in events.items() if k.startswith("Open for signature")), ""
    )
    deadline = next(
        (
            v
            for k, v in events.items()
            if "for signature" in k and k != "Open for signature"
        ),
        "",
    )
    titles = [a.get_text(" ", strip=True) for a in s.select("main h2")]
    total = int(
        next(
            re.sub(r"\D", "", a)
            for a in titles
            if re.fullmatch(r"[\d,\s]+ signatures?", a, re.I)
        )
    )
    provinces = {}
    for tr in s.select("table.epetition-table tbody tr"):
        cells = [a.get_text(" ", strip=True) for a in tr.select("td,th")]
        if len(cells) == 2:
            provinces[cells[0]] = int(cells[1].replace(",", ""))
    if not day(opened) or not day(deadline):
        raise ValueError("Missing filing dates " + str(list(events)))
    return dict(
        id=id,
        subject=h.get_text(" ", strip=True)[len(id) :].strip().strip("()"),
        keywords=[a.get_text(" ", strip=True) for a in s.select(".pi-keywords a")],
        opened=day(opened),
        deadline=day(deadline),
        closeLabel=deadline,
        response=day(events.get("Government response tabled", "")),
        presented=day(events.get("Presented to the House of Commons", "")),
        total=total,
        regions=provinces,
    )


def merge(previous, current, at):
    counts = previous.get("history", [])[:]
    if not counts or counts[-1] != [at[:10], current["total"]]:
        counts.append([at[:10], current["total"]])
    return dict(current, checked=at, history=counts)


def run():
    cfg = read(ROOT / "web/config.json")
    p = OUT / "index.json"
    old = read(p) if p.exists() else {}
    items = {r["id"]: r for r in old.get("items", [])}
    cursor = old.get("cursor", cfg["discoveryStart"])
    at = now()
    watch = set(cfg["watch"]) | {
        k
        for k, r in items.items()
        if not r["response"]
        and (dt.date.fromisoformat(at[:10]) - dt.date.fromisoformat(r["deadline"])).days
        < 210
    }
    discovery = (
        []
        if "SEED" in os.environ
        else ["e-" + str(cursor + i) for i in range(cfg["discoveryPerDay"])]
    )
    failed = []
    checked = 0
    for key in sorted(watch | set(discovery)):
        if not re.fullmatch("e-[0-9]+", key):
            raise ValueError("Invalid number")
        try:
            if "SEED" in os.environ:
                raw = Path(os.environ["SEED"], key).read_bytes()
            else:
                time.sleep(0.65)
                raw = get(cfg["detail"] + key)
            r = parse(key, raw)
            if r is None and key not in watch:
                continue
            if r is None:
                raise ValueError("Missing watched record")
            items[key] = merge(items.get(key, {}), r, at)
            checked += 1
        except Exception as e:
            print(key, str(e)[:130])
            failed.append(key)
    if checked == 0 or len(watch.intersection(failed)) > len(watch) / 3:
        raise ValueError("Too few watchlist checks succeeded")
    if discovery and not set(discovery).intersection(failed):
        cursor += len(discovery)
        if cursor > max(int(k[2:]) for k in items) + 70:
            cursor = max(cfg["discoveryStart"], cursor - 150)
    write(
        p,
        dict(
            cursor=cursor,
            items=sorted(items.values(), key=lambda x: x["opened"], reverse=True),
        ),
    )
    status(len(items), checked=checked, failed=failed)


if __name__ == "__main__":
    run()
