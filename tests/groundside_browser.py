"""Compare ranked airports and follow a point on the monthly airport profile."""
import csv
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect


def check_groundside(page, home):
    width = page.viewport_size
    page.set_viewport_size({'width':320,'height':835})
    annual = home+'results/busiest-canadian-airports/'
    page.goto(annual)
    page.click('#rank-baseline')
    expect(page.locator('#rank-against')).to_have_value('2019')
    page.select_option('#rank-sort','up')
    page.fill('#rank-find','YHZ')
    page.locator('#ranked button').click()
    page.fill('#rank-find','YVR')
    page.locator('#ranked button').click()
    compare = page.locator('#pair-chart')
    expect(compare).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert 'YVR' not in page.url and 'YHZ' not in page.url
    with page.expect_download() as download:
        page.click('#rank-export')
    with Path(download.value.path()).open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file))
    assert len(rows)==1 and 'YVR' in rows[0]['Airport']
    assert int(rows[0]['Count change'])==int(rows[0]['Count'])-int(rows[0]['Earlier count'])
    selected_year = page.input_value('#rank-period')
    compare.click()
    expect(page.locator('#airport option:checked')).to_contain_text('YHZ')
    expect(page.locator('#against option:checked')).to_contain_text('YVR')
    expect(page.locator('#when')).to_have_text(selected_year)
    page.goto(home+'results/halifax-airport-passenger-traffic/')
    page.select_option('#screenings select','2022-06')
    link=page.locator('#screenings .view-rank')
    assert parse_qs(urlsplit(link.get_attribute('href')).query)=={'code':['YHZ'],'period':['2022-06']}
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    link.click()
    expect(page.locator('#rank-period')).to_have_value('2022-06')
    expect(page.locator('#ranked tr')).to_have_count(1)
    expect(page.locator('#ranked a')).to_contain_text('YHZ')
    page.set_viewport_size({'width':1200,'height':880})
    page.click('#rank-reset')
    expect(page.locator('#rank-find')).to_have_value('')
    page.select_option('#rank-against','')
    expect(page.locator('#rank-sort')).to_be_disabled()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size(width)
