from playwright.sync_api import expect
from urllib.parse import urlsplit, parse_qs


def check_gates(page, base):
    for width in [320, 1280]:
        page.set_viewport_size({'width':width,'height':900})
        page.goto(base)
        expect(page.locator('#gate-teaser')).to_contain_text('73 passengers')
        page.click('#gate-tour > summary')
        expect(page.locator('#gate-lead')).to_have_text('Winnipeg leads by 20,668')
        page.click('#gate-step')
        expect(page.locator('#gate-lead')).to_have_text('Winnipeg leads by 20,204')
        page.click('#gate-step')
        expect(page.locator('#gate-lead')).to_have_text('Winnipeg leads by 73')
        link=page.locator('#gate-link').get_attribute('href')
        assert link==base+'?gates=YHZ.YWG.2019-04.3#gates'
        page.reload()
        expect(page.locator('#gate-lead')).to_have_text('Winnipeg leads by 73')
        page.locator('#gates').screenshot(path=f'browser-checks/boarding-{width}.png')
        page.click('#gate-step')
        expect(page.locator('#gate-lead')).to_have_text('The lead flips. Halifax leads by 2,304')
        page.locator('#gate-lanes button').first.click()
        expect(page.locator('#gate-records table')).to_be_visible()
        assert page.locator('#gate-rows tr').last.locator('td').all_text_contents()==['151,536','149,232']
        assert page.locator('#gate-rows tr').nth(4).locator('td').all_text_contents()==['3,787','1,410']
        assert '23100312-eng.zip' in page.locator('#gate-source').get_attribute('href')
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.locator('#gate-rows td').first.evaluate("e=>getComputedStyle(e).whiteSpace==='nowrap'")
        page.click('#gate-pick summary')
        page.select_option('#gate-second','YHZ')
        expect(page.locator('#gate-first')).to_have_value('YWG')
        page.select_option('#gate-month','2021-08')
        page.click('#gate-stages [data-step="2"]')
        expect(page.locator('#gate-lead')).to_have_text('No comparable count')
        page.click('#gate-stages [data-step="3"]')
        expect(page.locator('#gate-axis')).to_contain_text('Missing sectors')
        page.locator('#gate-examples button').nth(1).click()
        for leader in ['Ottawa','Winnipeg','Ottawa']:
            expect(page.locator('#gate-lead')).to_contain_text(leader)
            page.click('#gate-step')
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.click('#gate-history')
        expect(page.locator('#when')).to_have_text('March 2022')
        expect(page.locator('#totals b')).to_have_count(2)
        expect(page.locator('#peers')).to_contain_text('Halifax · YHZ')
        page.select_option('#airport', 'monthly-Halifax/Robert L Stanfield International, Nova Scotia')
        expect(page.locator('#chart-body')).to_be_visible()
        expect(page.locator('#when')).to_have_text('March 2022')
        assert parse_qs(urlsplit(page.url).query)['period']==['2022-03']
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
