// What does not fit in the window (HT-4), read from the boxes on screen; each problem is one line.
// The rules are calendarkit's docs/NARROW.md, the idea its e2e/fit.ts.
export const misfits = (page, headMax) => page.evaluate(headMax => {
  const out = new Set(), W = document.documentElement.clientWidth, SLACK = 2;
  const CONTROLS = 'button, a[href], input, [contenteditable]';
  const name = el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : '.' + el.className} "${el.textContent.trim().slice(0, 40)}"`;
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('script, style, svg, iframe');
  // what lies over the page by design is only compared with itself
  const layer = el => el.closest('.fk-go-shade, .fk-crumb-menu, .fk-header') || document.body;
  const meet = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > SLACK && Math.min(a.b, b.b) - Math.max(a.t, b.t) > SLACK;
  const box = (el, r) => ({ el, l: r.left, t: r.top, r: r.right, b: r.bottom });

  const wide = document.scrollingElement.scrollWidth - W;
  if (wide > 0) out.add(`the page scrolls sideways by ${wide}px`);
  const head = document.querySelector('.fk-header').getBoundingClientRect().height;
  if (head > headMax) out.add(`the header is ${head}px high`);

  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !shown(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const rect of range.getClientRects()) {
      const b = box(el, rect);
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p), r = p.getBoundingClientRect();
        if (s.overflowX !== 'visible') {
          if ((b.r > r.right + SLACK || b.l < r.left - SLACK) && s.textOverflow !== 'ellipsis') out.add(`cut at the side: ${name(el)}`);
          b.l = Math.max(b.l, r.left); b.r = Math.min(b.r, r.right);
        }
        if (s.overflowY !== 'visible') {
          if (s.overflowY === 'hidden' && (b.b > r.bottom + 4 || b.t < r.top - 4)) out.add(`cut at the top or bottom: ${name(el)}`);
          b.t = Math.max(b.t, r.top); b.b = Math.min(b.b, r.bottom);
        }
      }
      if (b.r - b.l < 1 || b.b - b.t < 1) continue;
      if (b.r > W + 1 || b.l < -1) out.add(`past the window's side: ${name(el)}`);
      const lead = (b.b - b.t) * 0.2; // the letters are lower than their line
      texts.push({ ...b, t: b.t + lead, b: b.b - lead });
    }
  }
  texts.forEach((a, i) => texts.slice(i + 1).forEach(b => {
    if (a.el !== b.el && layer(a.el) === layer(b.el) && meet(a, b)) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`);
  }));

  const controls = [...document.querySelectorAll(CONTROLS)].filter(shown).map(el => box(el, el.getBoundingClientRect()));
  controls.forEach((a, i) => {
    if (a.r > W + 1 || a.l < -1) out.add(`control past the window's side: ${name(a.el)}`);
    controls.slice(i + 1).forEach(b => { if (layer(a.el) === layer(b.el) && meet(a, b)) out.add(`controls on each other: ${name(a.el)} and ${name(b.el)}`); });
  });

  // the version: fixed to the window, everything in the page scrolls past it, so nothing may share its columns
  const v = document.getElementById('siteVersion'), vb = box(v, v.getBoundingClientRect());
  if (getComputedStyle(v).position === 'fixed') {
    for (const b of [...texts, ...controls]) if (b.el.closest('main') && Math.min(b.r, vb.r) - Math.max(b.l, vb.l) > 0) out.add(`the version lies over ${name(b.el)}`);
  }

  // every control can be reached: scrolled to, it is the thing under the pointer (with the search open, only the search)
  const open = [...document.querySelectorAll('.fk-go-shade')].find(shown), y = window.scrollY;
  for (const { el } of controls) {
    if (open ? !open.contains(el) : false) continue;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(el.contains(hit) || (layer(hit) !== layer(el) && hit.closest('.fk-crumb-menu')))) out.add(`cannot be reached: ${name(el)}`);
  }
  window.scrollTo(0, y);
  return [...out];
}, headMax);

/** What is tapped and is under 40 px one way; an "::after" that reaches past the box counts. */
export const smallTargets = page => page.evaluate(() => [...document.querySelectorAll('button, a[href], input, [role="option"], [contenteditable], #siteVersion')]
  .filter(el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.matches('.fk-crumb-btn:disabled'))
  .map(el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el, '::after'), reach = s.content !== 'none' && s.position === 'absolute';
    const past = (a, b) => reach ? Math.max(0, -parseFloat(a)) + Math.max(0, -parseFloat(b)) : 0;
    return { el, w: r.width + past(s.left, s.right), h: r.height + past(s.top, s.bottom) };
  })
  .filter(({ w, h }) => w < 39.5 || h < 39.5)
  .map(({ el, w, h }) => `${el.id || el.className}: ${Math.round(w)} x ${Math.round(h)}`));
