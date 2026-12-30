# Terminal Pulse

Graph annual passenger movements and monthly screened passengers at Canadian airports. [Open Terminal Pulse](https://coolcode.ca/terminalpulse/) · [Saved results](https://coolcode.ca/terminalpulse/results/)

<!-- coolcode:guide -->
Toronto Pearson recorded 120,459 fewer passenger screenings in February 2026 than in January, yet averaged 1,391 more per day. Switch between Daily average and Monthly total to see how three fewer days change the comparison. Pick another airport and month pair, then open its passenger chart.
Open Try a close call. Halifax and Winnipeg were 73 screened passengers apart in April 2019. Start with domestic passengers, add Canada–US and other international traffic, then include non-passengers screened at the same checkpoints. Pick a different pair and month or try the two lead changes between Ottawa and Winnipeg.
The annual chart starts with busier airports that report regularly. Select Show all airports to browse smaller airports or short histories. Searching by name, code or province always checks the full archive. Compare Toronto, Vancouver and Halifax ground rent per passenger movement and try the six federal revenue bands. Start with Vancouver. Select 2020 on the chart, then compare its recovery with Toronto or Halifax. Switch to monthly screening and select July only to compare summers. Choose domestic, Canada–US or other international traffic. Open the Calgary passenger history to see when traffic passed its 2019 level. Compare Calgary with Edmonton, then check whether domestic and Canada–US routes followed the same pattern. Annual movements count passengers boarding and leaving aircraft. Monthly screening counts use a separate Statistics Canada series at eight airports. Try a Calgary and Seattle departure with the same aircraft in the Vancouver fee calculator. Compare landing, gate and passenger charges with the airport’s reported revenue and federal ground lease expense. Open the YVR noise diary to compare annual aircraft movements, sound at a chosen monitor, noise concerns and the number of people reporting them. Switch to overnight runway activity and check what the other charts measure.
<!-- /coolcode:guide -->

Type a city, available airport code or province in **Annual passenger movements** to see the latest reported count and year as you type. The search includes smaller airports and short histories. For otherwise equal matches, newer records appear first, then higher counts. Press Enter to open the first chart. Escape clears the lookup. Typing stays in the browser and leaves existing charts and share links unchanged. The monthly screening comparison folds away while you search and can be reopened at any time.

Select **Airport profile** where available to see the latest total, change since 2019 and interactive year selector. [Saved results](https://coolcode.ca/terminalpulse/results/) lists each profile with its annual count. Annual movements count arrivals and departures. Screenings measure a different activity and appear separately.

Use **Find an airport** to select from all airports reporting the current measure. Type an airport, available code or province. **View** changes the primary airport. **Compare** keeps the primary and adds the selected airport, expanding the shortlist when necessary. In the finder, use the arrow keys to move between rows, Tab to reach Compare, Enter to choose and Escape to close. Choosing a result resets the directory filters. Monthly screening covers fewer airports. When the primary airport is absent the switch names its fallback. A comparison carries over only if both airports occur in the other series.

Try [Vancouver and Halifax in 2019](https://coolcode.ca/terminalpulse/?group=Annual+passenger+movements&airport=annual-Vancouver+International%2C+British+Columbia&against=annual-Halifax%2FRobert+L+Stanfield+International%2C+Nova+Scotia&period=2019#traffic). Peak and latest use the first airport’s available values for the selected sector and months. The most recent peak wins a tie. Select a point or an exact table row to keep the period. **Copy chart link** omits typed search terms. The CSV contains both selected histories, their source and check date. Unreported counts stay blank. Airport directory rows can have different latest periods. Use the rankings for a common period.

[Airport rankings](https://coolcode.ca/terminalpulse/results/busiest-canadian-airports/) support two picks across searches, change sorting and local CSV. Airport profile period selectors open the corresponding ranking. YVR’s noise diary shows annual all-source sound levels at each monitor for the same pair of years. The fee comparison changes the departure category with other settings fixed. The ground rent worksheet shows the additional annual rent for another $1 million of revenue, including band crossings. Each of these three pages has its own share and CSV controls.


Try [Vancouver in 2025](https://coolcode.ca/terminalpulse/?group=Annual+passenger+movements&q=YVR&period=2025#traffic), [Halifax monthly screening](https://coolcode.ca/terminalpulse/?group=Monthly+screened+passengers&q=YHZ#traffic) or the [annual ranking](https://coolcode.ca/terminalpulse/results/busiest-canadian-airports/). Ranking bars share a zero baseline and scale to the largest count in the selected period. Saved airport profiles include clickable bars for both available measures. These bars link to the interactive chart and work without JavaScript on the profile itself.

The interactive chart uses a common zero baseline across both airports. Gaps preserve missing periods. The previous-year and 2019 comparisons use the same sector and calendar month for screening. A missing count or zero denominator prevents a percentage comparison. Hover to preview, select a period to keep it and use the chart link to share the view. The URL includes the search, filters, airport keys and selected period. No search is sent to Statistics Canada.

The [Calgary](https://coolcode.ca/terminalpulse/results/calgary-airport-passenger-traffic/), [Edmonton](https://coolcode.ca/terminalpulse/results/edmonton-airport-passenger-traffic/), [Ottawa](https://coolcode.ca/terminalpulse/results/ottawa-airport-passenger-traffic/) and [Winnipeg](https://coolcode.ca/terminalpulse/results/winnipeg-airport-passenger-traffic/) histories show the lowest annual count from 2020 onward, the first year back at or above 2019 and the contribution of each sector to the change since 2019. The annual table calculates changes from the previous calendar year and from 2019. The separate screening chart compares the latest reporting month with the same month in 2019.

## Who else went through airport security?

[Halifax and Winnipeg, April 2019](https://coolcode.ca/terminalpulse/?gates=YHZ.YWG.2019-04.3#gates) came within 73 passenger screenings. The lead changed when non-passengers at the same pre-board checkpoints were included. The first two steps are subtotals. The last two use independently published totals. Each step shows one more group from the same month. The order illustrates arithmetic, with no information about the order in which people were screened.

| Screening group | Halifax (YHZ) | Winnipeg (YWG) |
| --- | ---: | ---: |
| Domestic passengers | 104,233 | 124,901 |
| Canada–US passengers | 20,740 | 20,276 |
| Other international passengers | 22,776 | 2,645 |
| Total passengers | 147,749 | 147,822 |
| Non-passengers | 3,787 | 1,410 |
| Total screened traffic | 151,536 | 149,232 |

Winnipeg’s domestic lead of 20,668 shrinks by 464, then by 20,131. The difference among non-passengers is 2,377 in Halifax’s favour, giving Halifax the final lead of 2,304. Try [March 2022 in Ottawa and Winnipeg](https://coolcode.ca/terminalpulse/?gates=YOW.YWG.2022-03.1#gates) for a lead that changes twice while adding passenger sectors alone.

To verify, open the [monthly Statistics Canada ZIP](https://www150.statcan.gc.ca/n1/tbl/csv/23100312-eng.zip). In 23100312.csv filter REF_DATE to 2019-04 and GEO to Halifax/Robert L Stanfield International, Nova Scotia and Winnipeg/James Armstrong Richardson International, Manitoba. Use VALUE in units of Number for the six Screened traffic categories. The [saved comparison](https://coolcode.ca/terminalpulse/data/checkpoints.json) lists its column order and separate UTC check time. The Non-passengers row includes people such as crew and airport staff assisting passengers at pre-board checkpoints. Dedicated non-passenger checkpoints are outside these counts. The metadata notes 1, 3 and 4 define coverage and possible data capture gaps. Screenings cannot identify distinct people, wait times or the number of employees at an airport.

## Data and interpretation

Passenger totals use comma separators in search results and expanded histories. Paste a count with or without commas. Calendar years and percentage changes keep their original formatting. A displayed zero is a reported count. Unreported history cells have no published value.

Statistics Canada annual airport movements and monthly screening series. Each result identifies the edition. Published landing pages contain actual rows and summaries in HTML. The browser loads the two saved airport lists, filters them locally and requests the history files needed for the graph or expanded tables. No search terms are sent to providers. Choosing an official source link opens the provider website.

- [Annual air passenger traffic · Table 23-10-0253-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310025301)
- [Monthly screened traffic · Table 23-10-0312-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310031201)

## Did noise concerns track aircraft activity?

The [YVR noise diary](https://coolcode.ca/terminalpulse/results/yvr-airport-noise/) compares pairs of calendar years from 2023 to 2025. From 2024 to 2025, YVR received 325 more noise concerns from 22 fewer people. Separate charts show aircraft operations, measured sound, submissions and reporting individuals. YVR reports people, with no household estimate implied. The diary contains no personal information, locations of people filing reports or flight tracks.

Change the activity measure from all movements to runway operations or to the overnight subset (midnight to 6 am local). Only this chart changes. The five monitor examples use the annual all-source Leq in dBA for each published terminal number. These levels include other traffic and local sounds. The tool takes a difference in dBA and never averages levels, computes percent sound changes or assigns the result to aircraft. The terminals do not represent entire neighbourhoods. Reporting and activity can change independently and causal conclusions are outside this comparison.

The tool uses selected annual facts from Vancouver Airport Authority’s [Aeronautical Noise Management Reports](https://www.yvr.ca/en/about-yvr/noise-management/reports), reviewed 17 December 2026. Table 1, page 20 and Table 2 of the 2025 edition supply operational counts, reporting totals and sound levels. The 2024 edition supplies the earlier reporting numbers and station labels in Figures 8 and 14, and provides a check on overlapping sound levels. Overnight totals are from the 2023, 2024 and 2025 editions, printed pages 8, 9 and 12 respectively. The diary links back to the reports and the [monitoring and WebTrak guide](https://www.yvr.ca/en/about-yvr/noise-management/noise-monitoring-and-flight-tracking). The site does not download operational feeds or republish YVR documents.

The airport comparison stays annual. A quarterly edition would need matching time definitions, verified monitor continuity and coverage, distinct reporter counts for that period, and confirmed reuse terms. The monthly Plane Here link uses the airport mapping in `web/config.json` and leaves Statistics Canada aircraft movements separate from the airport’s published totals.

## What does an airline pay at YVR?

The [Vancouver airline fee calculator](https://coolcode.ca/terminalpulse/results/yvr-airline-fees/) prices selected charges in CAD before tax. The examples are hypothetical, using aircraft categories from the authority's [published schedules](https://www.yvr.ca/en/business/fees-and-charges), pages 2–5. No individual contract, flight load or registered weight is inferred. One example uses a 79,000 kg jet, one narrowbody gate use, 130 originating passengers and 30 transfers. At 2026 rates the selected charges are $1,758.50 for Calgary or $3,293.78 for Seattle with preclearance. The fees assume ordinary commercial service by a signatory carrier, a bridged gate and up to 24 hours on a managed apron. The calculator works in integer cents. Only explicit share links include inputs, in the URL fragment.

The annual comparison joins Statistics Canada movements by calendar year to the authority’s [2025 consolidated accounts](https://www.yvr.ca/-/media/yvr/images/2025-annual-report/ilp-pdfs/english/yvr_2025_consolidated-financial-statements_en.pdf), statement of operations and notes 15 and 17(a). The main terminal improvement fee and eligible spending figures are separately rounded to tenths of a million. They exclude the South Terminal charge. The ground lease is an expense under a federal agreement. The annual result includes other income and expense. Passenger counts are contextual and may be revised separately.

## Expand or customize

Set `paceExample` in `web/config.json` to a mapped airport code and the second of two consecutive reporting months (YYYY-MM). Rebuild with `python3 scripts/build.py`. The selectors cover every mapped airport and consecutive pair with both totals, including zeroes. The comparison uses the Total passengers row of the same [monthly screening table](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2310031201) as the close call below. For Toronto/Lester B Pearson International, Ontario, divide 1,647,324 in January 2026 by 31 and 1,526,865 in February by 28. Subtract the earlier daily average from the later before rounding. These calendar-day averages cannot reveal traffic on a specific day, distinct people or wait times. Select a bar to open that month in the full history.

Set `gateExamples` in `web/config.json` to monthly screening pairs with two distinct codes from `airportCodes`, a shared month in YYYY-MM format and a short label. The first example supplies the opening teaser. Every mapped pair and shared month remains available in the selectors. Links use `?gates=YHZ.YWG.2019-04.3#gates`, where the last digit runs from 1 to 4. Selecting a boarding board number opens the underlying figures. Its chart link keeps both airports and the month in the main passenger chart. Quick comparisons also display city names. Changing the primary airport in the chart keeps the pinned month or year when covered.

The existing weekly collector now extracts the non-passenger and all-screening rows from the same monthly ZIP in addition to passenger figures. It checks each airport’s published totals and reconciles monthly figures with the combined row for all eight airports before replacing the previous capture. Missing component rows stay null. Previously saved figures cannot disappear without review. The original histories and rankings keep their passenger-only definitions and schema. Use `python3 scripts/checkpoints.py PATH/airmonth.zip` only to rebuild this separate file from an already reviewed ZIP matching every passenger record. If the editions differ, run the full refresh below.

Set `airportBatch` and `recordBatch` in `web/config.json` to positive whole numbers to change how many matches appear at once in the annual lookup and airport finder, and in the directory, respectively. All matches remain accessible. For interface changes, use the checked-in passenger series and follow the offline checks and main-branch publication steps below. The chart, ranking and worksheet downloads are generated in the browser.

The diary is a fixed historical comparison. Edit `scripts/noise.json` after reviewing the three source PDFs linked there. Add an entry under `stations` with a numeric NMT identifier, label and annual Leq keyed by year. Verify full-year coverage in every edition. Terminals 6 and 13 are excluded because YVR reported removals. The first station is the initial example. To extend years, retain the old records, reconcile runway and non-runway totals, verify overnight definitions and individuals separately, and review the date checks in `scripts/noise.py`, the report references and introduction in `web/noise.html` and all tests. The 45–65 dBA display domain in the model, validation and chart label must cover all selected values. Run the offline tests, build and browser checks below before committing and syncing the catalogue and guide. The existing weekly passenger workflow neither reads nor revises the noise report data.

The passenger chart links to [Plane Here](https://coolcode.ca/planehere/airport-traffic/) for monthly aircraft movements. One boarding or arrival counts as one passenger movement. One aircraft can carry many passengers, and training movements can occur with none. The two tables cover different activity and periods, so we do not divide the totals to estimate loads.

To extend the link, verify the full airport name and province in Statistics Canada tables 23-10-0253-01 and 23-10-0296-01. Add the annual airport name including province as a key under `planeHere` in `web/config.json` and the aircraft table’s airport ID as its string value. Add the reverse entry to Plane Here’s `web/airport-traffic/config.json`. The links keep both selected airports when matched. Unmatched airports still have their full passenger records.


The annual chart, comparison menu and unfiltered results start with airports recording at least 50,000 passenger movements in the latest published year and positive totals in at least four of the five years ending then. This browsing choice allows one gap. It uses the same calendar years for every airport. A zero stays visible as a reported value in each history. Monthly screening and the full statistical rankings keep all reporting airports.

Use [all annual airports](https://coolcode.ca/terminalpulse/?airports=all#traffic) to compare smaller airports or browse incomplete histories. A name, code or province search checks the full archive for the main airport. An older direct link to a comparison outside the shortlist automatically opens the full list. For example, try [Baie-Comeau](https://coolcode.ca/terminalpulse/?group=Annual+passenger+movements&q=Baie-Comeau&period=2025#traffic) or [Berens River](https://coolcode.ca/terminalpulse/?group=Annual+passenger+movements&q=Berens+River&period=2018#traffic).

Edit `annualShortlist` in `web/config.json` to change the latest-year minimum, calendar window and number of positive years required. Rebuild with `python3 scripts/build.py`. Each build recalculates eligibility from the same saved histories used for the rankings. Review the displayed count, try both airport menus and run the tests below before publishing.

Edit `web/yvr.json` to add a departure preset or a January 1 schedule. Verify the published PDF, review terms, record its URL and SHA-256 and update the manual review date. Use integer cents in the same ascending weight bands. Check the maximum-weight rules, minimum, parking threshold, gate categories and passenger definitions against the new PDF. If rules change, version the calculation and notes before adding that schedule. The calculator initially selects the latest included year effective in Vancouver. Update examples, static copy and tests when relevant. For a new statement, replace its URL and hash, add the corresponding figures in millions of dollars and retain years supported by the cited accounts or link the earlier statements too.

During each regular refresh, `scripts/yvr.py` checks the exact reviewed PDFs. A changed or inaccessible document gives a visible warning while leaving reviewed prices intact and permitting the passenger series to update. The check cannot discover new document URLs. Review the YVR fee index when a new schedule appears and add annual accounts after publication. For an offline refresh include `yvr-2026.pdf`, `yvr-2027.pdf` (similarly for added years) and `yvr-accounts.pdf` in the source cache. Rebuild, test and publish as below. No new scheduler, credentials or server routes are required.

For an airport with both series, add a saved page in `web/config.json` with the airport code in `q` and a second saved airport code in `compareWith` to build a recovery profile. The build requires a positive 2019 annual total and uninterrupted annual coverage from 2020 to the latest reported year. Check both histories and the comparison link after running the offline build.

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

The first three ranks include ties. Their share uses the sum of all reported counts for that period and stays national when you filter the table. The top-ten switch includes everyone tied at rank ten. Period links omit typed search terms.

Annual and monthly rankings compare each airport with the same named airport and province in an earlier reporting period. A missing earlier rank stays unknown. Reporting coverage can change. Search filters preserve national positions. The address retains both periods, and each airport link opens its chart at the selected observation.


## Federal ground rent

[Try the six rent bands](https://coolcode.ca/terminalpulse/results/airport-ground-rent/). Revenue inputs in millions are hypothetical lease-defined amounts. Shared links include this number. The calculator uses integer percentage rates on whole dollars. The comparison uses 2024 and 2025 expense in thousands from each authority’s linked accounts, divided by the matching Statistics Canada annual passenger movements. Missing counts leave the ratio unavailable.

Review new statements and lease terms annually. From June 2027 the build flags review. Update scripts/rent.py (amounts, documents, years and warning), web/rent.html (examples and explanatory notes), web/rent-model.mjs (bands if changed) and tests. Check both years against the source and keep the reviewed date separate from the automatic traffic update. Run the ordinary tests and offline build above before publication.
