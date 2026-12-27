// ============================================================
// Nothing but a Pack of Cards — site.js
// Everything every page shares: the watch, the chapters in the nav,
// the looking-glass (following the cursor, spotting tricks) and the
// Reveal panel. Each chapter adds its own file (e.g. rabbit-hole.js),
// which is loaded AFTER this one and can use everything defined here.
//
// Every chapter page has three states, set on the <html> element:
//   Experience: the trick        (data-mode="dark")
//   Reveal:     it's explained   (data-mode="dark" + class "is-revealed")
//   Fix:        the honest one   (data-mode="good")
// ============================================================

const root = document.documentElement;   // the <html> element

// Which chapter this page is: <body data-chapter="1">
const current = Number(document.body.dataset.chapter || 0);

// Was the page reloaded (rather than reached with a link)?
const navigation = performance.getEntriesByType('navigation')[0];
const wasReloaded = Boolean(navigation && navigation.type === 'reload');

// The watch only counts time LOST to a trick: it stops while you read
// the Reveal, and in the Fix, where nothing is wasting your time.
function isPaused() {
  return root.dataset.mode === 'good' || root.classList.contains('is-revealed');
}


// ---------- 1. The pocket watch (saved in the browser) ----------
// localStorage keeps data in the browser even after the page is closed,
// so the time and clicks add up across all the chapters.
const watchTime = document.querySelector('.watch-time');
const watchClicks = document.querySelector('.watch-clicks');
const watchIcon = document.querySelector('.watch-icon');

const LEDGER_KEY = 'wonderland-ledger';
let ledger = JSON.parse(localStorage.getItem(LEDGER_KEY)) || { seconds: 0, clicks: 0 };

// Reloading the page starts the watch from zero. Moving from one chapter
// to the next (a normal link) keeps the count going.
if (wasReloaded) {
  ledger = { seconds: 0, clicks: 0 };
}

function saveLedger() {
  localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
}

function showLedger() {
  if (!watchTime) return;   // a page without a watch
  const minutes = Math.floor(ledger.seconds / 60);
  const seconds = String(ledger.seconds % 60).padStart(2, '0'); // 5 → "05"
  watchTime.textContent = `${minutes}m ${seconds}s`;
  watchClicks.textContent = `${ledger.clicks} ${ledger.clicks === 1 ? 'click' : 'clicks'}`;
}

// Every second the page is visible (and not paused), add one second
setInterval(function () {
  if (!document.hidden && !isPaused()) {
    ledger.seconds++;
    saveLedger();
    showLedger();
  }
}, 1000);

// Every click counts, unless the watch is paused
document.addEventListener('click', function () {
  if (isPaused()) return;
  ledger.clicks++;
  saveLedger();
  showLedger();
});

showLedger();

// If the watch icon isn't in assets/icons yet, hide the broken image
if (watchIcon) {
  watchIcon.addEventListener('error', function () { watchIcon.style.visibility = 'hidden'; });
}


// ---------- 2. The chapters in the nav ----------
// The nav only shows the chapters you've reached. They're centred,
// so with 1, 2 or 3 icons nobody can tell how many are left.
const CHAPTERS = [
  { icon: '0-rabbit.png',   book: 'Before the Fall',           design: '',                  href: 'index.html' },
  { icon: '1-jam.png',      book: 'Down the Rabbit-Hole',      design: 'Infinite scroll',   href: 'rabbit-hole.html' },
  { icon: '2-key.png',      book: 'The Hall of Doors',         design: 'Fake affordances',  href: 'hall-of-doors.html' },
  { icon: '3-mushroom.png', book: 'Advice from a Caterpillar', design: 'Data-hungry forms', href: 'caterpillar.html' },
  { icon: '4-grin.png',     book: 'The Cheshire Cat',          design: 'Lost navigation',   href: 'cheshire-cat.html' },
  { icon: '5-teacup.png',   book: 'A Mad Tea-Party',           design: 'Fake scarcity',     href: 'tea-party.html' },
  { icon: '6-crown.png',    book: 'The Trial',                 design: 'Rules that change', href: 'trial.html' }
];

const progressList = document.querySelector('.progress');

// The furthest chapter reached so far, saved in the browser
const REACHED_KEY = 'wonderland-reached';
const reachedBefore = Number(localStorage.getItem(REACHED_KEY) || 0);
const reached = Math.max(reachedBefore, current);
localStorage.setItem(REACHED_KEY, reached);

function buildNav() {
  if (!progressList) return;   // a page without the nav (the intro)
  progressList.innerHTML = '';

  CHAPTERS.slice(0, reached + 1).forEach(function (chapter, i) {
    const li = document.createElement('li');
    li.className = 'progress-step';
    const icon = `<img class="progress-icon" src="assets/icons/${chapter.icon}" alt="">`;
    const design = chapter.design ? `<span class="progress-design">${chapter.design}</span>` : '';

    if (i === current) {
      // The chapter you're in: icon, book name, and the design name (shown after the Reveal)
      li.classList.add('is-current');
      li.setAttribute('aria-current', 'step');
      li.innerHTML = `${icon}<span class="progress-names"><span class="progress-book">${chapter.book}</span>${design}</span>`;
    } else {
      // Other chapters: only the icon, a link to go back; the names show on hover
      li.innerHTML = `<a href="${chapter.href}" aria-label="${chapter.book}">${icon}</a>` +
                     `<span class="progress-tooltip"><span class="progress-book">${chapter.book}</span>${design}</span>`;
    }

    // The newest chapter drops in, the first time you get there
    if (i === reached && reached > reachedBefore) li.classList.add('is-new');

    progressList.appendChild(li);
  });
}
buildNav();


// ---------- 3. The looking-glass ----------
// Here: turning it on and off, following the cursor, pulsing after a
// minute, and "spotting" tricks. WHAT it shows is up to each chapter
// (its .xray layer, and an updateXray function in the chapter's file).
const lensButton = document.querySelector('.lens-button');
const lens = document.querySelector('.lens');
const lensHint = document.querySelector('.lens-hint');
const xray = document.querySelector('.xray');

const LENS_RADIUS = 117;   // the lens is 240px wide, minus its border
const LENS_PULSE = 60;     // seconds before the looking-glass starts pulsing
const SPOT_TIME = 700;     // milliseconds the lens has to stay on a trick to spot it

let lensX = -500;
let lensY = -500;
let lensPulseStart = performance.now();

// Chapters can add functions here to hear about every lens movement
// (the Rabbit Hole uses it to keep Alice awake)
const lensMoveListeners = [];

function lensIsOn() {
  return root.classList.contains('lens-on');
}

function setLens(on) {
  root.classList.toggle('lens-on', on);
  lensButton.setAttribute('aria-pressed', String(on));
  lensButton.classList.remove('is-pulsing');
  lensHint.textContent = root.dataset.mode === 'good' ? 'Nothing hidden here.' : 'Look closer\u2026';
}

if (lensButton) {
  lensButton.addEventListener('click', function () {
    setLens(!lensIsOn());
  });
}

window.addEventListener('pointermove', function (event) {
  lensX = event.clientX;
  lensY = event.clientY;
  if (!lensIsOn() || !lens) return;

  // The lens follows the cursor (240px wide, so move it by half to centre it)
  lens.style.transform = `translate(${lensX - 120}px, ${lensY - 120}px)`;
  if (xray) {
    xray.style.setProperty('--lx', `${lensX}px`);
    xray.style.setProperty('--ly', `${lensY}px`);
  }
  lensMoveListeners.forEach(function (listener) { listener(); });
});

// Is the lens centre over this box (with a little margin)?
function lensOver(box, margin) {
  return lensX > box.left - margin && lensX < box.right + margin &&
         lensY > box.top - margin && lensY < box.bottom + margin;
}

// After a minute in the trick without using it, the lens pulses
function restartLensPulse() {
  lensPulseStart = performance.now();
}
setInterval(function () {
  const waited = (performance.now() - lensPulseStart) / 1000;
  if (lensButton && waited > LENS_PULSE && !lensIsOn() && !isPaused()) {
    lensButton.classList.add('is-pulsing');
  }
}, 1000);


// ---------- 4. Spotting tricks ----------
// Each chapter decides what counts as spotting a trick, and calls
// spot('trick-id', 'what you found'). The tricks found are saved per
// chapter, for the Reveal panel and for the conclusion.
const SPOTTED_KEY = 'wonderland-spotted';
let spottedAll = JSON.parse(localStorage.getItem(SPOTTED_KEY)) || {};
if (wasReloaded) spottedAll = {};
const spotted = new Set(spottedAll[current] || []);

function spot(trick, name) {
  if (spotted.has(trick)) return;
  spotted.add(trick);
  spottedAll[current] = Array.from(spotted);
  localStorage.setItem(SPOTTED_KEY, JSON.stringify(spottedAll));

  // feedback: the ring flashes and the hint says what you found
  lens.classList.remove('is-spotting');
  void lens.offsetWidth;                    // a trick to restart the animation
  lens.classList.add('is-spotting');
  lensHint.textContent = `Spotted: ${name}`;
  setTimeout(function () { lensHint.textContent = 'Look closer\u2026'; }, 2000);
}


// ---------- 5. The Reveal panel ----------
const panel = document.querySelector('.reveal-panel');
const panelSpotted = document.querySelector('.panel-spotted');

// Every trick in the list says whether you spotted it, plus a summary line
function showSpotted() {
  const items = document.querySelectorAll('.panel-list li');
  const total = items.length;
  items.forEach(function (li) {
    const found = spotted.has(li.dataset.trick);
    li.classList.toggle('is-spotted', found);
    li.classList.toggle('is-missed', !found);
  });
  const n = spotted.size;
  panelSpotted.textContent = n === 0
    ? `You spotted none of them. The looking-glass could have shown you all ${total}.`
    : n === total
      ? `You spotted all ${total} with the looking-glass!`
      : `You spotted ${n} of ${total} with the looking-glass.`;
}

// The paper blurs only where it has slid up under the nav
if (panel) {
  panel.addEventListener('scroll', function () {
    // where the paper's top edge is now (it starts 105px down, below the nav)
    panel.style.setProperty('--paper-y', `${Math.max(105 - panel.scrollTop, 0)}px`);
  });
}