"""Browser regression test. Run with python and Playwright's Chrome channel installed."""
import argparse
import os
import socket
import subprocess
import tempfile
import base64
import io
import wave
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


@contextmanager
def local_site():
    with tempfile.TemporaryDirectory() as tmp:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        env = {**os.environ, "DB_PATH": str(Path(tmp) / "qa.sqlite"), "PORT": str(port),
               "BIND_HOST": "127.0.0.1", "NODE_ENV": "test", "APP_ORIGIN": f"http://127.0.0.1:{port}"}
        process = subprocess.Popen(["node", "server.mjs"], cwd=ROOT, env=env, stdout=subprocess.PIPE)
        try:
            assert b"listening" in process.stdout.readline()
            yield env["APP_ORIGIN"]
        finally:
            process.terminate()
            process.wait(timeout=10)


def run(browser, base, local):
    errors = []
    def new_page(locale, width):
        context = browser.new_context(locale=locale, viewport={"width": width, "height": 800})
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        return page

    page = new_page("en-US", 1280)
    page.goto(base + "/courses?all=1")
    expect(page.locator("#language-list a")).to_have_count(13)
    page.locator("#language-search").fill("Chinese")
    expect(page.locator("#language-list a")).to_have_count(1)
    page.locator("#language-list a").click()
    expect(page.locator("h1")).to_have_text("Chinese")
    page.get_by_role("link", name="Continue learning", exact=True).click()
    expect(page.locator("h1")).to_have_text("Greetings and courtesy")
    expect(page.locator("dt").first).to_have_text("你好")
    expect(page.locator("dd").first).to_have_text("Hello")
    for index, choice in enumerate([1, 0, 2, 1]):
        page.locator(f'#quiz input[name="q{index}"][value="{choice}"]').check()
    page.locator("#quiz button[type=submit]").click()
    expect(page.locator("#quiz [role=status]")).to_contain_text("4 / 4")
    page.locator(".locale-picker select").select_option("ru")
    expect(page.locator("html")).to_have_attribute("lang", "ru")
    expect(page.locator("dd").first).to_have_text("Здравствуйте")
    expect(page.locator("dt").first).to_have_text("你好")
    page.reload()
    expect(page.locator("html")).to_have_attribute("lang", "ru")
    page.locator(".locale-picker select").select_option("")
    expect(page.locator("html")).to_have_attribute("lang", "en")
    page.goto(base + "/courses")
    expect(page.locator("h1")).to_have_text("Chinese")
    expect(page.locator("progress")).to_have_attribute("value", "1")
    expect(page.get_by_role("link", name="Continue learning", exact=True)).to_have_attribute("href", "/courses?language=zh&lesson=zh-introductions")
    page.get_by_role("link", name="All languages", exact=True).click()
    page.locator('.target-picker select').select_option("ja")
    expect(page.locator("h1")).to_have_text("Japanese")
    expect(page.locator(".target-picker select")).to_have_value("ja")
    expect(page.locator("progress")).to_have_attribute("value", "0")
    page.goto(base + "/courses?lesson=zh-scenario-cafe-reading&language=ja")
    expect(page.locator("#quiz fieldset").first.locator("legend")).to_have_text("How does the customer want their tea?")
    assert "language=zh" in page.url
    expect(page.locator("#quiz fieldset").first.locator("input")).to_have_count(3)
    page.goto(base + "/courses?lesson=missing")
    expect(page.locator("h1")).to_have_text("Lesson not found.")
    page.goto(base + "/courses?language=unknown")
    expect(page.locator("#language-list a")).to_have_count(13)
    print("PASS desktop: search, selection, quiz, progress, switch, auto locale, deep links", flush=True)

    mobile = new_page("ar-EG", 360)
    mobile.goto(base + "/courses?language=en")
    expect(mobile.locator("html")).to_have_attribute("dir", "rtl")
    mobile.locator("main .panel a").first.click()
    expect(mobile.locator("dt").first).to_have_attribute("lang", "en")
    expect(mobile.locator("dd").first).to_have_attribute("lang", "ar")
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    mobile.goto(base + "/courses?lesson=en-scenario-cafe-writing")
    draft = mobile.locator('textarea[name="draft"]')
    expect(draft).to_be_enabled()
    draft.fill("Tea without sugar, please.")
    draft.locator("xpath=ancestor::form").locator('button[type="submit"]').click()
    mobile.reload()
    expect(draft).to_have_value("Tea without sugar, please.")
    print("PASS mobile: RTL interface, LTR target, layout, writing and saved draft", flush=True)
    mobile.goto(base + "/courses?ui=en&language=zh")
    mobile.get_by_role("link", name="Continue learning", exact=True).click()
    expect(mobile.locator("html")).to_have_attribute("lang","en")
    expect(mobile.locator("dd").first).to_have_text("Hello")
    expect(mobile.locator("dt").first).to_have_text("你好")
    print("PASS shared English–Chinese course link in an Arabic-language browser", flush=True)

    flow = new_page("en-US", 390)
    flow.goto(base + "/courses?language=zh&lesson=zh-scenario-cafe-reading")
    flow.locator(".target-picker select").select_option("ja")
    expect(flow.locator("#quiz")).to_be_visible()
    assert "ja-scenario-cafe-reading" in flow.url
    flow.locator(".translation-picker select").select_option("ru")
    expect(flow.locator("html")).to_have_attribute("lang","en")
    expect(flow.locator("#quiz legend").first).to_contain_text("чай")
    flow.goto(base + "/studio?language=de")
    flow.locator(".target-picker select").select_option("fr")
    expect(flow.locator("#record")).to_be_visible()
    assert "/studio?" in flow.url
    flow.goto(base + "/dashboard?language=de")
    expect(flow.locator(".target-picker select")).to_have_value("de")
    flow.goto(base + "/practice?language=zh&ui=en&from=en&topic=cafe&mode=cards")
    expect(flow.locator(".practice-prompt [lang=zh]")).to_be_visible()
    flow.locator('[data-action=bookmark]').click()
    expect(flow.locator('[data-action=bookmark]')).to_have_attribute("aria-pressed","true")
    for i in range(4):
        flow.locator('[data-action=reveal]').click()
        expect(flow.locator("#meaning")).to_be_visible()
        flow.locator('[data-action=known]').click()
    expect(flow.locator("#exercise")).to_contain_text("Practice complete")
    flow.goto(base + "/practice?language=zh&ui=en&from=en&mode=cards&deck=notebook")
    expect(flow.locator("#exercise")).to_contain_text("1 / 1")
    flow.locator("#activity-mode").select_option("sentence")
    flow.locator("#activity-topic").select_option("work")
    flow.locator(".target-picker select").select_option("ja")
    expect(flow.locator("#activity-mode")).to_have_value("sentence")
    expect(flow.locator("#activity-topic")).to_have_value("work")
    expect(flow.locator('[name=response]')).to_have_attribute("lang","ja")
    flow.locator('[data-action=hint]').click()
    flow.locator('[name=response]').fill(flow.locator("#sample").inner_text())
    flow.locator("#response button[type=submit]").click()
    expect(flow.locator("#exercise-status")).to_have_text("Correct")
    flow.locator("#activity-mode").select_option("words")
    flow.locator("#activity-topic").select_option("cafe")
    flow.locator(".target-picker select").select_option("zh")
    flow.locator(".translation-picker select").select_option("ru")
    expect(flow.locator("html")).to_have_attribute("lang","en")
    expect(flow.locator("#activity-mode")).to_have_value("words")
    expect(flow.locator(".practice-prompt [lang=ru]")).to_have_text("чай")
    flow.locator('[data-action=bookmark]').click()
    expect(flow.locator('[data-action=bookmark]')).to_have_attribute("aria-pressed","true")
    for answer in ["茶","糖","账单"]:
        flow.locator('[name=response]').fill(answer)
        flow.locator("#response button[type=submit]").click()
        expect(flow.locator("#exercise-status")).to_have_text("Correct")
        flow.locator('[data-action=next]').click()
    expect(flow.locator("#exercise")).to_contain_text("Practice complete · 3 / 3")
    flow.reload()
    expect(flow.locator("#activity-history")).to_contain_text("Word practice")
    flow.locator("#activity-mode").select_option("podcast")
    expect(flow.locator("#listening-transcript li")).to_have_count(4)
    expect(flow.locator("#listening-transcript [lang=ru]")).to_have_count(4)
    flow.locator(".target-picker select").select_option("ja")
    expect(flow.locator("#activity-mode")).to_have_value("podcast")
    expect(flow.locator("#activity-topic")).to_have_value("cafe")
    expect(flow.locator("#listening-transcript [lang=ja]")).to_have_count(4)
    expect(flow.locator("#heard-count")).to_have_text("0 / 4")
    for mode in ["dialogue","chat","roleplay","character","debate","call","photo"]:
        flow.locator("#activity-mode").select_option(mode)
        expect(flow.locator("#activity-mode")).to_have_value(mode)
        if mode=="dialogue":
            expect(flow.locator("#response")).to_be_visible()
            continue
        expect(flow.locator("#script-turn")).to_be_visible()
        if mode=="photo":
            pixel=base64.b64decode(flow.evaluate("document.createElement('canvas').toDataURL('image/png').split(',')[1]"))
            flow.locator("#practice-photo").set_input_files({"name":"practice.png","mimeType":"image/png","buffer":pixel})
            expect(flow.locator("#preview-photo")).to_be_visible()
        flow.locator("#script-turn textarea").fill("私の意見です。")
        flow.locator("#script-turn button[type=submit]").click()
        expect(flow.locator("#script-history li")).to_have_count(1)
    assert flow.evaluate("document.documentElement.scrollWidth <= innerWidth")
    flow.locator("#placement").click()
    expect(flow.locator("#placement-view fieldset")).to_have_count(6)
    for group in flow.locator("#placement-view fieldset").all():
        group.locator("input").first.check()
    flow.locator("#placement-view button").click()
    expect(flow.locator("#placement-view [role=status]")).to_contain_text("/6")
    flow.context.close()
    print("PASS lesson, studio and account target switching, separate translation, vocabulary, listening transcript and all conversation modes", flush=True)

    if local:
        # Exercise the media pipeline without spending any provider credits.
        listener = new_page("en-US", 390)
        listener.add_init_script("Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},getVoices(){return []}}})")
        listener.route("**/api/pronunciation", lambda route: route.fulfill(status=503))
        listener.goto(base + "/practice?language=zh&mode=podcast&topic=cafe")
        listener.locator('[data-action=play]').click()
        expect(listener.locator("#exercise-status")).not_to_be_empty()
        expect(listener.locator("#listening-transcript [aria-current]")).to_have_count(0)
        expect(listener.locator("#heard-count")).to_have_text("0 / 4")
        expect(listener.locator("#activity-history")).to_be_empty()
        listener.unroute("**/api/pronunciation")
        clip = io.BytesIO()
        with wave.open(clip, "wb") as wav:
            wav.setparams((1, 1, 8000, 0, "NONE", ""))
            wav.writeframes(bytes([128]) * 8000)
        played = []
        def play_clip(route):
            played.append(route.request.post_data_json["index"])
            route.fulfill(content_type="audio/mpeg", body=clip.getvalue())
        listener.route("**/api/pronunciation", play_clip)
        listener.locator('[data-line="2"]').click()
        listener.wait_for_function("""() => {
            const audio=document.querySelector('audio');
            if (!audio || audio.paused) return false;
            audio.pause();
            window.staleEnd=audio.onended;
            return true;
        }""")
        listener.locator('[data-action=stop]').click()
        listener.evaluate("window.staleEnd()")
        expect(listener.locator("#heard-count")).to_have_text("0 / 4")
        listener.locator("#playback-rate").select_option("1.25")
        listener.locator('[data-line="0"]').click()
        expect(listener.locator("#listening-transcript li").first).to_have_attribute("aria-current","step")
        expect(listener.locator("#heard-count")).to_have_text("1 / 4")
        listener.reload()
        expect(listener.locator("#heard-count")).to_have_text("1 / 4")
        expect(listener.locator("#activity-history")).to_be_empty()
        listener.locator('[data-action=play]').click()
        expect(listener.locator("#exercise")).to_contain_text("Practice complete", timeout=15000)
        assert played[:2] == [2,0] and played[-3:] == [1,2,3], played
        listener.reload()
        expect(listener.locator("#heard-count")).to_have_text("0 / 4")
        expect(listener.locator("#activity-history li")).to_have_count(1)
        expect(listener.locator("#activity-history")).to_contain_text("Listen and read")
        listener.context.close()
        print("PASS Chrome audio: missing voice, stop, stale completion, rate, four consecutive audio events, single saved session",flush=True)
        # Account credentials are only created in the temporary local database.
        account = new_page("en-US", 1024)
        def authenticate(tab, signup=False):
            tab.goto(base + "/dashboard")
            form = tab.locator("main form")
            form.locator("[name=email]").fill("browser-qa@example.test")
            form.locator("[name=password]").fill("local-browser-test-pass")
            if signup:
                form.locator("[name=mode]").select_option("register")
            form.locator("button[type=submit]").click()
            expect(tab.locator("#logout")).to_be_visible()
        authenticate(account, signup=True)
        account.locator(".target-picker select").select_option("zh")
        expect(account.locator("h1")).to_have_text("My learning")
        account.get_by_role("link", name="Continue learning · Chinese").click()
        expect(account.locator("h1")).to_have_text("Chinese")
        account.get_by_role("link", name="Continue learning", exact=True).click()
        for index, choice in enumerate([1, 0, 2, 1]):
            account.locator(f'#quiz input[name="q{index}"][value="{choice}"]').check()
        account.locator("#quiz button[type=submit]").click()
        expect(account.locator("#quiz [role=status]")).to_contain_text("4 / 4")
        account.goto(base + "/practice?language=zh&mode=cards&topic=cafe")
        account.locator("[data-action=bookmark]").click()
        expect(account.locator("[data-action=bookmark]")).to_have_attribute("aria-pressed","true")
        account.locator("#activity-mode").select_option("words")
        account.locator("[data-action=bookmark]").click()
        expect(account.locator("[data-action=bookmark]")).to_have_attribute("aria-pressed","true")
        other = new_page("en-US", 390)
        authenticate(other)
        expect(other.locator(".target-picker select")).to_have_value("zh")
        expect(other.locator("main li").first).to_contain_text("Greetings and courtesy")
        other.goto(base + "/practice?language=zh&mode=cards&deck=notebook")
        expect(other.locator("#exercise")).to_contain_text("1 / 2")
        expect(other.locator("[data-action=bookmark]")).to_have_attribute("aria-pressed","true")
        other.goto(base + "/courses")
        expect(other.locator("progress")).to_have_attribute("value","1")
        other.locator(".target-picker select").select_option("ja")
        expect(other.locator("h1")).to_have_text("Japanese")
        account.goto(base + "/dashboard")
        expect(account.locator(".target-picker select")).to_have_value("ja")
        expect(account.locator("main")).to_contain_text("No results yet.")
        account.context.close()
        other.context.close()
        print("PASS account: registration, quiz, login in fresh browser, synced language and isolated progress", flush=True)
        targets = ["en","ar","ru","tr","es","fr","de","zh","ja","ko","it","pt","hi"]
        for locale in ["en","ar","ru","tr","es","fr","de","zh","ja","ko","it","pt","hi","uz-Cyrl","uz-Latn"]:
            matrix = new_page(locale, 390)
            for target in targets:
                matrix.goto(base + "/courses?language=" + target)
                expect(matrix.locator("html")).to_have_attribute("lang", locale)
                link = matrix.locator("main .panel a").first
                expect(link).to_have_attribute("href", "/courses?language="+target+"&lesson="+("letters" if target=="ar" else target+"-greetings"))
                link.click()
                expect(matrix.locator("#quiz fieldset").first).to_be_visible()
            matrix.context.close()
        print("PASS browser matrix: 15 interface locales x 13 target courses, including the first lesson", flush=True)
    assert not errors, errors
    page.context.close()
    mobile.context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", help="Existing site for the guest-only smoke test")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        try:
            if args.url:
                run(browser, args.url.rstrip("/"), False)
            else:
                with local_site() as base:
                    run(browser, base, True)
        finally:
            browser.close()
