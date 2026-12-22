import csv
from decimal import Decimal
from playwright.sync_api import expect


def check_auxiliary(page, home):
    viewport=page.viewport_size

    def download():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        with page.expect_download() as file:
            page.click('#save-view')
        with file.value.path().open(encoding='utf-8-sig') as f:
            return list(csv.DictReader(f))

    page.set_viewport_size({'width':320, 'height':840})
    page.goto(home+'results/yvr-airport-noise/?activity=night&period=2023-2025')
    station=page.locator('.station').filter(has_text='Bridgeport')
    station.click()
    expect(station).to_have_attribute('aria-pressed','true')
    expect(page.locator('#monitor')).to_have_value('11')
    expect(page.locator('#share')).to_have_attribute('href','?period=2023-2025&activity=night&monitor=11')
    diary=download()
    assert [r['Annual all-source Leq (dBA)'] for r in diary]==['61.2','59.6']
    assert [r['Selected movements'] for r in diary]==['9642','11404']
    page.goto(home+'results/airport-ground-rent/?millions=99.50')
    expect(page.locator('#next-amount')).to_contain_text('$90,000')
    page.click('#subtract')
    expect(page.locator('#income')).to_have_value('98.50')
    bands=download()
    assert sum(int(r['Revenue in band CAD']) for r in bands)==98500000
    page.fill('#income','5000')
    expect(page.locator('#add')).to_be_disabled()
    page.fill('#income','')
    expect(page.locator('#save-view')).to_be_hidden()
    page.goto(home+'results/yvr-airline-fees/')
    page.select_option('#schedule','2026')
    page.click('[data-route=us]')
    expect(page.locator('#route')).to_have_value('us')
    expect(page.locator('#amount')).to_have_text('$3,293.78')
    page.fill('#visits','2')
    rows=download()
    assert sum(Decimal(r['Total CAD']) for r in rows)==Decimal('6587.56')
    assert all(r['Route']=='us' for r in rows)
    page.fill('#visits','')
    expect(page.locator('#routes')).to_be_hidden()
    page.set_viewport_size(viewport)
