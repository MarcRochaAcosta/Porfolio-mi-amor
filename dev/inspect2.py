import json,re
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-sandbox"]); pg=b.new_page()
    pg.goto("http://127.0.0.1:5301/dev/inspect.html"); pg.wait_for_function("document.title=='done'",timeout=60000)
    o=pg.evaluate("window.__out")
    for n in o["names"]: print(re.sub(r"\|.*","",n)[:90])
