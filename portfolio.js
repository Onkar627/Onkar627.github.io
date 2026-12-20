'use strict';
const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const nav = $('#links');
menu.hidden = false;
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = event => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  toggleMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
};
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
$('header').addEventListener('focusout', event => {
  if (!$('header').contains(event.relatedTarget)) toggleMenu(false);
});
const sections = Array.from(nav.querySelectorAll('a'));
function markSection() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const active = atEnd ? sections.at(-1) : sections.filter(link =>
    $(link.hash).getBoundingClientRect().top < innerHeight * .38).pop();
  sections.forEach(link => {
    if (active === link) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markSection, { passive: true });
markSection();

const copy = $('#copy');
copy.hidden = false;
let timer;
copy.onclick = async () => {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText($('#email').textContent);
    copy.textContent = 'Copied!';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren($('#email'));
    copy.textContent = 'Selected — copy now';
  }
  timer = setTimeout(() => copy.textContent = 'Copy email', 2500);
};

// Keep study fragments usable as direct links and as regular text without JS.
const dialog = $('dialog');
const studies = $('#studies');
studies.hidden = typeof dialog.showModal === 'function';
function showStudy() {
  if (!studies.hidden) return;
  const study = Array.from(studies.children).find(item => '#' + item.id === location.hash);
  if (!study) {
    if (dialog.open) dialog.close();
    return;
  }
  study.querySelector('h2').id = 'study-title';
  dialog.append(study);
  dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.addEventListener('close', () => {
  const study = dialog.querySelector('.study');
  if (study) {
    study.querySelector('h2').removeAttribute('id');
    studies.append(study);
    if (location.hash === '#' + study.id) {
      history.replaceState(null, '', location.pathname + location.search + '#projects');
    }
  }
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
});
window.addEventListener('hashchange',showStudy);
showStudy();

// Draw the surface from back to front, hiding mesh lines behind each ridge.
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const shapes = [
  ['Gaussian mixture', (x,y) =>
    Math.exp(-11*(x-.13)**2-7*(y+.24)**2) +
    .60*Math.exp(-9*(x+.49)**2-11*(y-.24)**2) +
    .37*Math.exp(-14*(x-.59)**2-10*(y-.37)**2)],
  ['Radial sinc', (x,y) => {
    const r = 11*Math.hypot(x,y);
    return .18 + .78*(r ? Math.sin(r)/r : 1);
  }],
  ['Saddle surface', (x,y) => (.44 + .36*(x*x-y*y))]
];
let current = 0, angle = .69;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const blue = '#2449ed';
function render(height) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const project = (x,y,z=0) => [315+213*(x*c-y*s),310+85*(x*s+y*c)-245*z];
  ctx.setTransform(canvas.width/630,0,0,canvas.height/440,0,0);
  ctx.clearRect(0,0,630,440);
  ctx.lineJoin = 'round';
  ctx.lineWidth = .89;
  // Sparse background reference points.
  ctx.fillStyle='#c6ccdb';
  for(let x=15;x<630;x+=20) for(let y=30;y<410;y+=20) {
    ctx.fillRect(x,y,1.2,1.2);
  }
  const N = 78;
  let back;
  const reverseX = s<0 ? -1:1, reverseY = c<0 ? -1:1;
  for(let j=0;j<=N;j++) {
    const y = (2*j/N-1)*reverseY;
    const row = [];
    for(let i=0;i<=N;i++) {
      const x = (2*i/N-1)*reverseX;
      row.push(project(x,y,height(x,y)));
    }
    if(back) {
      ctx.beginPath();
      ctx.moveTo(...row[0]);
      for (let k=1;k<=N;k++) ctx.lineTo(...row[k]);
      for (let k=N;k>=0;k--) ctx.lineTo(...back[k]);
      ctx.closePath();
      ctx.fillStyle='#f6f8ff';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(...row[0]);
      for(let k=1;k<=N;k++) ctx.lineTo(...row[k]);
      for(let k=0;k<=N;k++) {
        ctx.moveTo(...row[k]);
        ctx.lineTo(...back[k]);
      }
      ctx.strokeStyle=blue;
      ctx.stroke();
    }
    back=row;
  }
}
let tween;
function change(step) {
  const from = shapes[current][1];
  current = (current + step + shapes.length) % shapes.length;
  const [name,to] = shapes[current];
  $('#caption').textContent = name;
  canvas.setAttribute('aria-label', name + ' surface. Drag or use left and right arrow keys to rotate.');
  $('.fig').textContent = 'Fig. 0'+ (current+1);
  cancelAnimationFrame(tween);
  const start = performance.now();
  function frame(now) {
    const t = motion.matches ? 1 : Math.min(1, Math.max(0,(now-start)/520));
    const a = .5-.5*Math.cos(t*Math.PI);
    render((x,y) => from(x,y)*(1-a)+to(x,y)*a);
    if (t<1) tween=requestAnimationFrame(frame);
  }
  tween=requestAnimationFrame(frame);
}
$('#prev').onclick = () => change(-1);
$('#next').onclick = () => change(1);
let drag;
canvas.title = 'Drag horizontally to rotate';
canvas.onkeydown = event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  angle += event.key === 'ArrowLeft' ? -.12 : .12;
  cancelAnimationFrame(tween);
  render(shapes[current][1]);
};
canvas.onpointerdown = event => {
  canvas.setPointerCapture(event.pointerId);
  drag = {left:event.clientX, start:angle};
};
canvas.onpointermove = event => {
  if(!drag) return;
  angle = drag.start + 4*(event.clientX-drag.left)/canvas.clientWidth;
  cancelAnimationFrame(tween);
  tween = requestAnimationFrame(() => render(shapes[current][1]));
};
canvas.onlostpointercapture = () => { drag = null; };
render(shapes[0][1]);
