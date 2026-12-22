(() => {
  const root = document.documentElement;
  const all = (selector) => [...document.querySelectorAll(selector)];

  const theme = document.querySelector('meta[name="theme-color"]');
  const seasons = all('.season button');
  for (const button of seasons) {
    button.addEventListener('click', () => {
      root.dataset.mood = button.dataset.mood;
      for (const other of seasons) other.setAttribute('aria-pressed', String(other === button));
      theme.content = { summer: '#051826', autumn: '#170f2b', winter: '#08152c', spring: '#0b2c3b' }[
        button.dataset.mood
      ];
    });
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const beam = document.querySelector('.beam');
  const pan = document.querySelector('.pan');
  const words = all('.hot');
  for (const word of words) {
    const show = () => {
      const [x, y, w, h] = word.dataset.spot.split(',').map(Number);
      Object.assign(beam.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
      beam.classList.add('on');
      for (const other of words) other.classList.toggle('on', other === word);
      if (pan.scrollWidth > pan.clientWidth) {
        pan.scrollTo({
          left: (pan.scrollWidth * (x + w / 2)) / 100 - pan.clientWidth / 2,
          behavior: still.matches ? 'auto' : 'smooth',
        });
      }
    };
    const hide = () => {
      beam.classList.remove('on');
      word.classList.remove('on');
    };
    word.addEventListener('pointerenter', show);
    word.addEventListener('focus', show);
    word.addEventListener('click', show);
    word.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      show();
    });
    word.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && document.activeElement !== word) hide();
    });
    word.addEventListener('blur', hide);
  }

  const woods = document.querySelector('.woods');
  const picks = all('.pick button');
  const finds = all('.find');
  const small = matchMedia('(max-width: 760px)');
  const place = ({ dataset: { x, y } }) => (small.matches ? [18 + (x - 52) * 1.7, 10 + (y - 34) * 0.55] : [+x, +y]);
  const mark = (pick) => {
    for (const other of picks) other.setAttribute('aria-pressed', String(other === pick));
  };
  const look = (x, y) => {
    woods.style.setProperty('--x', `${x}%`);
    woods.style.setProperty('--y', `${y}%`);
  };
  const layout = () => {
    finds.forEach((find, i) => {
      const [x, y] = place(picks[i]);
      find.style.left = `${x}%`;
      find.style.top = `${y}%`;
    });
    look(...place(picks.find((pick) => pick.getAttribute('aria-pressed') === 'true') ?? picks[0]));
  };
  layout();
  small.addEventListener('change', layout);
  for (const pick of picks) {
    pick.addEventListener('click', () => {
      woods.classList.remove('live');
      mark(pick);
      look(...place(pick));
    });
  }
  woods.addEventListener('pointermove', (e) => {
    if (e.target.closest('.copy')) return;
    const r = woods.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    woods.classList.add('live');
    look(x, y);
    let near = null;
    let reach = 9;
    for (const pick of picks) {
      const [px, py] = place(pick);
      const gap = Math.hypot(px - x, ((py - y) * r.height) / r.width);
      if (gap < reach) {
        reach = gap;
        near = pick;
      }
    }
    if (near) mark(near);
  });
})();
