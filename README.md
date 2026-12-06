# Terminal Pulse

Graph annual passenger movements and monthly screened passengers at Canadian airports. [Open Terminal Pulse](https://coolcode.ca/terminalpulse/) · [Saved results](https://coolcode.ca/terminalpulse/results/)

<!-- coolcode:guide -->
Start with Vancouver. Select 2020 on the chart, then compare its recovery with Toronto or Halifax. Switch to monthly screening and select July only to compare summers. Choose domestic, Canada–US or other international traffic. Open a passenger history for the full table. Annual movements count passengers boarding and leaving aircraft. Monthly screening counts use a separate Statistics Canada series at eight airports.
<!-- /coolcode:guide -->

Try [Vancouver in 2025](https://coolcode.ca/terminalpulse/?group=Annual+passenger+movements&q=YVR&period=2025#traffic), [Halifax monthly screening](https://coolcode.ca/terminalpulse/?group=Monthly+screened+passengers&q=YHZ#traffic) or the [annual ranking](https://coolcode.ca/terminalpulse/results/busiest-canadian-airports/). Ranking bars share a zero baseline and scale to the largest count in the selected period. Saved airport profiles include clickable bars for both available measures. These bars link to the interactive chart and work without JavaScript on the profile itself.

The interactive chart uses a common zero baseline across both airports. Gaps preserve missing periods. The previous-year and 2019 comparisons use the same sector and calendar month for screening. A missing count or zero denominator prevents a percentage comparison. Hover to preview, select a period to keep it and use the chart link to share the view. The URL includes the search, filters, airport keys and selected period. No search is sent to Statistics Canada.

## Data and interpretation

Passenger totals use comma separators in search results and expanded histories. Paste a count with or without commas. Calendar years and percentage changes keep their original formatting. A displayed zero is a reported count. Unreported history cells have no published value.

Statistics Canada annual airport movements and monthly screening series. Each result identifies the edition. Published landing pages contain actual rows and summaries in HTML. The browser loads the two saved airport lists, filters them locally and requests the history files needed for the graph or expanded tables. No search terms are sent to providers. Choosing an official source link opens the provider website.

- [Annual air passenger traffic · Table 23-10-0253-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310025301)
- [Monthly screened traffic · Table 23-10-0312-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310031201)

## Expand or customize

Set `chartAirport` in `web/config.json` to a code in `airportCodes` to change the initial airport. The first three coded examples in `pages` supply the quick links. Airport menus, periods and counts come from the saved groups and histories. Rebuild with `python3 scripts/build.py` after changing configuration.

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

Annual and monthly rankings compare each airport with the same named airport and province in an earlier reporting period. A missing earlier rank stays unknown. Reporting coverage can change. Search filters preserve national positions. The address retains both periods, and each airport link opens its chart at the selected observation.
