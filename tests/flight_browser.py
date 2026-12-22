"""Exercise the pinned chart, history, comparison, source and local export together."""
import csv
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect


def check_flight(page, home):
    viewport=page.viewport_size
    page.set_viewport_size({'width':320,'height':830})
    page.goto(home+'?group=Annual+passenger+movements&q=yvr#traffic')
    expect(page.locator('#chart-body')).to_be_visible()
    page.locator('#peers button').filter(has_text='YHZ').click()
    expect(page.locator('#totals b')).to_have_count(2)
    page.click('#flight-2019')
    expect(page.locator('#when')).to_have_text('2019')
    expect(page.locator('#flight-note')).to_contain_text('more than YHZ')
    expect(page.locator('#flight-date')).to_have_value('2019')
    expect(page.locator('#rank-link')).to_have_attribute('href','results/busiest-canadian-airports/?period=2019')
    page.click('#flight-table summary')
    expect(page.locator('#flight-rows [aria-current] a')).to_have_text('2019')
    assert page.locator('#flight-rows [aria-current] td').all_text_contents()==page.locator('#totals b').all_text_contents()
    page.click('#flight-peak')
    expect(page.locator('#flight-peak')).to_have_attribute('aria-pressed','true')
    page.click('#flight-latest')
    expect(page.locator('#flight-latest')).to_have_attribute('aria-pressed','true')
    page.select_option('#flight-date','2019')
    with page.expect_download() as file:
        page.click('#flight-export')
    with file.value.path().open(encoding='utf-8-sig') as source:
        rows=list(csv.DictReader(source))
    assert len(rows)==2*page.locator('#flight-rows tr').count()
    marked=[r for r in rows if r['Selected period']=='Yes']
    assert [f"{int(r['Passenger count']):,}" for r in marked]==page.locator('#totals b').all_text_contents()
    assert all(r['Source checked'] and r['Statistics Canada table'].endswith('2310025301') for r in rows)
    link=page.locator('#share').evaluate('el=>el.href')
    params=parse_qs(urlsplit(link).query)
    assert 'q' not in params and params['period']==['2019']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.goto(link)
    expect(page.locator('#totals b')).to_have_count(2)
    expect(page.locator('#when')).to_have_text('2019')
    page.set_viewport_size({'width':1220,'height':830})
    page.select_option('#sector','2')
    page.click('#swap')
    expect(page.locator('#measure')).to_contain_text('Monthly screened passengers')
    expect(page.locator('#measure')).to_contain_text('Domestic')
    expect(page.locator('#totals b')).to_have_count(2)
    page.select_option('#month','07')
    page.click('#flight-2019')
    expect(page.locator('#when')).to_have_text('July 2019')
    page.press('#period','ArrowRight')
    expect(page.locator('#flight-date')).to_have_value('2020-07')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size(viewport)
