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
let studyOrigin;
// Capture the link before fragment navigation moves focus away from it.
document.querySelectorAll('main a[href="#credit"], main a[href="#choice"], main a[href="#masking"]').forEach(link => {
  link.addEventListener('click', event => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) studyOrigin = link;
  });
});
studies.hidden = typeof dialog.showModal === 'function';
function showStudy() {
  if (!studies.hidden) return;
  const study = Array.from(studies.children).find(item => '#' + item.id === location.hash);
  if (!study) {
    if (dialog.open) dialog.close();
    return;
  }
  if (studyOrigin?.hash !== location.hash) studyOrigin = null;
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
      let destination = '#projects';
      if (studyOrigin?.closest('#coffee')) destination = '#coffee';
      if (studyOrigin?.closest('#loans')) destination = '#top';
      if (studyOrigin?.closest('#experience')) destination = '#experience';
      history.replaceState(null, '', location.pathname + location.search + destination);
      studyOrigin?.focus({preventScroll: true});
    }
    studyOrigin = null;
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
let angle = .69;
const gaussianMixture = (x,y) =>
  Math.exp(-11*(x-.13)**2-7*(y+.24)**2) +
  .60*Math.exp(-9*(x+.49)**2-11*(y-.24)**2) +
  .37*Math.exp(-14*(x-.59)**2-10*(y-.37)**2);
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
let drag;
canvas.title = 'Drag horizontally to rotate';
canvas.onkeydown = event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  angle += event.key === 'ArrowLeft' ? -.12 : .12;
  cancelAnimationFrame(tween);
  render(gaussianMixture);
};
canvas.onpointerdown = event => {
  canvas.setPointerCapture(event.pointerId);
  drag = {left:event.clientX, start:angle};
};
canvas.onpointermove = event => {
  if(!drag) return;
  angle = drag.start + 4*(event.clientX-drag.left)/canvas.clientWidth;
  cancelAnimationFrame(tween);
  tween = requestAnimationFrame(() => render(gaussianMixture));
};
canvas.onlostpointercapture = () => { drag = null; };
render(gaussianMixture);

// Keep both picks in memory on this page. No storage, analytics or network requests.
const coffee = $('#coffee');
const question = $('#question');
const promptLine = $('#prompt');
const menuChoices = $('.coffee-menu');
const restart = $('#restart');
const initialQuestion = question.textContent;
const initialPrompt = promptLine.textContent;
let firstPick;

function setRound(round, title, text) {
  coffee.dataset.round = round;
  $('#step').textContent = round === 3 ? 'Your comparison' : 'Choice ' + round + ' of 2';
  question.textContent = title;
  promptLine.textContent = text;
  $('#grande').hidden = round === 1;
  menuChoices.hidden = round === 3;
  $('#comparison').hidden = round !== 3;
  restart.hidden = round === 1;
  $('#price-note').hidden = round !== 1;
  question.focus({preventScroll:true});
  const box = coffee.getBoundingClientRect();
  if (box.top < $('header').offsetHeight || box.bottom > innerHeight) {
    coffee.scrollIntoView({block:'center'});
  }
}

menuChoices.addEventListener('click', event => {
  const cup = event.target.closest('button');
  if (!cup || menuChoices.hidden || event.detail > 1) return;
  if (!firstPick) {
    firstPick = cup.value;
    setRound(2, 'What would you order now?', 'This menu adds a Grande. Pick again, even if you’d keep the same size.');
    return;
  }
  const secondPick = cup.value;
  const summary = firstPick === secondPick
    ? 'You picked ' + firstPick + ' both times.'
    : 'You switched from ' + firstPick + ' to ' + secondPick + '.';
  let insight;
  if (secondPick === 'Grande') {
    insight = 'You chose the new size. Someone else might see the Grande and decide that 4 more ounces for 25¢ makes the Venti worth it.';
  } else if (firstPick === secondPick) {
    insight = 'The Grande gave you a new price to compare, and your choice stayed the same. In my flight study, I tested whether a third ticket changed how often people chose a fully offset flight.';
  } else if (secondPick === 'Venti') {
    insight = 'Did you go from “Is it worth another $2?” to “Why not spend 25¢ more?” In my flight study, I tested whether a third ticket could shift a similar decision.';
  } else {
    insight = 'You chose the smaller cup. The Venti costs just 25¢ more than the Grande, and the Tall still saves you $2. Which price gap mattered more to you?';
  }
  $('#insight').textContent = insight;
  setRound(3, summary, 'The Venti still costs $6. Which size did you compare it with?');
});
function resetCoffee() {
  firstPick = null;
  setRound(1, initialQuestion, initialPrompt);
}
restart.addEventListener('click', resetCoffee);

// Retrospective approval simulation for the LendingClub 2014 cohort.
// Each grid uses its own denominator, either charge-offs or fully repaid loans.
const approvalResults = {
  '70%': [46.4, 27.4],
  '80%': [33.4, 17.9],
  '90%': [18.5, 8.6],
  '100%': [0, 0]
};
const rates = [...document.querySelectorAll('.rate button')];
const grids = [...document.querySelectorAll('.risks svg')];
const svgNS = 'http://www.w3.org/2000/svg';
grids.forEach(grid => {
  for (let i=0; i<100; i++) {
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('cx', 5 + 10*(i%20));
    dot.setAttribute('cy', 10 + 20*Math.floor(i/20));
    dot.setAttribute('r', 3.65);
    grid.append(dot);
  }
});
function selectRate(rate) {
  rates.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === rate)));
  $('#percent').textContent = rate;
  grids.forEach((grid, i) => {
    const value = approvalResults[rate][i];
    grid.nextElementSibling.textContent = value.toFixed(1)+'%';
    Array.from(grid.children).forEach((dot, index) => {
      dot.classList.toggle('filled', index < Math.round(value));
    });
  });
}
rates.forEach(button => button.addEventListener('click', () => selectRate(button.textContent)));
selectRate('80%');

const figures = [
  [coffee, 'Coffee choices'],
  [canvas, 'Gaussian mixture'],
  [$('#loans'), 'Credit risk']
];
let figureIndex = 0;
function showFigure(index) {
  figureIndex = (index + figures.length) % figures.length;
  figures.forEach(([element], i) => { element.hidden = i !== figureIndex; });
  $('#caption').textContent = figures[figureIndex][1];
  $('.fig').textContent = 'Fig. 0'+(figureIndex+1);
  if (['#coffee', '#gaussian', '#loans'].includes(location.hash) &&
      location.hash !== '#' + figures[figureIndex][0].id) {
    history.replaceState(null, '', location.pathname + location.search + '#top');
  }
}
$('#prev').onclick = () => showFigure(figureIndex - 1);
$('#next').onclick = () => showFigure(figureIndex + 1);
function followFigureLink() {
  const index = figures.findIndex(([element]) => '#' + element.id === location.hash);
  if (index === -1) return;
  showFigure(index);
  figures[index][0].scrollIntoView({block:'center'});
  [question, canvas, $('.rate button[aria-pressed="true"]')][index].focus({preventScroll:true});
}
$('article a[href="#coffee"]').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  showFigure(0);
  resetCoffee();
});
window.addEventListener('hashchange',followFigureLink);
followFigureLink();
