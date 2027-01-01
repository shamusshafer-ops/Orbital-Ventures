"""Smoke-test a fresh offline page and compare its three drops to Node."""
from pathlib import Path
import sys, json
from playwright.sync_api import sync_playwright

root, results = (Path(arg).resolve() for arg in sys.argv[1:])
scenario = Path(__file__).with_name('scenario.js').read_text()
manifest = json.loads((results/'manifest.json').read_text())
with sync_playwright() as p:
    browser = p.firefox.launch(timeout=120000)
    ctx = browser.new_context(offline=True, viewport={'width':1366,'height':768})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(180000)
    page.goto((root/'orbital-ventures.html').as_uri(), wait_until='domcontentloaded')
    page.locator('button[onclick="startupNew()"]').wait_for(state='visible')
    record = dict(firefox=browser.version, revision=manifest['revision'], offline=True, cases=[])
    for case in manifest['cases']:
        if case['mode']!='map': continue
        data = page.evaluate('(id)=>{'+scenario+'\nconst d=lunarDrop(id,true);return {outcome:d.outcome,events:d.events,terrain:d.terrain};}',case['id'])
        obs = data['outcome']
        assert case['grade']==obs['grade'] and case['why']==obs['why'], (case,data)
        assert [e['kind'] for e in data['events']]==case['sequence']
        assert abs(data['terrain']-case['terrain'])<.001
        assert abs(obs['tilt']-case['tilt'])<.11 and abs(obs['slid']-case['slid'])<.11
        record['cases'].append(dict(id=case['id'], **data))
    assert page.evaluate("localStorage.getItem('orbital_ventures_save')===null")
    assert not errors, errors
    (results/'firefox.json').write_text(json.dumps(record,indent=2)+'\n')
    print('Firefox',browser.version,'offline startup and three Moon cases passed')
    browser.close()
