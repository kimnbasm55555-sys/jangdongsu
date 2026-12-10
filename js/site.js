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
    const hero = d.rooms.find((r) => r.slug === 'medical-art').works[0];
    return `
      <section class="hero">
        <div class="who">
          <h1>Dongsu <span>Jang</span></h1>
          <p>조각을 전공하고 의과대학 해부학교실에서 인체를 그려 온 장동수의 전시와 조형 작업을 모았습니다.</p>
        </div>
        <figure><img src="${esc(hero.img)}" alt="${esc(hero.title)}" fetchpriority="high"><figcaption>${esc(capText(hero))}</figcaption></figure>
      </section>
      ${roomList(d.rooms)}`;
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
          <p>조각을 전공하고 2002년 연세대학교 의과대학 해부학교실에서 의학 그림을 그리기 시작했습니다. 2010년 스튜디오미드를 세워 메디컬 일러스트레이터로 일하면서, 인체와 뇌를 주제로 한 조각과 설치 작업을 개인전 세 차례로 발표했습니다.</p>
          <dl class="facts">
            <div><dt>학력</dt><dd>2020 · 홍익대학교 미술학 박사</dd></div>
            <div><dt>전시</dt><dd>개인전 3회 · 단체전·초대전 다수</dd></div>
            <div><dt>연락</dt><dd class="links"><a href="${INSTAGRAM}" target="_blank" rel="noopener">인스타그램 @_artanato</a></dd></div>
          </dl>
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
