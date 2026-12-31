export function landscape() {
  const sky = document.querySelector('#sky'),
    g = sky.getContext('2d');
  const { width, height } = sky.getBoundingClientRect();
  if (!width || !height) return;
  const w = (sky.width = Math.ceil(width / (width < 650 ? 2.3 : 3.4))),
    h = (sky.height = Math.ceil(height / (width < 650 ? 2.3 : 3.4)));
  let seed = 83;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rect(x, y, width, height, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), width, height);
  }
  const bg = g.createLinearGradient(0, 0, 0, h);
  ['#080d25', '#10133a', '#222054', '#51428a', '#9a74bd'].forEach((c, i) => bg.addColorStop(i / 4, c));
  rect(0, 0, w, h, bg);
  function star(x, y, r2, c) {
    rect(x - r2, y, r2 * 2 + 1, 1, c);
    rect(x, y - r2, 1, r2 * 2 + 1, c);
    if (r2 > 1) rect(x, y, 1, 1, '#fff');
  }
  for (let k = 0; k < (w * h) / 360; k++) {
    const x = rand() * w,
      y = rand() * h * 0.82;
    if (width < 820 && y < 58 && Math.abs(x - w / 2) < 87) continue;
    if (k % 17 === 0) star(x, y, k % 2 ? 1 : 2, k % 3 ? '#acaff2' : '#ffcb95');
    else rect(x, y, 1, 1, ['#9298d4', '#595f9b', '#454a88', '#bec1fa'][k % 4]);
  }
  function planet(x, y, r2) {
    for (let j = -r2 * 2; j <= r2 * 2; j++)
      for (let i = -r2 * 2; i <= r2 * 2; i++) {
        const z = j + 0.31 * i,
          ring = Math.hypot(i * 0.96 - j * 0.28, z * 4.3) / r2;
        const d = Math.hypot(i, j) / r2;
        if (d < 1) {
          const b = Math.floor(z * 0.42 + Math.cos(i * 0.14)),
            dist = Math.hypot(i + r2 * 0.43, j + r2 * 0.65) / r2;
          const colors = ['#d5c0ff', '#ae96f7', '#9473dc', '#775cc6', '#58469e', '#443887', '#382e73'];
          rect(x + i, y + j, 1, 1, colors[Math.min(6, Math.floor(dist * 3) + (b % 3 === 0 ? 1 : 0))]);
        }
        if ((d >= 1 || z > 0) && ring > 1.33 && ring < 1.95)
          rect(x + i, y + j, 1, 1, ring > 1.75 ? '#b699fb' : ring < 1.51 ? '#7967c3' : '#edd0ff');
      }
  }
  const narrow = width < 850 || height < 480;
  if (!narrow) {
    const boardLeft = document.getElementById('console').getBoundingClientRect().left;
    const orbit = (boardLeft * w) / width;
    const radius = Math.min(15, Math.round(w * 0.031));
    planet(orbit - radius * 2.5, h * 0.12, radius);
    star(w * 0.87, h * 0.136, 2, '#ffdaab');
    star(w * 0.74, h * 0.31, 1, '#eab6fc');
    for (let j = 0; j < 3; j++) {
      const x = w * 0.018 + j * 8,
        y = h * 0.083 + j * 4;
      for (let a = 0; a < (j === 1 ? 33 : 15); a++)
        rect(x + a, y - a * 0.52, 1, 1, a < 6 ? '#b2b8ed' : '#494688');
      star(x, y, 1, '#e4dbff');
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = rand() * w,
      y = (0.52 + rand() * 0.28) * h;
    for (let j = 0; j < 5; j++)
      rect(x + rand() * 18, y - j * 1.5, Math.floor(7 + rand() * 18), 2, '#d59eff18');
  }
  for (let i = 0; i < 4; i++) {
    const base = ['#514380', '#382f6a', '#201f48', '#101431'][i],
      light = ['#b58eca', '#8562b2', '#554795', '#2c2862'][i];
    let v = 0;
    for (let x = 0; x < w; x++) {
      v = v * 0.94 + rand() * 2 - 1;
      const edge2 = (Math.abs(x / w - 0.5) * 2) ** 1.4,
        amplitude = narrow ? 0.055 : 0.17;
      const y =
        h * (0.84 + 0.064 * i - edge2 * amplitude) +
        Math.sin(x * 0.105 + i * 5) * 4 +
        Math.sin(x * 0.038 + i) * 6 +
        v * 1.9;
      rect(x, y, 1, h, base);
      if (i < 3) rect(x, y, 1, Math.round(1 + rand() * 2), light);
      if (i >= 2 && rand() > 0.76) {
        const tall = Math.floor((i === 3 ? 8 : 4) + rand() * (i === 3 ? 29 : 14)) * (narrow ? 0.55 : 1);
        for (let j = 0; j < tall; j++) {
          const a = Math.floor(((j % Math.ceil(tall / 3)) + j * 0.55) * 0.22);
          rect(x - a, y - tall + j + 2, 2 * a + 1, 2, base);
        }
      }
    }
  }
  for (let i = 0; i < w / 2; i++) rect(rand() * w, h - rand() * h * 0.08, 1, 1, '#4f4a85');
  const r = document.querySelector('.game-help').getBoundingClientRect();
  const origin = sky.getBoundingClientRect();
  const cx = (r.left + r.width / 2 - origin.left) * w / width;
  const cy = (r.top + r.height / 2 - origin.top) * h / height;
  g.save();
  g.translate(cx, cy);
  g.scale(1, 0.18);
  const radius = (260 * w) / width;
  const mist = g.createRadialGradient(0, 0, 0, 0, 0, radius);
  mist.addColorStop(0, '#090d2df2');
  mist.addColorStop(0.6, '#090d2dde');
  mist.addColorStop(1, '#090d2d00');
  rect(-radius, -radius, Math.ceil(radius * 2), Math.ceil(radius * 2), mist);
  g.restore();
}
export function sprite(mood) {
  const g = document.querySelector('#sprite').getContext('2d');
  g.clearRect(0, 0, 40, 40);
  const dark = '#0a0b2a',
    rim = '#6356be',
    blue = '#9186f6',
    light = '#c4baff',
    white = '#f6f3ff',
    aqua = '#76ffdf',
    yellow = '#ffe181';
  const p = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function block(x, y, w, h, c, r = 1) {
    p(x + r, y, w - 2 * r, h, c);
    p(x, y + r, w, h - 2 * r, c);
  }
  function sparkle(x, y, c) {
    p(x - 2, y, 5, 1, c);
    p(x, y - 2, 1, 5, c);
    p(x, y, 1, 1, white);
  }
  p(17, 5, 4, 6, dark);
  p(18, 5, 2, 6, light);
  block(15, 1, 8, 7, dark, 2);
  block(16, 2, 6, 5, yellow);
  p(17, 3, 2, 2, white);
  for (const x of [1, 30]) {
    block(x, 15, 7, 11, dark);
    block(x + 1, 16, 5, 8, rim);
    p(x + 2, 17, 3, 4, blue);
  }
  block(10, 26, 18, 10, dark, 2);
  block(12, 27, 14, 7, blue);
  p(14, 30, 10, 2, light);
  p(17, 32, 4, 2, aqua);
  for (let i = 0; i < 2; i++) {
    const x = 10 + i * 11;
    block(x, 34, 7, 5, dark);
    block(x + 1, 34, 5, 3, light);
    const y = mood === 'win' ? 9 : 28;
    block(3 + i * 25, y, 7, 7, dark);
    block(4 + i * 25, y + 1, 5, 4, light);
    p(5 + i * 25, y + 1, 2, 2, white);
  }
  block(4, 8, 30, 22, dark, 4);
  block(6, 7, 26, 24, dark, 3);
  block(6, 9, 26, 20, rim, 2);
  block(7, 9, 24, 18, blue, 2);
  block(8, 9, 22, 15, light, 2);
  p(10, 9, 18, 2, white);
  p(8, 11, 5, 2, white);
  block(8, 13, 22, 13, dark, 2);
  block(10, 14, 18, 8, '#19214c', 2);
  for (let i = 0; i < 2; i++) {
    const x = 13 + i * 9;
    if (mood === 'win') {
      p(x - 1, 18, 2, 3, aqua);
      p(x + 1, 16, 2, 2, aqua);
      p(x + 3, 18, 2, 3, aqua);
    } else if (mood === 'puzzled') {
      p(x, 18, 3, 4, aqua);
      p(x + (i ? -1 : 1), 16, 2, 2, aqua);
      p(x + (i ? 1 : -1), 17, 2, 2, aqua);
    } else {
      p(x, 16, 3, 6, aqua);
      p(x, 16, 2, 2, white);
    }
    p(10 + i * 15, 22, 3, 1, '#ff97be');
  }
  if (mood === 'puzzled') {
    p(18, 22, 2, 1, light);
    p(32, 4, 2, 6, yellow);
    p(34, 2, 2, 5, yellow);
    p(36, 8, 3, 2, yellow);
    p(35, 10, 2, 2, yellow);
    p(3, 10, 2, 3, '#7fdbff');
    p(2, 12, 4, 3, '#7fdbff');
  }
  if (mood === 'win') {
    p(17, 21, 4, 2, '#fd91b5');
    sparkle(5, 5, yellow);
    sparkle(35, 28, yellow);
    sparkle(34, 4, aqua);
  }
}
