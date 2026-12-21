# Petition Pulse

By Jeffrey Dyer · [Open Petition Pulse](https://coolcode.ca/petitionpulse/)

Follow selected House of Commons e-petitions from opening day to a government response. Compare signature counts across saved checks and provinces.

<!-- coolcode:guide -->
Try e-7000 to follow a petition through presentation and a government response. Select a more recent petition to watch its validated total grow across successful captures.
<!-- /coolcode:guide -->

## Compare a province or territory

Choose a province or territory to rank petitions by the latest count the House lists for that region. An unlisted count appears after reported zeroes. Change the sort to see the same local figures in deadline order or alongside the fastest recent gains nationwide. Select a petition and press its regional count to jump to the full breakdown. **Back to list** returns to that petition. Links retain the petition number, region and sort order. Search text and stage filters stay out of the link.

## Coverage and privacy

House of Commons petition details are checked daily for the watchlist. The total and its history come from the House headline. The page separately sums the listed regions and displays any difference without allocating it to a province or territory. The page links to original publishers and explains the limitations beside the results. Data entered in the controls is handled in the browser. Only non-sensitive, shareable selections use URL fragments. Following an external link contacts its publisher. The standard CoolCode aggregate counter receives the tool ID.

## Expand or customize

Add e-numbers to watch in web/config.json. The daily job checks that list and recent discoveries, plus a small moving range of public e-petition detail numbers. Empty pages add nothing. Adjust discoveryStart and discoveryPerDay, and reset cursor in web/data/index.json when changing the starting range. The range cycles near the largest known number so discoveries can lag or miss older items. Source failures retain the previous per-item date and appear in status.json. The House search export needs an interactive check, so no complete index is claimed.

## Check and publish

Use Python 3.12 and Node 24. From the repository root, run the following commands.

```sh
python3 -m pip install -r scripts/requirements.txt
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Preview at http://localhost:8000/. The build uses the checked-in edition offline. Push tested changes to main using the CoolCode noreply identity. GitHub Pages uses Actions. Pull requests test without publishing. Run the Pages workflow manually to republish. A failed check leaves the previous deployment available.

The Pages workflow refreshes on main pushes, manual runs and UTC cron `19 9 * * *`. Run `python3 scripts/collect.py` before building to refresh locally. The separate schedule guard and CoolCode watchdog cover pages.yml. Update their registrations and the hub documentation if the schedule or paths change. Inspect data/status.json for the actual check time.
The workflow commits validated history with the GitHub Actions bot identity before deploying. Pull main before editing.

The comparison link opens the selected petition in Data Drawer. A new number may take a daily import to appear.
