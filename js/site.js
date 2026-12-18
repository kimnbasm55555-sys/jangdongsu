// 장동수 작가 사이트 — 모든 페이지 공통 (머리·발·크게 보기) + 페이지별 화면
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = document.body.dataset.page;
const INSTAGRAM = 'https://www.instagram.com/_artanato/';
const MID = 'https://studiomid.vercel.app/';

function header() {
  const roomSlug = new URLSearchParams(location.search).get('r');
  const nav = [['index.html#rooms', 'Works', 'home'], ['about.html', 'About', 'about'], ['room.html?r=medical-art', 'Medical Art', 'medical-art'], ['nbc.html', 'No Brain Child', 'nbc'], ['room.html?r=medical-sculpture', 'Medical Sculpture', 'medical-sculpture']];
  const menuRooms = ['medical-art', 'medical-sculpture', 'no-brain-child'];
  const on = (k) => (page === 'room'
    ? k === roomSlug || (k === 'nbc' && roomSlug === 'no-brain-child') || (k === 'home' && !menuRooms.includes(roomSlug))
    : k === page);
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="top">
      <a class="name" href="index.html">Dongsu Jang</a>
      <nav aria-label="메뉴">${nav.map(([h, t, k]) => `<a href="${h}"${on(k) ? ' class="on"' : ''}>${t}</a>`).join('')}</nav>
    </header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="foot">
      <span>© 장동수 Dongsu Jang. 모든 작품 이미지의 저작권은 작가에게 있습니다.</span>
      <span class="foot-links"><a href="${INSTAGRAM}" target="_blank" rel="noopener">Instagram</a><a href="${MID}" target="_blank" rel="noopener">메디컬 일러스트 작업은 studioMID</a></span>
    </footer>`);
}

// 사진 보호(오른쪽 클릭·끌어가기 막기) + 크게 보기
function protect() {
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img')) e.preventDefault(); });
}
function zoom() {
  const PICS = 'figure.work img, .photos img, .views img';
  document.addEventListener('click', (e) => {
    const img = e.target.closest(PICS);
    if (!img) return;
    // 같은 줄(전시 사진 줄·작품 벽·선반)에 있는 사진을 차례로 넘겨 봄
    const group = img.closest('.photos, .views-row, .wall, .shelf') || img.parentElement;
    const list = [...group.querySelectorAll(PICS)];
    let i = list.indexOf(img);
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', '사진 크게 보기');
    const many = list.length > 1;
    box.innerHTML = `
      <button class="lb-close" type="button" aria-label="닫기">×</button>
      ${many ? '<button class="lb-prev" type="button" aria-label="이전 사진">‹</button><button class="lb-next" type="button" aria-label="다음 사진">›</button>' : ''}
      <img alt=""><p class="lb-cap"></p>${many ? '<span class="lb-count"></span>' : ''}`;
    const big = box.querySelector('img'), cap = box.querySelector('.lb-cap'), count = box.querySelector('.lb-count');
    const src = (el) => el.currentSrc || el.src;
    const show = (n) => {
      i = (n + list.length) % list.length;
      const el = list[i];
      big.classList.remove('in'); void big.offsetWidth;
      big.src = src(el); big.alt = el.alt; big.classList.add('in');
      cap.textContent = el.dataset.cap || el.alt;
      if (count) count.textContent = `${i + 1} / ${list.length}`;
      if (many) [i + 1, i - 1].forEach((k) => { new Image().src = src(list[(k + list.length) % list.length]); });
    };
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (k) => {
      if (k.key === 'Escape') close();
      else if (many && k.key === 'ArrowRight') show(i + 1);
      else if (many && k.key === 'ArrowLeft') show(i - 1);
    };
    box.addEventListener('click', (ev) => {
      if (ev.target.closest('.lb-next') || (many && ev.target === big)) show(i + 1);
      else if (ev.target.closest('.lb-prev')) show(i - 1);
      else close();
    });
    let x0 = null;  // 휴대폰: 옆으로 밀어서 넘기기
    box.addEventListener('touchstart', (t) => { x0 = t.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (t) => {
      if (x0 === null || !many) return;
      const dx = t.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
    });
    document.addEventListener('keydown', onKey);
    document.body.append(box);
    show(i);
  });
}

// 대문에 차례로 걸 작품(사진 파일 이름)과 대표작
const HERO = ['s3_01', 's3_03', 's3_08', 's1_02', 's2_09', 's1_10'];
const FEATURED = ['s3_02', 's1_03', 's2_03', 's3_04', 's2_11', 's1_05'];

async function startHero(picks) {
  const root = document.querySelector('.hl');
  if (!root || !picks.length) return;
  const { mountHeroLines, SHOW, SWAP } = await import('./hero-lines.js');
  const cap = root.querySelector('.hl-cap'), count = root.querySelector('.hl-count span'), bar = root.querySelector('.hl-count i');
  mountHeroLines(root, picks, (i) => {
    const w = picks[i];
    cap.href = `room.html?r=${w.room.slug}`;
    cap.innerHTML = `<b>${esc(w.title)}</b><span>${esc([w.material, w.size, w.year].filter(Boolean).join(', '))}</span>`;
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(picks.length).padStart(2, '0')}`;
    bar.style.setProperty('--d', `${SHOW + SWAP}ms`); bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run');
  });
}

// 벽 캡션: 제목 / 재료 / 크기 / 연도 (조형물은 의뢰처)
const capText = (w) => [w.title, w.material || w.client, w.size, w.year].filter(Boolean).join(', ');
const label = (w) => `<figcaption class="label"><b>${esc(w.title)}</b>${[w.material || w.client, w.size, w.year].filter(Boolean).map(esc).join('<br>')}</figcaption>`;
const work = (w, i) => `<figure class="work"><img src="${esc(w.img)}" alt="${esc(w.title)}" data-cap="${esc(capText(w))}" loading="${i < 2 ? 'eager' : 'lazy'}">${label(w)}</figure>`;

// 전시 정보 · 전시 장면 · 글 (data/texts.json)
const facts = (list) => list?.length ? `<dl class="facts show-facts">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
const viewStrip = (list) => list?.length ? `
  <section class="views">
    <h2 class="sec">전시 장면 · 세부</h2>
    <div class="views-row">${list.map((v) => `<figure><img src="${esc(v.img)}" alt="${esc(v.cap)}" data-cap="${esc(v.cap)}" loading="lazy"><figcaption>${esc(v.cap)}</figcaption></figure>`).join('')}</div>
  </section>` : '';
const paras = (list, open = 2) => list.length > open + 1
  ? `${list.slice(0, open).map((x) => `<p>${esc(x)}</p>`).join('')}<details><summary>전문 보기</summary>${list.slice(open).map((x) => `<p>${esc(x)}</p>`).join('')}</details>`
  : list.map((x) => `<p>${esc(x)}</p>`).join('');
const qaHtml = (qa, open = 4) => {
  const item = (x) => `<div class="qa${x.q ? ' q' : ''}"><span class="who">${esc(x.who)}</span><div>${x.p.map((y) => `<p>${esc(y)}</p>`).join('')}</div></div>`;
  return qa.length > open + 1
    ? `${qa.slice(0, open).map(item).join('')}<details><summary>전문 보기</summary>${qa.slice(open).map(item).join('')}</details>`
    : qa.map(item).join('');
};
const textBlock = (t) => `
  <article class="text">
    <div class="text-k">${esc(t.kind)}</div>
    <div class="text-b">
      <h3>${esc(t.title)}</h3>
      <p class="by">${esc(t.author)}</p>
      ${t.summary ? `<p>${esc(t.summary)}</p>` : ''}
      ${t.qa ? qaHtml(t.qa) : ''}
      ${t.full?.length ? paras(t.full) : ''}
      ${t.source ? `<p class="src-one">출처: ${esc(t.source)}</p>` : ''}
    </div>
  </article>`;
const texts = (list, src) => list?.length ? `
  <section class="texts">
    <h2 class="sec">글</h2>
    ${list.map(textBlock).join('')}
  </section>` : '';

const special = (sp, show) => sp ? `
  <section class="special" id="${esc(sp.id)}">
    <h2 class="sec">${esc(sp.label)}</h2>
    <div class="special-head">
      <h3>${esc(sp.title)} <span>${esc(sp.ko)}</span></h3>
      <p>${esc(sp.lead)}</p>
      ${facts(sp.facts)}
    </div>
  </section>
  ${show ? viewStrip(show.photos.map((p) => ({ img: p.img, cap: p.cap }))).replace('<h2 class="sec">전시 장면 · 세부</h2>', '') : ''}` : '';

// 영상: 처음엔 표지 그림만, 누르면 유튜브 재생 (페이지가 무거워지지 않게)
const film = (v) => `
  <section class="film">
    <h2 class="sec">영상</h2>
    <div class="film-box">
      <button class="film-play" type="button" data-yt="${esc(v.id)}" aria-label="${esc(v.title)} 재생">
        <img src="https://i.ytimg.com/vi/${esc(v.id)}/maxresdefault.jpg" alt="" loading="lazy"><span class="film-btn" aria-hidden="true"></span>
      </button>
    </div>
    <p class="film-t">${esc(v.title)}</p>
    <p class="film-m">${v.meta.map(esc).join(' · ')}</p>
  </section>`;
document.addEventListener('click', (e) => {
  const b = e.target.closest('.film-play');
  if (!b) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
  f.title = b.getAttribute('aria-label');
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  b.replaceWith(f);
});

const roomList = (rooms) => `
  <section class="rooms" id="rooms">
    <h2>전시실</h2>
    ${rooms.map((r) => `
      <a class="room-link" href="room.html?r=${r.slug}">
        <span class="no">${r.no}</span>
        <span><span class="t">${esc(r.en)}</span><span class="k">${esc(r.ko)} · ${r.works.length}점</span></span>
        <span class="y">${esc(r.year)}</span>
        <img src="${esc(r.cover)}" alt="" loading="lazy">
      </a>`).join('')}
  </section>`;

const views = {
  home(d) {
    const all = d.rooms.flatMap((r) => r.works.map((w) => ({ ...w, room: r })));
    const byImg = (f) => all.find((w) => w.img === `img/${f}.jpg`);
    const picks = HERO.map(byImg).filter(Boolean);
    const featured = FEATURED.map(byImg).filter(Boolean);
    const solo = d.rooms.filter((r) => /개인전/.test(r.info)).map((r) => ({ y: r.year, t: `${r.en} ${r.ko}`, i: r.info, img: r.cover, href: `room.html?r=${r.slug}` }));
    const shows = solo.sort((a, b) => a.y.localeCompare(b.y));
    const others = d.rooms.filter((r) => !/개인전/.test(r.info));
    queueMicrotask(() => startHero(picks));
    return `
      <section class="hl" aria-label="대표 작품">
        <canvas aria-hidden="true"></canvas>
        <div class="hl-who">
          <h1>Dongsu <span>Jang</span></h1>
          <p>조각을 전공하고 의과대학 해부학교실에서 인체를 그려 온 장동수의 전시와 조형 작업을 모았습니다.</p>
        </div>
        <a class="hl-cap" href="room.html?r=${picks[0].room.slug}">
          <b>${esc(picks[0].title)}</b><span>${esc([picks[0].material, picks[0].size, picks[0].year].filter(Boolean).join(', '))}</span>
        </a>
        <div class="hl-count"><span>01 / ${String(picks.length).padStart(2, '0')}</span><i></i></div>
      </section>

      <section class="ls-intro">
        <div class="ls-text">
          <h2>Dongsu Jang</h2>
          <p>조각을 전공하고 2002년 연세대학교 의과대학 해부학교실에서 의학 그림을 그리기 시작했습니다. 2010년 studioMID(스튜디오엠아이디)를 세워 메디컬 일러스트레이터로 일하면서, 인체와 뇌를 주제로 한 조각과 설치 작업을 개인전 세 차례로 발표했습니다.</p>
          <p class="ls-links"><a href="about.html">전시 이력</a><a href="${INSTAGRAM}" target="_blank" rel="noopener">Instagram</a></p>
        </div>
        <figure class="ls-photo"><img src="img/artist-work.jpg" alt="흉상을 다듬고 있는 장동수" loading="lazy"><figcaption>흉상을 다듬고 있는 장동수</figcaption></figure>
      </section>

      <section class="ls-quote"><p>${esc(d.texts.quote?.text || '')}</p>${d.texts.quote?.by ? `<span>${esc(d.texts.quote.by)}</span>` : ''}</section>

      <section class="ls-works">
        <h2>대표작</h2>
        <div class="ls-grid">${featured.map((w, k) => `
          <a class="ls-w ls-w${k + 1}" href="room.html?r=${w.room.slug}">
            <img src="${esc(w.img)}" alt="${esc(w.title)}" loading="lazy">
            <span class="ls-l"><b>${esc(w.title)}</b>${esc([w.year, w.material, w.size].filter(Boolean).join(' · '))}</span>
          </a>`).join('')}
        </div>
      </section>

      <section class="ls-shows" id="rooms">
        <h2>전시</h2>
        <ol>${shows.map((e) => `
          <li><a href="${e.href}">
            ${e.img ? `<img src="${esc(e.img)}" alt="" loading="lazy">` : '<span class="ph"></span>'}
            <span class="t">${esc(e.t)}</span><span class="i">${esc(e.i)}</span><span class="y">${esc(e.y)}</span>
          </a></li>`).join('')}</ol>
        <p class="ls-others">그 밖의 작업 ${others.map((r) => `<a href="room.html?r=${r.slug}">${esc(r.ko)}</a>`).join('')}<a href="about.html">전시 이력 전체</a></p>
      </section>`;
  },
  room(d) {
    const q = new URLSearchParams(location.search);
    if (q.get('s')) return views.show(d, q.get('s'));
    const slug = q.get('r');
    const i = d.rooms.findIndex((r) => r.slug === slug);
    if (i < 0) return `<section class="room-head"><h1>Works</h1><p class="info">찾는 전시실이 없습니다. 아래 목록에서 골라 주세요.</p></section>${roomList(d.rooms)}`;
    const r = d.rooms[i];
    const group = d.rooms.filter((x) => /개인전/.test(x.info) === /개인전/.test(r.info));
    const j = group.indexOf(r), prev = group[j - 1], next = group[j + 1];
    const extra = d.texts.rooms[r.slug] || {};
    const sp = extra.special && d.shows.find((x) => x.slug === extra.special.id);
    document.title = `${r.en} — Dongsu Jang`;
    return `
      <section class="room-head">
        <span class="no">${/개인전/.test(r.info) ? `Exhibition ${r.no}` : `Room ${r.no}`}</span>
        <h1>${esc(r.en)}</h1>
        <div class="k">${esc(r.ko)}</div>
        <p class="info">${esc(r.info)}</p>
        ${facts(d.texts.rooms[r.slug]?.facts)}
      </section>
      <section class="wall">${r.works.map(work).join('')}</section>
      ${viewStrip(extra.views)}
      ${special(extra.special, sp)}
      ${texts(extra.texts, d.texts.source)}
      <nav class="room-nav" aria-label="다른 전시실">
        ${prev ? `<a href="room.html?r=${prev.slug}"><small>이전 전시실</small><span>${esc(prev.en)}</span></a>` : ''}
        ${next ? `<a class="next" href="room.html?r=${next.slug}"><small>다음 전시실</small><span>${esc(next.en)}</span></a>` : `<a class="next" href="index.html#rooms"><small>전시실 목록</small><span>Works</span></a>`}
      </nav>`;
  },
  show(d, slug) {
    const s = d.shows.find((x) => x.slug === slug);
    if (!s) return `<section class="room-head"><h1>Works</h1><p class="info">찾는 전시가 없습니다. 아래 목록에서 골라 주세요.</p></section>${roomList(d.rooms)}`;
    const t = d.texts.shows[slug];
    if (t.merge) { location.replace(`room.html?r=${t.merge}#${slug}`); return ''; }
    const all = d.rooms.flatMap((r) => r.works);
    const shown = (t.works || []).map((f) => all.find((w) => w.img === `img/${f}.jpg`)).filter(Boolean);
    document.title = `${t.en} — Dongsu Jang`;
    return `
      <section class="room-head">
        <span class="no">${esc(s.year)}</span>
        <h1>${esc(t.en)}</h1>
        <div class="k">${esc(t.ko)}</div>
        ${facts(t.facts)}
      </section>
      ${viewStrip(s.photos.map((p) => ({ img: p.img, cap: p.cap })))}
      ${shown.length ? `<section class="wall"><p class="wall-note">${esc(t.worksNote || '')}</p>${shown.map(work).join('')}</section>` : ''}
      ${texts(t.texts, d.texts.source)}
      <nav class="room-nav" aria-label="다른 전시">
        <a href="about.html"><small>작가 소개</small><span>전시 이력</span></a>
        <a class="next" href="index.html#rooms"><small>전시실 목록</small><span>Works</span></a>
      </nav>`;
  },
  nbc(d) {
    const r = d.rooms.find((x) => x.slug === 'no-brain-child');
    return `
      <section class="room-head">
        <span class="no">2008</span>
        <h1>No Brain Child</h1>
        <div class="k">무뇌아이</div>
        <p class="info">${esc(r.info)}</p>
      </section>
      <section class="shelf">${r.works.map(work).join('')}</section>
      <section id="goods">
        <h2 class="sec">굿즈</h2>
        <p>무뇌아이 굿즈를 준비하고 있습니다. 문의는 <a href="${INSTAGRAM}" target="_blank" rel="noopener">인스타그램</a>으로 보내 주세요.</p>
      </section>`;
  },
  about(d) {
    const solo = d.rooms.filter((r) => /개인전/.test(r.info)).map((r) => ({ y: r.year, t: `${r.en} ${r.ko}`, i: r.info, href: `room.html?r=${r.slug}` }));
    const group = d.shows.map((s) => ({ y: s.year, t: s.title, i: s.info, photos: s.photos, href: s.href || '' }));
    const all = [...solo, ...group].sort((a, b) => b.y.localeCompare(a.y));
    return `
      <section class="about">
        <div class="bio">
          <h1>About</h1>
          <p>조각을 전공하고 2002년 연세대학교 의과대학 해부학교실에서 의학 그림을 그리기 시작했습니다. 2010년 studioMID(스튜디오엠아이디)를 세워 메디컬 일러스트레이터로 일하면서, 인체와 뇌를 주제로 한 조각과 설치 작업을 개인전 세 차례로 발표했습니다.</p>
          <dl class="facts">
            <div><dt>학력</dt><dd>2020 · 홍익대학교 미술학 박사</dd></div>
            <div><dt>전시</dt><dd>개인전 3회 · 단체전·초대전 다수</dd></div>
            <div><dt>연락</dt><dd class="links"><a href="${INSTAGRAM}" target="_blank" rel="noopener">인스타그램 @_artanato</a></dd></div>
          </dl>
          <figure class="bio-photo"><img src="img/artist-work.jpg" alt="흉상을 다듬고 있는 장동수" loading="lazy"></figure>
        </div>
        <div class="cv">
          <h2>전시 이력</h2>
          <ol>${all.map((e) => `
            <li><span class="y">${esc(e.y)}</span>
              <span>${e.href ? `<a class="t" href="${e.href}">${esc(e.t)}</a>` : `<span class="t">${esc(e.t)}</span>`}<span class="i">${esc(e.i)}</span>
              ${e.photos ? `<span class="photos">${e.photos.map((p) => `<img src="${esc(p.img)}" alt="${esc(p.cap)}" data-cap="${esc(p.cap)}" loading="lazy">`).join('')}</span>` : ''}</span>
            </li>`).join('')}</ol>
        </div>
      </section>
      ${(d.texts.videos || []).map(film).join('')}`;
  },
};

header();
protect();
zoom();
const [data, extra] = await Promise.all([
  fetch('data/rooms.json').then((r) => r.json()),
  fetch('data/texts.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
]);
data.texts = { rooms: {}, shows: {}, ...extra };
// 초대전·단체전에 상세 페이지 주소(slug) 붙이기
for (const [slug, t] of Object.entries(data.texts.shows)) {
  const s = data.shows.find((x) => x.title.includes(t.match));
  if (s) {
    s.slug = slug;
    s.href = t.merge ? `room.html?r=${t.merge}#${slug}` : `room.html?s=${slug}`;
    for (const p of t.photos || []) if (!s.photos.some((x) => x.img === p.img)) s.photos.push(p);
  }
}
document.querySelector('main').innerHTML = views[page](data);
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
