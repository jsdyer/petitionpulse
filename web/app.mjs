import {
  $,
  num,
  norm,
  params,
  state,
  el,
  cls,
  link,
  btn,
  opt,
  bar,
  data,
  fail,
  save,
  today,
} from "./ui.mjs";
import * as M from "./model.mjs";

Promise.all([data(), data("config.json"), data("data/status.json")])
  .then(([doc, c, s]) => {
    let q = $("q"),
      st = $("stage"),
      sort = $("sort"),
      region = $("region"),
      id = params().get("id"),
      day = today(),
      active = (r) => r.deadline >= day && !r.response && !r.presented,
      stage = (r) => M.stage(r, day);
    const names = new Set(doc.items.flatMap((r) => Object.keys(r.regions)));
    for (const name of [...names].sort()) opt(region, name);
    if (names.has(params().get("region"))) region.value = params().get("region");
    $("regional").disabled = !region.value;
    const order = params().get("sort");
    if ([...sort.options].some((o) => !o.disabled && o.value === order))
      sort.value = order;

    function regionalLabel(r) {
      const n = M.regionalCount(r, region.value);
      return region.value + " · " + (n === null ? "No listed count" : num(n) + (n === 1 ? " signature" : " signatures"));
    }
    function jump(node) {
      node.focus({preventScroll: true});
      node.scrollIntoView({block: "start"});
    }
    function draw() {
      let hits = doc.items.filter(
        (r) =>
          (!st.value || stage(r) === st.value) &&
          norm([r.id, r.subject, ...r.keywords].join(" ")).includes(
            norm(q.value),
          ),
      );
      hits.sort(sort.value === "regional" ? M.byRegion(region.value) : (a, b) =>
        sort.value === "total"
          ? b.total - a.total
          : sort.value === "change"
            ? (M.delta(b) ?? -Infinity) - (M.delta(a) ?? -Infinity)
            : active(a) !== active(b)
              ? Number(active(b)) - Number(active(a))
              : active(a)
                ? a.deadline.localeCompare(b.deadline)
                : b.deadline.localeCompare(a.deadline),
      );
      let r = hits.find((x) => x.id === id) || hits[0];
      id = r?.id || "";
      const view = { id };
      if (region.value) view.region = region.value;
      if (sort.value !== "deadline") view.sort = sort.value;
      state(view);
      $("summary").textContent =
        hits.length +
        " of " +
        doc.items.length +
        " tracked · Latest check " +
        s.checked_at.slice(0, 16).replace("T", " ") +
        " UTC" +
        (s.failed.length ? " · Could not refresh " + s.failed.join(", ") : "");
      $("list").replaceChildren(
        ...hits.map((x) => {
          let b = btn(
            x.id + " · " + x.subject,
            () => {
              id = x.id;
              draw();
              jump($("detail"));
            },
            x === r,
          );
          b.className = "pick";
          b.append(
            el("small", x.keywords.slice(0, 3).join(" · ")),
            el(
              "small",
              num(x.total) +
                " signatures · " +
                stage(x) +
                (active(x) ? " · " + x.deadline : ""),
            ),
          );
          if (region.value) b.append(cls("small", "local", regionalLabel(x)));
          return b;
        }),
      );
      const list = $("list");
      const selected = list.querySelector('[aria-pressed="true"]');
      if (selected && (selected.offsetTop < list.scrollTop ||
          selected.offsetTop + selected.offsetHeight > list.scrollTop + list.clientHeight))
        list.scrollTop = selected.offsetTop;
      let d = $("detail");
      d.tabIndex = -1;
      d.replaceChildren();
      if (!r) {
        d.textContent =
          "No match on this watchlist. Try the House lookup below.";
        return;
      }
      let url = c.detail + r.id,
        delta = M.delta(r),
        h = r.history;
      const back = btn("↑ Back to list", () => jump(selected));
      back.className = "return";
      const breakdown = el("h3", "Latest regional breakdown");
      breakdown.tabIndex = -1;
      const regional = btn("", () => jump(breakdown));
      regional.className = "regional";
      if (region.value) regional.textContent = regionalLabel(r) + " ↓";
      d.append(
        cls("div", "status", cls("span", "tag", stage(r)), back),
        el("h2", r.id + " · " + r.subject),
        el("p", r.keywords.join(" · ")),
        cls("p", "big", num(r.total) + " signatures"),
        ...(region.value ? [regional] : []),
        el("p", "Checked " + r.checked.replace("T", " ").replace("Z", " UTC")),
        el("p", link("Read the petition and check status →", url)),
        el("h3", "House timeline"),
        el("p", "Opened · " + r.opened),
        el("p", "Signing deadline · " + r.closeLabel),
      );
      if (r.presented) d.append(el("p", "Presented · " + r.presented));
      if (r.response)
        d.append(
          el(
            "p",
            "Response tabled · " + r.response + " · ",
            link(
              "Read government response →",
              url + "#accordion1-collapse-item-21",
            ),
          ),
        );
      d.append(
        el("h3", "Signature history"),
        el(
          "p",
          delta === null
            ? "First observation. The next successful check adds a comparison."
            : (delta > 0 ? "+" : "") +
                num(delta) +
                " since the previous saved count (" +
                h.at(-2)[0] +
                ").",
        ),
        ...h
          .slice(-30)
          .map(([day, n]) => bar(day, n, Math.max(...h.map((x) => x[1])))),
        btn("Download all counts", () =>
          save(
            r.id + ".csv",
            "capture_date_utc,validated_signatures\n" +
              h.map((x) => x.join(",")).join("\n"),
            "text/csv",
          ),
        ),
      );
      d.append(
        el(
          "p",
          link(
            "Compare saved daily counts in Data Drawer →",
            "https://coolcode.ca/datadrawer/?" +
              new URLSearchParams({ drawer: "petitions", id: r.id }) +
              "#explore",
          ),
          " · Newly tracked petitions appear after the next import.",
        ),
      );
      let regions = Object.entries(r.regions).sort((a, b) => b[1] - a[1]);
      const {subtotal, difference} = M.regionalTotals(r);
      const summary = !regions.length
        ? "The House lists no regional figures for this petition."
        : difference === 0
          ? "The listed regions account for all " + num(subtotal) + " signatures."
          : "The listed regions add up to " + num(subtotal) + ", " +
            num(Math.abs(difference)) + (difference > 0 ? " below" : " above") +
            " the House total of " + num(r.total) + ". The source gives no regional breakdown of the difference.";
      d.append(
        breakdown,
        cls("p", "regional-summary", summary),
        ...regions.map(([name, v]) => {
          const row = bar(name, v, Math.max(1, regions[0][1]));
          if (name === region.value) row.classList.add("highlight");
          return row;
        }),
        el(
          "p",
          "Regions shown as listed by the House. ",
          link("Check the original totals", url),
        ),
      );
    }
    region.onchange = () => {
      $("regional").disabled = !region.value;
      sort.value = region.value ? "regional" : "deadline";
      id = "";
      draw();
    };
    $("reset").onclick = () => {
      q.value = st.value = region.value = "";
      region.onchange();
      q.focus();
    };
    q.oninput =
      st.onchange =
      sort.onchange =
        () => {
          id = "";
          draw();
        };
    $("number").oninput = () => {
      let n = M.number($("number").value);
      $("lookup").href = n
        ? c.detail + n
        : "https://www.ourcommons.ca/petitions/en/Petition/Search";
      $("lookup").textContent = n
        ? "Open " + n + " at the House →"
        : "Search the House website";
    };
    draw();
    document.body.id = "ready";
  })
  .catch(fail);
