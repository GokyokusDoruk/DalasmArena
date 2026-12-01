// Dokunmatik yön pedi + iki buton, tarayıcıda klavye.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const DASH_KEYS = new Set(['Space', 'KeyJ']);
const SKILL_KEYS = new Set(['KeyK', 'Enter']);
const BUFFER_MS = 180; // erken basılan tuş kısa süre hatırlanır

export function createControls(pad, dashButton, skillButton) {
  const held = new Set();
  let stick = { x: 0, y: 0 };
  let padPointer = null;
  const pressed = { dash: -Infinity, skill: -Infinity };
  const holding = { dash: false, skill: false };

  const arrows = Object.fromEntries([...pad.querySelectorAll('[data-dir]')].map(el => [el.dataset.dir, el]));
  const paint = () => {
    const on = {
      left: stick.x < -0.3 || held.has('left'), right: stick.x > 0.3 || held.has('right'),
      up: stick.y < -0.3 || held.has('up'), down: stick.y > 0.3 || held.has('down'),
    };
    for (const [dir, el] of Object.entries(arrows)) el.classList.toggle('on', on[dir]);
  };

  const move = e => {
    const r = pad.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    stick = d < r.width * 0.09 ? { x: 0, y: 0 } : { x: x / d, y: y / d };
    paint();
  };
  const release = e => {
    if (e.pointerId !== padPointer) return;
    padPointer = null;
    stick = { x: 0, y: 0 };
    paint();
  };
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    padPointer = e.pointerId;
    try { pad.setPointerCapture(e.pointerId); } catch { /* sentetik olay */ }
    move(e);
  });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padPointer) move(e); });
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);

  const bind = (el, name) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      holding[name] = true;
      pressed[name] = performance.now();
      el.classList.add('on');
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      el.addEventListener(type, () => { holding[name] = false; el.classList.remove('on'); });
    }
  };
  bind(dashButton, 'dash');
  bind(skillButton, 'skill');

  window.addEventListener('keydown', e => {
    if (KEYS[e.code]) { held.add(KEYS[e.code]); paint(); e.preventDefault(); }
    if (!e.repeat && DASH_KEYS.has(e.code)) { pressed.dash = performance.now(); e.preventDefault(); }
    if (!e.repeat && SKILL_KEYS.has(e.code)) { pressed.skill = performance.now(); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { if (KEYS[e.code]) { held.delete(KEYS[e.code]); paint(); } });

  const reset = () => {
    held.clear();
    stick = { x: 0, y: 0 };
    padPointer = null;
    pressed.dash = pressed.skill = -Infinity;
    holding.dash = holding.skill = false;
    paint();
  };
  window.addEventListener('blur', reset);

  return {
    reset,
    read() {
      const kx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const ky = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      const now = performance.now();
      return {
        x: kx || stick.x,
        y: ky || stick.y,
        dash: holding.dash || now - pressed.dash < BUFFER_MS,
        skill: holding.skill || now - pressed.skill < BUFFER_MS,
      };
    },
  };
}
