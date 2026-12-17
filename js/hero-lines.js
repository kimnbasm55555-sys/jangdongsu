// 장동수 작가 사이트 대문: 조각 사진이 가로 줄무늬로 흩어졌다가 다음 작품으로 바뀜 (MID 대문은 점, 작가 사이트는 선)
export const SHOW = 4600;   // 한 작품을 보여 주는 시간(ms)
export const SWAP = 1150;   // 줄무늬 전환 시간(ms)

// 지금 몇 번째 작품이고, 전환이 얼마나 진행됐는지 (swap 0~1, 0이면 그냥 보여 주는 중)
export function phaseAt(t) {
  const cycle = SHOW + SWAP;
  const i = Math.floor(t / cycle);
  const r = t - i * cycle;
  return { i, swap: r < SHOW ? 0 : (r - SHOW) / SWAP };
}

// 화면 높이를 두께 2~18px 줄로 나눔. t: 이 줄이 새 작품으로 바뀌는 순서(0~1), dir: 밀리는 방향과 세기
export function makeBands(height, rnd = Math.random) {
  const out = [];
  let y = 0;
  while (y < height) {
    const thin = rnd() < 0.7;
    let h = Math.round(thin ? 2 + rnd() * 6 : 8 + rnd() * 10);
    if (height - y < 2) { out[out.length - 1].h += height - y; break; }
    h = Math.min(h, height - y);
    if (height - y - h > 0 && height - y - h < 2) h = height - y;
    // 위아래로 이웃한 줄끼리 비슷한 순서가 되도록 물결 + 흔들림
    const t = Math.min(1, Math.max(0, 0.5 + 0.32 * Math.sin(y / 97) + (rnd() - 0.5) * 0.5));
    out.push({ y, h, t, dir: (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.65) });
    y += h;
  }
  return out;
}

// 전환 진행도 p에서 이 줄을 무엇으로 그릴지: 새 작품인지, 옆으로 얼마나 밀리는지, 빛줄을 넣을지
export function bandPick(b, p) {
  if (p <= 0) return { useNext: false, dx: 0, flash: false };
  if (p >= 1) return { useNext: true, dx: 0, flash: false };
  const near = Math.abs(b.t - p);
  const amp = Math.sin(Math.PI * p);                 // 가운데에서 가장 크게 흔들림
  const kick = near < 0.08 ? 1 - near / 0.08 : 0;     // 바뀌는 순간의 줄은 더 크게
  return { useNext: b.t < p, dx: b.dir * (18 + 90 * kick) * amp, flash: near < 0.012 };
}

// 작품을 비율 그대로 칸 안에 넣음 (오른쪽·세로 가운데 정렬)
export function fitBox(iw, ih, area) {
  const s = Math.min(area.w / iw, area.h / ih);
  const w = iw * s, h = ih * s;
  const x = area.center ? area.x + (area.w - w) / 2 : area.x + area.w - w;
  return { x, y: area.y + (area.h - h) / 2, w, h };
}

const load = (src) => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = no; im.src = src; });

// root 안에 canvas를 그리고 picks(작품 목록)를 순서대로 보여 줌. onChange(i): 캡션 바꾸기용
export function mountHeroLines(root, picks, onChange) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imgs = [];
  let W = 0, H = 0, dpr = 1, bands = [], area = null, shown = -1, start = 0, raf = 0;

  function layout() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = W < 760;
    const top = 40, pad = mobile ? 20 : Math.max(20, Math.min(72, W * 0.05));
    area = mobile ? { x: pad, y: 20, w: W - pad * 2, h: H - 40, center: true }
      : { x: W * 0.42, y: top, w: W * 0.58 - pad, h: H - top - 96 };
    bands = makeBands(Math.ceil(H));
  }

  // 한 장을 줄 단위로 그림 (밀린 만큼 옆으로)
  function drawBand(im, b, dx) {
    const box = fitBox(im.naturalWidth, im.naturalHeight, area);
    const y0 = Math.max(b.y, box.y), y1 = Math.min(b.y + b.h, box.y + box.h);
    if (y1 <= y0) return;
    const sy = (y0 - box.y) / box.h * im.naturalHeight, sh = (y1 - y0) / box.h * im.naturalHeight;
    ctx.drawImage(im, 0, sy, im.naturalWidth, sh, box.x + dx, y0, box.w, y1 - y0);
  }
  function drawWhole(im) {
    const box = fitBox(im.naturalWidth, im.naturalHeight, area);
    ctx.drawImage(im, box.x, box.y, box.w, box.h);
  }

  function frame(now) {
    const t = now - start;
    const { i, swap } = phaseAt(t);
    const cur = imgs[i % imgs.length], next = imgs[(i + 1) % imgs.length];
    ctx.clearRect(0, 0, W, H);
    if (!swap || !next) {
      drawWhole(cur);
      if (shown !== i % imgs.length) { shown = i % imgs.length; onChange?.(shown); }
    } else {
      const p = swap * swap * (3 - 2 * swap); // 부드럽게 시작·끝
      for (const b of bands) {
        const k = bandPick(b, p);
        drawBand(k.useNext ? next : cur, b, k.dx);
        if (k.flash) { ctx.fillStyle = 'rgba(236,230,220,.55)'; ctx.fillRect(area.x - 40, b.y, area.w + 80, 1); }
      }
      if (p > 0.5 && shown !== (i + 1) % imgs.length) { shown = (i + 1) % imgs.length; onChange?.(shown, true); }
    }
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => layout());
  (async () => {
    const first = await load(picks[0].img);
    imgs.push(first);
    layout(); ro.observe(canvas);
    root.classList.add('on');
    if (reduce) { drawWhole(first); onChange?.(0); return; }
    start = performance.now();
    raf = requestAnimationFrame(frame);
    // 나머지는 첫 장을 보여 준 뒤 차례로 불러옴 (다 오기 전에는 있는 것만 돌림)
    for (const p of picks.slice(1)) { try { imgs.push(await load(p.img)); } catch { /* 빠진 사진은 건너뜀 */ } }
  })();

  // 화면 밖이거나 탭이 가려지면 멈춤
  document.addEventListener('visibilitychange', () => {
    if (reduce || !imgs.length) return;
    if (document.hidden) cancelAnimationFrame(raf);
    else { start = performance.now() - (shown >= 0 ? shown : 0) * (SHOW + SWAP); raf = requestAnimationFrame(frame); }
  });
  return { stop() { cancelAnimationFrame(raf); ro.disconnect(); } };
}
