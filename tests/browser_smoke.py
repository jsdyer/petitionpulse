import functools, http.server, threading, shutil, os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def run():
    out = root / "browser-checks"
    out.mkdir(exist_ok=True)
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0),
        functools.partial(
            http.server.SimpleHTTPRequestHandler, directory=str(root / "dist")
        ),
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = os.getenv("LIVE_URL") or f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        opts = {
            "executable_path": os.getenv("BROWSER") or shutil.which("google-chrome")
        }
        if os.getenv("LIVE_URL") and os.getenv("HTTPS_PROXY"):
            opts["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
        b = p.chromium.launch(**opts)
        for width in [375, 1240]:
            t = b.new_page(
                viewport={"width": width, "height": 850}, ignore_https_errors=True
            )
            t.add_init_script(
                "Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})"
            )
            t.route(
                "**/assets/tool-metrics.js*",
                lambda r: r.fulfill(
                    status=200, content_type="text/javascript", body=""
                ),
            )
            errors = []
            t.on("pageerror", lambda e: errors.append(str(e)))
            t.goto(url, wait_until="domcontentloaded", timeout=90000)
            t.set_default_timeout(40000)
            t.locator("#ready").wait_for()
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            t.screenshot(path=str(out / f"{width}.png"), full_page=True)
            assert "null" not in t.locator("#detail").inner_text()
            t.fill("#q", "e-7000")
            t.locator("#detail h2").filter(has_text="e-7000").wait_for()
            t.locator("#detail a").filter(
                has_text="Read government response"
            ).wait_for()
            t.locator("#detail .regional-summary").wait_for()
            assert "House" in t.locator("#detail .regional-summary").inner_text() or "signatures" in t.locator("#detail .regional-summary").inner_text()
            t.select_option("#region", "Nova Scotia")
            assert t.input_value("#sort") == "regional"
            t.locator("#detail .regional").click()
            assert "Nova Scotia" in t.locator("#detail .highlight").inner_text()
            t.click("#detail .return")
            assert t.locator(".pick[aria-pressed=true]").evaluate("b => document.activeElement === b")
            t.click("#reset")
            assert not t.input_value("#region") and not t.input_value("#q")
            t.fill("#number", "8999")
            assert "e-8999" in t.locator("#lookup").get_attribute("href")
            assert not errors, errors
            assert not t.locator("#error").inner_text()
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            t.close()
        b.close()
    server.shutdown()


if __name__ == "__main__":
    run()
