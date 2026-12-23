/* 무대(#tickets) — 장면 넷을 한 자리에서 넘긴다. 글 · 화면 글자는 모두 페이지에 있고 여기서는 보이는 것만 바꾼다.
   화면에 들어오면 저절로 한 장면씩 가고, 만지면 멈춘다. 움직임 줄이기면 저절로 가지 않는다.
   그림이 여러 장인 장면(도착해서)은 그 장면에 있는 동안 차례로 넘어간다 — 움직임 줄이기면 그 장면을 다시 누를 때만 다음 장.
   스크립트가 없으면 네 장면 글과 승차권이 그대로 이어서 보인다(.on 이 붙어야 한 장면씩 보인다) */
{
  const stage = document.querySelector('.st-stage');
  const screen = stage?.querySelector('.st-screen');
  if (stage && screen) {
    const scenes = [...stage.querySelectorAll('.st-scene')];
    const shots = [...stage.querySelectorAll('.st-shot')];
    const rail = stage.querySelector('.st-rail');
    const buttons = [...rail.querySelectorAll('button')];
    const alarm = stage.querySelector('.st-alarm');
    const line = stage.querySelector('.st-line');
    const swaps = [...stage.querySelectorAll('[data-done]')];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let now = 0;
    let ringTimer = 0;
    let turn = 0;
    let turnTimer = 0;

    stage.querySelector('.st-today').textContent = new Intl.DateTimeFormat(document.documentElement.lang, { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
    for (const swap of swaps) swap.dataset.ride = swap.textContent;

    /* 잠금 화면 — 타는 중(내릴 역 한 정거장 전) 또는 도착 */
    const lock = (arrived) => {
      for (const swap of swaps) swap.textContent = arrived ? swap.dataset.done : swap.dataset.ride;
      line.hidden = arrived;
    };
    const ring = (on) => {
      alarm.hidden = !on;
      screen.classList.toggle('ringing', on);
    };
    /* 장면의 그림 가운데 지금 차례 한 장만 보인다 */
    const paint = (mine) => {
      const shot = mine[turn % mine.length];
      shots.forEach((image) => image.classList.toggle('now', image === shot));
      if (shot) screen.style.setProperty('--bar', shot.dataset.bar);
    };
    const show = (index, from = 0) => {
      now = index;
      turn = from;
      clearTimeout(ringTimer);
      clearInterval(turnTimer);
      stage.dataset.at = String(index);
      rail.style.setProperty('--at', String(index / (buttons.length - 1)));
      scenes.forEach((scene, order) => scene.classList.toggle('now', order === index));
      buttons.forEach((button, order) => {
        button.classList.toggle('passed', order < index);
        button.setAttribute('aria-pressed', String(order === index));
      });
      const mine = shots.filter((image) => Number(image.dataset.at) === index);
      paint(mine);
      screen.classList.toggle('locked', !mine.length);
      if (mine.length > 1) {
        /* 넘어갈 그림은 미리 받아 둔다(바뀔 때 빈 화면이 비치지 않게) */
        for (const image of mine) image.loading = 'eager';
        if (!still) {
          turnTimer = setInterval(() => {
            turn += 1;
            paint(mine);
          }, 2800);
        }
      }
      lock(false);
      ring(false);
      /* 내릴 때 장면: 잠금 화면이 먼저 보이고 조금 뒤 알람이 울린다 */
      if (!mine.length && index > 0) ringTimer = setTimeout(() => ring(true), still ? 0 : 1200);
    };

    /* 좁은 화면에서 눌렀을 때 바뀐 화면이 아래로 잘려 있으면 노선이 화면 위에 남는 데까지만 올린다 */
    const reveal = () => {
      const bottom = stage.querySelector('.st-show').getBoundingClientRect().bottom;
      const room = rail.getBoundingClientRect().top - 12;
      const move = Math.min(room, bottom - innerHeight + 12);
      if (move > 0) scrollBy({ top: move, behavior: still ? 'auto' : 'smooth' });
    };

    let touched = false;
    let autoTimer = 0;
    const stopAuto = () => {
      touched = true;
      clearInterval(autoTimer);
    };
    if (!still) {
      new IntersectionObserver(([entry], watcher) => {
        if (!entry.isIntersecting || touched) return;
        watcher.disconnect();
        autoTimer = setInterval(() => {
          if (touched || now >= scenes.length - 1) clearInterval(autoTimer);
          else show(now + 1);
        }, 3400);
      }, { threshold: 0.5 }).observe(stage);
    }

    rail.addEventListener('click', (event) => {
      const index = buttons.indexOf(event.target.closest('button'));
      if (index < 0) return;
      stopAuto();
      /* 보고 있는 장면을 다시 누르면 그 장면의 다음 그림 */
      show(index, index === now ? turn + 1 : 0);
      reveal();
    });
    alarm.querySelector('button').addEventListener('click', () => {
      stopAuto();
      ring(false);
      lock(true);
    });
    stage.classList.add('on');
    show(0);
  }
}
