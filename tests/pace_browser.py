from playwright.sync_api import expect


def check_pace(page, home):
    for width in (320, 390, 1280):
        page.set_viewport_size({'width': width, 'height': 800})
        page.goto(home)
        expect(page.locator('#pace-answer')).to_contain_text('1,391 more per day')
        expect(page.locator('#pace-daily')).to_have_attribute('aria-pressed','true')
        assert page.locator('#pace-chart b').all_text_contents() == ['53,139.5','54,530.9']
        assert page.locator('#pace-total').bounding_box()['y'] < 620
        page.click('#pace-total')
        expect(page.locator('#pace-answer')).to_contain_text('120,459 fewer screenings')
        expect(page.locator('#pace-total')).to_have_attribute('aria-pressed','true')
        expect(page.locator('.pace-row.ahead')).to_contain_text('January')
        page.select_option('#pace-airport','YVR')
        expect(page.locator('#pace-month')).to_have_value('2026-02')
        page.select_option('#pace-month','2024-02')
        page.click('#pace-daily')
        expect(page.locator('#pace-chart')).to_contain_text('29 days')
        page.click('#pace summary')
        expect(page.locator('#pace-source')).to_contain_text('Vancouver International, British Columbia')
        expect(page.locator('#pace-math')).to_contain_text('÷ 29')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('.pace-row:nth-of-type(1)')
        expect(page.locator('#airport option:checked')).to_contain_text('YVR')
        expect(page.locator('#when')).to_have_text('January 2024')
