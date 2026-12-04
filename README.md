# Terminal Pulse

Compare annual passenger movements and monthly security-screened passengers at Canadian airports with the previous year and 2019. [Open Terminal Pulse](https://coolcode.ca/terminalpulse/) · [Saved results](https://coolcode.ca/terminalpulse/results/)

<!-- coolcode:guide -->
Compare airport rankings for one calendar year or one screening month in the saved results. Equal counts share a rank, and each table includes only airports reporting that period. Annual movements count passengers boarding and leaving aircraft. Monthly counts cover passengers screened at the eight largest airports. Each percentage compares the same measure and period. Missing values stay blank. Airport activity here measures past traffic and does not estimate today’s security wait.
<!-- /coolcode:guide -->

## Data and interpretation

Passenger totals use comma separators in search results and expanded histories. Paste a count with or without commas. Calendar years and percentage changes keep their original formatting. A displayed zero is a reported count. Unreported history cells have no published value.

Statistics Canada annual airport movements and monthly screening series. Each result identifies the edition. Published landing pages contain actual rows and summaries in HTML. The browser downloads the selected group and filters it locally. No search terms are sent to providers. Choosing an official source link opens the provider website.

- [Annual air passenger traffic · Table 23-10-0253-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310025301)
- [Monthly screened traffic · Table 23-10-0312-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310031201)

## Expand or customize

Edit `web/config.json` to set the default group, add a saved search to `pages`, or update a source under `inputs`. Search accepts terms beyond the examples. Configure the two comparison series in `rankings`. Rankings are rebuilt from the same saved per-airport histories as the search. A saved search must match a real record before publication. The source adapter in `scripts/refresh.py` defines units and reporting periods. The optional `COOLCODE_SOURCE_CACHE` directory can contain previously downloaded original inputs under the filenames used by the adapter.

The public `airport-years.json` (schema version 1) exposes annual passenger movements by IATA code and calendar year for airports identified in `airportCodes`. Missing years are omitted, zeroes are preserved, and each snapshot includes its Statistics Canada table and check time. Halifax Stanfield’s saved page links to the airport’s occurrence records.

## Refresh and publish

Use Python 3.12 and Node 22 or later. Run from the repository root.

```sh
python3 scripts/refresh.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Install `tests/browser-requirements.txt` and Playwright Chromium to run `python3 tests/browser_smoke.py`. Set `CHROMIUM_PATH` to use an installed Chromium. Enable GitHub Pages with **GitHub Actions** as the publishing source. The Pages workflow builds the checked-in capture on pushes to main. Scheduled and manual runs fetch the sources, validate the records, test the site, save the good capture and publish it. The refresh schedule is `23 8 * * 3` UTC. A failed fetch or validation stops publication. No API key is required.
