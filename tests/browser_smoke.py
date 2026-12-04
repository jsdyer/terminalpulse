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
        assert not errors,errors
        browser.close()
finally:server.shutdown()
