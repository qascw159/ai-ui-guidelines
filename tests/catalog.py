"""Run from any directory with Playwright and Chromium installed."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(permissions=['clipboard-read', 'clipboard-write'])
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
    page.locator('#prompt').click()
    assert 'DESIGN.md' in page.evaluate('navigator.clipboard.readText()')
    for width in [360, 768, 1440]:
        page.set_viewport_size({'width': width, 'height': 900})
        for theme in ['light', 'dark']:
            for route in ['#variables', '#rules', '#library']:
                page.locator(f'nav a[href="{route}"]').click()
                page.locator(f'nav a[href="{route}"][aria-current]').wait_for()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, theme, route)
                if route == '#variables':
                    assert page.locator('.token').count() == 29
                    page.locator('.token').first.click()
                    assert page.evaluate('navigator.clipboard.readText()') == 'var(--ui-bg)'
            assert page.locator('article:visible').count() == 6
            page.locator('#theme').click()
    search = page.get_by_role('searchbox')
    search.fill('unknown')
    assert page.locator('#empty').is_visible()
    page.locator('#empty button').click()
    search.fill('button')
    assert page.locator('article:visible').count() == 1
    page.locator('.source:visible').click()
    page.locator('#copy-source').click()
    assert 'ui-button--secondary' in page.evaluate('navigator.clipboard.readText()')
    page.keyboard.press('Escape')
    assert page.locator('.source:visible').evaluate('el => el === document.activeElement')
    search.fill('')
    page.locator('#email').fill('broken')
    page.keyboard.press('Tab')
    assert page.locator('.ui-error').is_visible()
    page.locator('#email').fill('test@example.com')
    page.keyboard.press('Tab')
    assert page.locator('#email').get_attribute('aria-invalid') == 'false'
    assert not errors, errors
    browser.close()
    print('Catalog checks passed.')
server.shutdown()
server.server_close()
