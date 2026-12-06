from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        page=browser.new_page(viewport={'width':390,'height':844}); errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto('http://127.0.0.1:'+str(server.server_port))
        expect(page.locator('#rows li').first).to_be_visible(timeout=20000)
        page.locator('#query').fill('zzzz-nonexistent-example')
        page.get_by_role('button',name='Search',exact=True).click()
        expect(page.locator('#status')).to_contain_text('No matches')
        page.get_by_role('button',name='Clear',exact=True).click()
        expect(page.locator('#rows li').first).to_be_visible()
        if page.locator('#rows details').count():
            page.locator('#rows summary').first.click()
            expect(page.locator('#rows details table tbody tr').first).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        (ROOT/'browser-checks').mkdir(exist_ok=True)
        page.screenshot(path=str(ROOT/'browser-checks/mobile.png'))
        page.goto('http://127.0.0.1:'+str(server.server_port)+'/results/screened-passenger-rankings/')
        selector=page.get_by_label('Reporting period',exact=True)
        expect(selector).to_be_visible()
        periods=selector.locator('option').all_text_contents()
        selector.select_option(periods[1])
        expect(page.locator('#rank-heading')).to_contain_text(periods[1])
        assert page.locator('#ranked tr').count() > 1
        page.set_viewport_size({'width':320,'height':800})
        page.goto('http://127.0.0.1:'+str(server.server_port)+'/results/busiest-canadian-airports/')
        page.locator('#rank-find').fill('YVR')
        expect(page.locator('#ranked tr')).to_have_count(1)
        page.locator('#rank-against').select_option('2019')
        assert '2019 rank ' in page.locator('#ranked tr').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        selected=page.locator('#rank-period').input_value()
        page.locator('#ranked a').click()
        expect(page.locator('#when')).to_contain_text(selected)
        assert 'YVR' in page.locator('#airport option:checked').inner_text()
        page.goto('http://127.0.0.1:'+str(server.server_port)+'/results/busiest-canadian-airports/?period=2019&against=2018')
        expect(page.locator('#rank-against')).to_have_value('2018')
        page.locator('#rank-find').fill('zzzz')
        expect(page.locator('#rank-match')).to_contain_text('No matches')
        page.goto('http://127.0.0.1:'+str(server.server_port)+'/?group=Annual+passenger+movements&q=yvr')
        record=page.locator('#rows li').first
        count=record.locator('dt:text-is("Passengers") + dd').inner_text()
        assert ',' in count and count == format(int(count.replace(',', '')), ',')
        period=record.locator('dt:text-is("Latest available period") + dd').inner_text()
        assert period.isdigit() and len(period)==4
        record.locator('summary').click()
        year=record.locator('tbody tr').filter(has=page.get_by_role('cell',name=period,exact=True))
        expect(year.locator('td').nth(1)).to_have_text(count)
        for value in year.locator('td:not(:first-child)').all_text_contents():
            if value!='Unreported':
                assert value==format(int(value.replace(',', '')), ',')
        page.locator('#query').fill('yvr '+count)
        page.get_by_role('button',name='Search',exact=True).click()
        expect(record).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for width in [320,1280]:
            page.set_viewport_size({'width':width,'height':850})
            page.goto('http://127.0.0.1:'+str(server.server_port)+'/?group=Annual+passenger+movements&q=yvr#traffic')
            expect(page.locator('#totals b')).to_have_text(count)
            expect(page.locator('#graph polyline').first).to_be_visible()
            page.locator('#against').select_option(label=next(s for s in page.locator('#against option').all_text_contents() if '(YHZ)' in s))
            expect(page.locator('#totals b')).to_have_count(2)
            page.locator('#sector').select_option('2')
            expect(page.locator('#measure')).to_contain_text('Domestic')
            page.locator('#earlier').click()
            selected=page.locator('#when').inner_text()
            page.goto(page.locator('#share').get_attribute('href'))
            page.reload()
            expect(page.locator('#when')).to_have_text(selected)
            expect(page.locator('#totals b')).to_have_count(2)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('#swap').click()
            expect(page.locator('#measure')).to_contain_text('Monthly screened passengers')
            page.locator('#month').select_option('07')
            expect(page.locator('#when')).to_contain_text('July')
            page.locator('#period').press('Home')
            expect(page.locator('#when')).to_have_text('July 2019')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.goto('http://127.0.0.1:'+str(server.server_port)+'/results/vancouver-airport-passenger-traffic/')
            page.locator('.bars a[href*="period=2019-01"]').click()
            expect(page.locator('#when')).to_have_text('January 2019')
            page.locator('#graph').click(position={'x':80,'y':110})
            assert 'period=' in page.url
        assert not errors,errors
        browser.close()
finally:server.shutdown()
