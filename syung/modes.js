/* 「지도 모드」 구역 — 큰 그림을 밀거나 노선의 슝을 끌면 그만큼 다음 세계가 비스듬히 열린다.
   이름 · 설명 · 그림은 각 언어 페이지의 역 버튼(data-cap · data-alt · data-src)에 있다 */
const box = document.getElementById('modes');
const stage = box.querySelector('.stage'), rail = box.querySelector('.stations'), cab = box.querySelector('.cab');
const past = box.querySelector('.past'), name = box.querySelector('.cap b'), say = box.querySelector('.cap span');
const kin = box.querySelector('.kin'), races = [...kin.children]; // 스타크래프트의 세 종족
const stops = [...rail.querySelectorAll('button')];
const LAST = stops.length - 1;
// 그림마다 화면에 남길 자리(가로 세로)
const FOCUS = { simcity: '45% 52%', joseon: '37% 38%', terran: '50% 55%', zerg: '60% 45%', protoss: '48% 40%', retro: '43% 30%', sketch: '50% 40%', watercolor: '60% 40%', coaster: '57% 20%' };
const LEAN = 5; // 경계선 기울기(무대 폭의 %)
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const mix = (from, to, part) => from + (to - from) * part;
// 「버스(146번)가」가 괄호 앞뒤에서 줄이 갈리지 않게 붙인다
const glue = (text) => text.replaceAll('(', '\u2060(').replaceAll(')', ')\u2060');

/** 위치 하나를 움직이는 손잡이. draw(위치) 는 매번, pick(번호) 는 고른 모드가 바뀔 때 */
class Slider {
  constructor(root, draw, pick) {
    Object.assign(this, { root, draw, pick, at: 0, chosen: -1, frame: 0, used: false });
    this.set(0);
    this.choose(0);
    // 화면에 처음 들어올 때 한 번 살짝 움직여 밀 수 있다는 것을 보인다
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      if (!this.used && !still.matches) this.glide(0.16, 420, () => this.glide(0, 420));
    }, { threshold: 0.6 });
    watch.observe(root);
  }
  set(at) { this.at = clamp(at, 0, LAST); this.draw(this.at); }
  choose(index) {
    if (index === this.chosen) return;
    this.chosen = index;
    this.pick(index);
  }
  glide(target, time, done, ease = (part) => (part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2)) {
    cancelAnimationFrame(this.frame);
    const from = this.at, start = performance.now();
    const step = (now) => {
      const part = clamp((now - start) / time, 0, 1);
      this.set(from + (target - from) * ease(part));
      if (part < 1) this.frame = requestAnimationFrame(step);
      else done?.();
    };
    this.frame = requestAnimationFrame(step);
  }
  // 멀리 가면 사이의 세계를 차례로 지나간다
  go(index, ease) {
    this.used = true;
    const target = clamp(index, 0, LAST);
    this.choose(target);
    if (still.matches) { cancelAnimationFrame(this.frame); this.set(target); return; }
    this.glide(target, 300 + 190 * Math.abs(target - this.at), undefined, ease);
  }
  /** 가로로 밀 때만 잡는다(세로는 touch-action: pan-y 로 브라우저가 스크롤). where(x, 시작 x, 시작 위치) → 새 위치. able() 이 거짓이면 잡지 않는다 */
  drag(area, where, able = () => true) {
    let hold = null, dragged = false;
    area.addEventListener('pointerdown', (event) => {
      if (event.button || !event.isPrimary || !able()) return;
      dragged = false;
      hold = { id: event.pointerId, x: event.clientX, at: this.at, live: false };
    });
    area.addEventListener('pointermove', (event) => {
      if (event.pointerId !== hold?.id) return;
      if (!hold.live) {
        // 잡기 전에 구역 밖에서 놓으면 pointerup 이 오지 않는다 — 버튼 없이 돌아온 것이면 놓은 것으로 본다
        if (!event.buttons) { hold = null; return; }
        if (Math.abs(event.clientX - hold.x) < 7) return;
        hold.live = dragged = this.used = true;
        hold.at = this.at;
        cancelAnimationFrame(this.frame);
        area.setPointerCapture(event.pointerId);
        area.classList.add('held');
      }
      this.set(where(event.clientX, hold.x, hold.at));
      this.choose(Math.round(this.at));
    });
    const drop = (event) => {
      if (event.pointerId !== hold?.id) return;
      const { live, at } = hold;
      hold = null;
      area.classList.remove('held');
      if (!live) return;
      // 터치로 밀면 뒤따르는 click 이 없다 — 표시를 남겨 두면 다음 누르기(키보드 · VoiceOver)를 삼킨다
      setTimeout(() => { dragged = false; }, 0);
      // 조금만 밀어도 민 쪽으로 넘어간다
      const moved = this.at - at, near = Math.round(this.at);
      const next = moved > 0 ? Math.ceil(this.at) : Math.floor(this.at);
      // 놓은 순간 멈칫하지 않게 빠르게 출발해 천천히 선다
      this.go(Math.abs(moved) > 0.12 && Math.abs(moved) < 1 ? next : near, (part) => 1 - (1 - part) ** 3);
    };
    area.addEventListener('pointerup', drop);
    area.addEventListener('pointercancel', drop);
    // 터치는 처음에 안쪽 요소가 잡고 있어, 넘겨받을 때 그 요소의 lostpointercapture 가 올라온다 — 그것은 놓은 것이 아니다
    area.addEventListener('lostpointercapture', (event) => { if (event.target === area) drop(event); });
    area.addEventListener('click', (event) => {
      if (!dragged) return;
      dragged = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }
}

const layers = stops.map((stop) => {
  const layer = document.createElement('div'), image = new Image(1920, 1152), seam = document.createElement('i');
  image.loading = 'lazy';
  image.src = stop.dataset.src;
  image.alt = '';
  image.draggable = false;
  image.style.objectPosition = FOCUS[stop.dataset.key] ?? FOCUS.terran;
  layer.append(image, seam);
  return { layer, image, seam };
});
// JS 가 없을 때 보이던 첫 그림 자리를 겹친 그림들로 바꾼다
stage.querySelector('img').remove();
stage.prepend(...layers.map(({ layer }) => layer));

// 역 사이마다 점선 한 토막 — 동그라미에 닿지 않고, 마지막 역 뒤에는 없다
const gaps = stops.slice(1).map(() => {
  const gap = document.createElement('i');
  gap.className = 'ahead';
  rail.prepend(gap);
  return gap;
});

let peek = 9; // 멈춰 있을 때 오른쪽에 보이는 다음 세계(무대 폭의 %)
let spots = stops.map(() => 0); // 역마다의 가로 자리(px) — 이름 길이에 따라 칸 폭이 달라 잰다
const spotAt = (at) => {
  const index = Math.min(Math.floor(at), LAST - 1);
  return mix(spots[index], spots[index + 1], at - index);
};
const atSpot = (x) => {
  const index = clamp(spots.filter((spot) => spot <= x).length - 1, 0, LAST - 1);
  return index + (x - spots[index]) / (spots[index + 1] - spots[index]);
};
// 노선이 화면보다 길면(휴대폰) 고른 역을 가운데로 데려온다
const follow = (index, behavior) => rail.scrollTo({ left: spots[index] - rail.clientWidth / 2, behavior });
const draw = (at) => {
  layers.forEach(({ layer, image, seam }, order) => {
    const ahead = order - at; // 0 이하 = 다 열림 · 1 = 살짝 보임 · 2 = 화면 밖
    layer.style.visibility = ahead > -1 && ahead < 2 ? 'visible' : 'hidden';
    layer.style.zIndex = order;
    const edge = ahead <= 1 ? mix(-LEAN - 1, 100 - peek, Math.max(ahead, 0)) : mix(100 - peek, 101 + LEAN, ahead - 1);
    layer.style.clipPath = ahead > 0 ? `polygon(${edge + LEAN}% 0,120% 0,120% 100%,${edge - LEAN}% 100%)` : 'none';
    seam.hidden = ahead <= 0;
    seam.style.clipPath = `polygon(${edge + LEAN}% 0,calc(${edge + LEAN}% + 6px) 0,calc(${edge - LEAN}% + 6px) 100%,${edge - LEAN}% 100%)`;
    image.style.transform = `translateX(${7 * clamp(ahead, -1, 1)}%)`;
  });
  const spot = spotAt(at);
  cab.style.transform = `translateX(${spot}px)`;
  past.style.transform = `scaleX(${(spot - spots[0]) / (spots[LAST] - spots[0] || 1)})`;
  stops.forEach((stop, order) => stop.classList.toggle('passed', order <= at));
};
// 고른 역의 이름 · 설명 · 대체 글. 스타크래프트에서는 설명 자리에 종족 고르기가 나온다
const tell = (index) => {
  stops.forEach((stop, order) => stop.setAttribute('aria-pressed', String(order === index)));
  layers.forEach(({ image }, order) => { image.alt = order === index ? stops[order].dataset.alt : ''; });
  [name.textContent, say.textContent] = stops[index].dataset.cap.split(' — ').map(glue);
  kin.hidden = stops[index].dataset.key !== 'starcraft';
};
const slider = new Slider(stage, draw, (index) => {
  tell(index);
  follow(index, still.matches ? 'instant' : 'smooth');
});
/** 종족을 고르면 스타크래프트 역의 그림과 글을 그 종족 것으로 바꾼다. 다른 역에 다녀와도 고른 종족이 남는다 */
const enlist = async (race) => {
  const at = stops.findIndex((stop) => stop.dataset.key === 'starcraft'), { image } = layers[at];
  const { key, src, cap, alt } = race.dataset;
  races.forEach((each) => each.setAttribute('aria-pressed', String(each === race)));
  Object.assign(stops[at].dataset, { src, cap, alt });
  if (slider.chosen === at) tell(at);
  // 다 받은 뒤에 바꿔 빈 화면이 스치지 않게 한다. 받는 사이 다른 종족을 골랐으면 버린다
  const next = new Image();
  next.src = src;
  await next.decode().catch(() => {});
  if (stops[at].dataset.src !== src) return;
  image.src = src;
  image.style.objectPosition = FOCUS[key];
};
races.forEach((race) => race.addEventListener('click', () => enlist(race)));
const measure = () => {
  peek = stage.clientWidth < 700 ? 13 : 9;
  spots = stops.map((stop) => stop.firstChild.offsetLeft + stop.firstChild.offsetWidth / 2);
  const clear = stops[0].firstChild.offsetWidth / 2 + 3;
  gaps.forEach((gap, index) => {
    gap.style.left = `${spots[index] + clear}px`;
    gap.style.width = `${spots[index + 1] - spots[index] - 2 * clear}px`;
  });
  past.style.left = `${spots[0]}px`;
  past.style.width = `${spots[LAST] - spots[0]}px`;
  // 넓은 화면은 옆으로 미는 줄이 아니다 — 긴 이름이 칸 밖으로 조금 나온 것을 넘침으로 세지 않는다
  rail.classList.toggle('long', getComputedStyle(rail).overflowX === 'auto' && rail.scrollWidth > rail.clientWidth + 1);
  follow(slider.chosen, 'instant');
  draw(slider.at);
};
slider.drag(stage, (x, from, at) => at - (x - from) / stage.clientWidth);
// 어디를 잡아도 슝이 튀지 않고 손이 움직인 만큼만 간다. 노선이 화면보다 길면 끌기는 노선 스크롤에 맡긴다
slider.drag(rail, (x, from, at) => atSpot(spotAt(at) + x - from), () => !rail.classList.contains('long'));
// 살짝 보이는 다음 세계를 누르면 그리로 간다
stage.addEventListener('click', (event) => {
  const { left, width } = stage.getBoundingClientRect();
  if ((event.clientX - left) / width > 1 - (peek + LEAN) / 100) slider.go(slider.chosen + 1);
});
new ResizeObserver(measure).observe(rail);
document.fonts.ready.then(measure);
stops.forEach((stop, index) => stop.addEventListener('click', () => slider.go(index)));
