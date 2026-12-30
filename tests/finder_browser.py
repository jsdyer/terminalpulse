from playwright.sync_api import expect


def check_finder(page, home):
    page.set_viewport_size({'width':320,'height':810})
    page.goto(home)
    lookup=page.locator('#airport-lookup')
    expect(lookup).to_be_enabled()
    assert lookup.bounding_box()['y'] < 300
    lookup.fill('YHZ')
    result=page.locator('#airport-matches li')
    expect(result).to_have_count(1)
    latest=page.evaluate('''async () => {
        const {groups}=await (await fetch('./data/index.json')).json();
        const group=groups.find(g=>g.label==='Annual passenger movements');
        const rows=await (await fetch('./data/'+group.file)).json();
        return rows.find(r=>r[0].endsWith('(YHZ)'));
    }''')
    total=f'{latest[4]:,}'
    expect(result.locator('.count')).to_have_text(total)
    expect(result).to_contain_text('passenger movements in '+latest[3])
    expect(result.locator('small a')).to_have_attribute('href',latest[8])
    assert result.locator('.count').bounding_box()['y'] < 450
    assert page.url==home
    expect(page.locator('#pace')).to_be_hidden()
    result.get_by_role('link',name='Airport profile',exact=False).click()
    expect(page.locator('.profile-headline .intro')).to_contain_text(total)
    assert page.locator('#movements select').bounding_box()['y'] < 540
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(home)
    page.click('#airport-examples button:text("Toronto")')
    expect(result.first).to_contain_text('Pearson')
    lookup.press('Escape')
    expect(page.locator('#pace')).to_be_visible()
    lookup.fill('Ontario')
    before=result.count()
    page.click('#lookup-more')
    assert result.count() > before
    lookup.fill('unknown airport name')
    expect(page.locator('#lookup-status')).to_contain_text('No match')
    page.click('#lookup-clear')
    expect(lookup).to_be_focused()
    lookup.fill('Berens River')
    lookup.press('Enter')
    expect(page.locator('#airport')).to_have_value('annual-Berens River, Manitoba')
    expect(page.locator('#all-airports')).to_be_checked()
    page.goto(home)
    expect(page.locator('#chart-body')).to_be_visible()
    page.click('#open-finder')
    expect(page.locator('#find-term')).to_be_focused()
    page.fill('#find-term','Berens River')
    expect(page.locator('#picks li')).to_have_count(1)
    assert page.evaluate("document.querySelector('#finder').scrollWidth <= document.querySelector('#finder').clientWidth")
    page.press('#find-term','ArrowDown')
    page.keyboard.press('Tab')
    page.keyboard.press('Enter')
    expect(page.locator('#totals b')).to_have_count(2)
    expect(page.locator('#all-airports')).to_be_checked()
    expect(page.locator('#against')).to_have_value('annual-Berens River, Manitoba')
    page.click('#open-finder')
    page.fill('#find-term','yhz')
    page.press('#find-term','Enter')
    expect(page.locator('#airport option:checked')).to_contain_text('YHZ')
    page.click('#swap')
    expect(page.locator('#airport option:checked')).to_contain_text('YHZ')
    expect(page.locator('#active-mode')).to_have_text('Monthly screening')
    page.click('#open-finder')
    expect(page.locator('#pick-scope')).to_contain_text('Monthly screened passengers')
    page.keyboard.press('Escape')
    page.select_option('#record-order','count')
    expect(page.locator('#sort-note')).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
