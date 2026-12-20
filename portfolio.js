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

// Let people replay the example from the flight project or open it directly.
$('article a[href="#coffee"]').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  resetCoffee();
});
function followCoffeeLink() {
  if (location.hash !== '#coffee') return;
  coffee.scrollIntoView({block:'center'});
  question.focus({preventScroll:true});
}
window.addEventListener('hashchange', followCoffeeLink);
followCoffeeLink();
