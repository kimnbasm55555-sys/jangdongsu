// 대문 줄무늬 전환 계산 시험 (화면 없이)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phaseAt, makeBands, bandPick, fitBox, SHOW, SWAP } from '../js/hero-lines.js';

test('한 작품은 보여 주기 → 줄무늬 전환 순서로 돈다', () => {
  assert.deepEqual(phaseAt(0), { i: 0, swap: 0 });
  assert.deepEqual(phaseAt(SHOW - 1), { i: 0, swap: 0 });
  const mid = phaseAt(SHOW + SWAP / 2);
  assert.equal(mid.i, 0); assert.ok(mid.swap > 0.4 && mid.swap < 0.6);
  assert.deepEqual(phaseAt(SHOW + SWAP), { i: 1, swap: 0 });
});

test('줄무늬는 화면 높이를 빈틈없이 덮고 두께는 2~18px', () => {
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bands = makeBands(900, rnd);
  assert.equal(bands[0].y, 0);
  for (let k = 1; k < bands.length; k++) assert.equal(bands[k].y, bands[k - 1].y + bands[k - 1].h);
  const last = bands.at(-1); assert.equal(last.y + last.h, 900);
  assert.ok(bands.every((b) => b.h >= 2 && b.h <= 18 && b.t >= 0 && b.t <= 1));
});

test('전환이 진행될수록 새 작품 줄이 늘어나 끝에는 모두 새 작품', () => {
  const bands = makeBands(600, Math.random);
  const share = (p) => bands.filter((b) => bandPick(b, p).useNext).length / bands.length;
  assert.equal(share(0), 0);
  assert.ok(share(0.5) > 0.2 && share(0.5) < 0.8);
  assert.equal(share(1), 1);
  // 처음과 끝에는 줄이 옆으로 밀리지 않음
  assert.equal(bandPick(bands[3], 0).dx, 0);
  assert.equal(bandPick(bands[3], 1).dx, 0);
});

test('작품은 비율을 지키며 정해진 칸 안에 들어간다', () => {
  const b = fitBox(800, 1200, { x: 700, y: 60, w: 640, h: 720 });
  assert.ok(b.w <= 640 && b.h <= 720); assert.equal(Math.round(b.w / b.h * 1200), 800);
  assert.equal(b.x + b.w, 700 + 640); // 오른쪽에 붙임
});
