"""작가 사이트 화면 점검 (Playwright). 실행: python3 tests/smoke.py"""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8790; BASE = f'http://localhost:{PORT}'
fails = []
def check(ok, msg):
    if not ok: raise AssertionError(msg)

async def page(b, w=1440, h=900):
    pg = await b.new_page(viewport={'width': w, 'height': h}); pg.errors = []
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    return pg

async def home(b):
    pg = await page(b); await pg.goto(BASE + '/index.html'); await pg.wait_for_timeout(1200)
    bg = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
    nums = [int(x) for x in bg[bg.index('(') + 1:-1].split(',')[:3]]
    check(max(nums) < 45, f'바탕이 어둡지 않음 {bg}')
    # 대문: 캔버스에 첫 작품이 그려지고, 5초 뒤 줄무늬 전환 후 다음 작품 캡션으로 바뀜
    check(await pg.locator('.hl.on canvas').count() == 1, '대문 캔버스가 안 켜짐')
    lit = await pg.evaluate("(() => { const c = document.querySelector('.hl canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i] > 0) n++; return n; })()")
    check(lit > 100, f'대문에 작품이 안 그려짐 {lit}')
    cap1 = await pg.inner_text('.hl-cap b'); await pg.wait_for_timeout(5600); cap2 = await pg.inner_text('.hl-cap b')
    check(cap1 != cap2, f'다음 작품으로 안 바뀜 {cap1}')
    # Lisson 배치: 소개 → 작가 사진 → 인용 → 대표작 6점 → 전시 목록
    order = await pg.evaluate("[...document.querySelectorAll('main > section')].map(s => s.className.split(' ')[0])")
    check(order == ['hl', 'ls-intro', 'ls-quote', 'ls-works', 'ls-shows'], f'구역 순서 {order}')
    check(await pg.locator('.ls-intro .ls-photo img[src="img/artist-work.jpg"]').count() == 1, '작가 소개 옆에 작업 사진이 없음')
    check(await pg.locator('.ls-w').count() == 6, '대표작 6점 아님')
    check(await pg.locator('.ls-shows li').count() == 3, '전시 목록이 개인전 3개 아님')
    check(await pg.locator('.ls-others a').count() == 3, '그 밖의 작업 링크 3개 아님')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def room(b):
    pg = await page(b); await pg.goto(BASE + '/room.html?r=no-brain-child'); await pg.wait_for_timeout(1200)
    check(await pg.locator('figure.work').count() == 11, '무뇌아이 작품 11점 아님')
    t = await pg.inner_text('figure.work >> nth=0')
    check('포인트' in t and 'F.R.P' in t and '9×9×22cm' in t, f'벽 캡션 {t}')
    await pg.locator('figure.work img').first.click(); await pg.wait_for_timeout(300)
    check(await pg.locator('.lightbox').count() == 1, '사진 크게 보기 안 열림')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    check(await pg.locator('.lightbox').count() == 0, 'Esc로 안 닫힘')
    prevented = await pg.evaluate("(() => { const e = new MouseEvent('contextmenu', {bubbles: true, cancelable: true}); document.querySelector('figure.work img').dispatchEvent(e); return e.defaultPrevented; })()")
    check(prevented, '오른쪽 클릭이 막히지 않음')
    await pg.goto(BASE + '/room.html?r=없는방'); await pg.wait_for_timeout(600)
    check(await pg.locator('a.room-link').count() == 5, '없는 전시실 주소에서 목록으로 안내 안 함')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def texts(b):
    # 도록 글 전문 · Medical Art 메뉴 · 특별초대전 합치기
    pg = await page(b); await pg.goto(BASE + '/index.html'); await pg.wait_for_timeout(800)
    navs = await pg.locator('header.top nav a').all_inner_texts()
    check(navs == ['Works', 'About', 'Medical Art', 'No Brain Child', 'Medical Sculpture'], f'메뉴 순서 {navs}')
    check(await pg.locator('footer.foot a:has-text("Instagram")').count() == 1, '하단에 Instagram 없음')
    q = await pg.inner_text('.ls-quote')
    check('몸과 마음은 하나' in q and '[' not in q, f'대문 인용 {q}')
    await pg.click('header.top nav a:has-text("Medical Art")'); await pg.wait_for_timeout(1200)
    check(await pg.locator('header.top nav a.on').inner_text() == 'Medical Art', 'Medical Art 메뉴가 켜지지 않음')
    t = await pg.inner_text('main')
    for s in ['홍익대학교 현대미술관(HOMA)', '같은 해 특별초대전', '오대산 월정사 금강루', '몸과 정신, 의식과 시간', '뇌화한 마음의 실재를 향하여', '전문 보기', '출처: 『2016']:
        check(s in t, f'Medical Art에 "{s}" 없음')
    check(await pg.locator('.special + .views img').count() == 5, '특별초대전 사진 5장 아님')
    check(await pg.locator('.qa').count() >= 26, '인터뷰 문답이 다 안 들어감')
    check(await pg.locator('.text .src-one').count() == 3, 'Medical Art 글마다 출처가 없음')
    for r in ['medical-sculpture', 'medical-art']:
        await pg.goto(BASE + f'/room.html?r={r}'); await pg.wait_for_timeout(800)
        cap = await pg.locator('figure.work img[alt="자아의 진실"]').get_attribute('data-cap')
        check('2007' in cap, f'{r} 자아의 진실 연도 {cap}')
    await pg.goto(BASE + '/room.html?r=medical-art'); await pg.wait_for_timeout(800)
    await pg.locator('.text details summary').first.click()
    check(await pg.locator('.text details[open]').count() == 1, '전문 보기가 안 열림')
    await pg.goto(BASE + '/room.html?r=medical-sculpture'); await pg.wait_for_timeout(800)
    check(await pg.locator('header.top nav a.on').inner_text() == 'Medical Sculpture', 'Medical Sculpture 메뉴가 켜지지 않음')
    await pg.goto(BASE + '/room.html?r=no-brain-child'); await pg.wait_for_timeout(800)
    check('평론 원문을 요약' not in await pg.inner_text('main'), '요약 문구가 남아 있음')
    await pg.goto(BASE + '/room.html?s=brain-art'); await pg.wait_for_timeout(1500)
    check('r=medical-art' in pg.url and pg.url.endswith('#brain-art'), f'옛 브레인아트 주소 이동 {pg.url}')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def gallery(b):
    # 사진이 여러 장이면 크게 보기에서 차례로 넘겨 봄
    pg = await page(b); await pg.goto(BASE + '/about.html'); await pg.wait_for_timeout(1000)
    row = pg.locator('.photos').filter(has=pg.locator('img[src="img/ba_01.jpg"]'))
    n = await row.locator('img').count()
    await row.locator('img').first.click(); await pg.wait_for_timeout(300)
    check(await pg.locator('.lb-count').inner_text() == f'1 / {n}', '사진 번호가 1부터 안 나옴')
    await pg.click('.lb-next'); await pg.wait_for_timeout(200)
    check(await pg.locator('.lb-count').inner_text() == f'2 / {n}', '다음 사진으로 안 넘어감')
    check('ba_02' in await pg.locator('.lightbox img').get_attribute('src'), '두 번째 사진이 아님')
    await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(200)
    check(await pg.locator('.lb-count').inner_text() == f'{n} / {n}', '처음에서 이전을 누르면 마지막으로 가야 함')
    await pg.keyboard.press('Escape')
    check(await pg.locator('.lightbox').count() == 0, 'Esc로 안 닫힘')
    await pg.goto(BASE + '/room.html?r=medical-art'); await pg.wait_for_timeout(1000)
    await pg.locator('figure.work img').nth(2).click(); await pg.wait_for_timeout(200)
    check(await pg.locator('.lb-count').inner_text() == '3 / 10', '작품 벽에서 차례 번호 틀림')
    await pg.click('.lb-close')
    check(await pg.locator('.lightbox').count() == 0, '닫기 단추로 안 닫힘')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def film(b):
    pg = await page(b); await pg.goto(BASE + '/about.html'); await pg.wait_for_timeout(1000)
    check(await pg.locator('.film').count() == 0, 'About에 예전 영상이 남아 있음')
    await pg.goto(BASE + '/room.html?r=medical-art'); await pg.wait_for_timeout(1000)
    check(await pg.locator('.film-play').count() == 1, 'Medical Art에 전시 영상이 없음')
    check(await pg.locator('.film iframe').count() == 0, '처음부터 유튜브를 불러옴')
    await pg.click('.film-play'); await pg.wait_for_timeout(300)
    src = await pg.locator('.film iframe').get_attribute('src')
    check('youtube-nocookie.com/embed/COMO7NaB4tU' in src, f'영상 주소 {src}')

async def nbc(b):
    pg = await page(b); await pg.goto(BASE + '/nbc.html'); await pg.wait_for_timeout(1200)
    check(await pg.locator('figure.work').count() == 11, '무뇌아이 인형 사진 수')
    check(await pg.locator('#goods').count() == 1, '굿즈 자리 없음')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def about(b):
    pg = await page(b); await pg.goto(BASE + '/about.html'); await pg.wait_for_timeout(1200)
    t = await pg.inner_text('main')
    for s in ['2020 · 홍익대학교 미술학 박사', 'No Brain Child', '카본 프리', '브레인아트']:
        check(s in t, f'작가 소개에 "{s}" 없음')
    check('[전시명' not in t, '빈칸 표시가 그대로 나옴')
    check(await pg.evaluate("(() => { const i = document.querySelector('.bio-photo img'); return !!i && i.naturalWidth > 1000; })()"), 'About에 작업 사진이 안 보임')
    check(not pg.errors, f'콘솔 오류 {pg.errors}')

async def mobile(b):
    for path in ['/index.html', '/room.html?r=medical-art', '/room.html?s=brain-art', '/nbc.html', '/about.html']:
        pg = await page(b, 375, 760); await pg.goto(BASE + path); await pg.wait_for_timeout(900)
        sw = await pg.evaluate('document.documentElement.scrollWidth')
        check(sw <= 375, f'{path} 가로 넘침 {sw}')
        check(await pg.locator('header nav a').count() >= 3, f'{path} 휴대폰 메뉴 없음')
        await pg.close()

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            only = sys.argv[1:]
            for t in [home, room, texts, gallery, film, nbc, about, mobile]:
                if only and t.__name__ not in only: continue
                try: await t(b); print('PASS', t.__name__)
                except Exception as e: fails.append(t.__name__); print('FAIL', t.__name__ + ':', e)
            await b.close()
    finally:
        srv.terminate()
    print('OK' if not fails else f'FAILED ({len(fails)})')

asyncio.run(main())
