// 장동수 작가 사이트 — 모든 페이지 공통 (머리·발·크게 보기) + 페이지별 화면
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = document.body.dataset.page;
const INSTAGRAM = 'https://www.instagram.com/_artanato/';
const MID = 'https://studiomid.vercel.app/';

function header() {
  const nav = [['index.html#rooms', 'Works', 'home'], ['nbc.html', 'No Brain Child', 'nbc'], ['about.html', 'About', 'about']];
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="top">
      <a class="name" href="index.html">Dongsu Jang</a>
      <nav aria-label="메뉴">${nav.map(([h, t, k]) => `<a href="${h}"${k === page || (page === 'room' && k === 'home') ? ' class="on"' : ''}>${t}</a>`).join('')}
        <a href="${INSTAGRAM}" target="_blank" rel="noopener">Instagram</a></nav>
    </header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="foot">
      <span>© 장동수 Dongsu Jang. 모든 작품 이미지의 저작권은 작가에게 있습니다.</span>
      <a href="${MID}" target="_blank" rel="noopener">메디컬 일러스트 작업은 studioMID</a>
    </footer>`);
}

// 사진 보호(오른쪽 클릭·끌어가기 막기) + 크게 보기
function protect() {
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('img')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img')) e.preventDefault(); });
}
function zoom() {
  document.addEventListener('click', (e) => {
    const img = e.target.closest('figure.work img, .photos img');
    if (!img) return;
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', '사진 크게 보기');
    box.innerHTML = `<img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt)}"><p>${esc(img.dataset.cap || img.alt)}</p>`;
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (k) => { if (k.key === 'Escape') close(); };
    box.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.append(box);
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
    const group = d.shows.map((s) => ({ y: s.year, t: s.title, i: s.info, img: s.photos[0]?.img, href: 'about.html' }));
    const shows = [...solo, ...group].sort((a, b) => b.y.localeCompare(a.y));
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

      <section class="ls-quote"><p>[대표님 작가 노트 한 문장 — 받으면 넣습니다]</p></section>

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
      </section>`;
  },
  room(d) {
    const slug = new URLSearchParams(location.search).get('r');
    const i = d.rooms.findIndex((r) => r.slug === slug);
    if (i < 0) return `<section class="room-head"><h1>Works</h1><p class="info">찾는 전시실이 없습니다. 아래 목록에서 골라 주세요.</p></section>${roomList(d.rooms)}`;
    const r = d.rooms[i], prev = d.rooms[i - 1], next = d.rooms[i + 1];
    document.title = `${r.en} — Dongsu Jang`;
    return `
      <section class="room-head">
        <span class="no">Room ${r.no}</span>
        <h1>${esc(r.en)}</h1>
        <div class="k">${esc(r.ko)}</div>
        <p class="info">${esc(r.info)}</p>
      </section>
      <section class="wall">${r.works.map(work).join('')}</section>
      <nav class="room-nav" aria-label="다른 전시실">
        ${prev ? `<a href="room.html?r=${prev.slug}"><small>이전 전시실</small><span>${esc(prev.en)}</span></a>` : ''}
        ${next ? `<a class="next" href="room.html?r=${next.slug}"><small>다음 전시실</small><span>${esc(next.en)}</span></a>` : `<a class="next" href="index.html#rooms"><small>전시실 목록</small><span>Works</span></a>`}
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
    const group = d.shows.map((s) => ({ y: s.year, t: s.title, i: s.info, photos: s.photos }));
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
      </section>`;
  },
};

header();
protect();
zoom();
const data = await fetch('data/rooms.json').then((r) => r.json());
document.querySelector('main').innerHTML = views[page](data);
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
