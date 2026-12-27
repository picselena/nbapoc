// ============================================================
// Nothing but a Pack of Cards — script.js
// Chapter 1: Down the Rabbit-Hole
//
// The page has three states:
//   1. Experience: the trick. An endless fall (data-mode="dark").
//   2. Reveal:     the fall freezes and the tricks are explained.
//   3. Fix:        the honest version (data-mode="good").
// ============================================================


// ---------- 1. Elements ----------
const root = document.documentElement;   // the <html> element
const fall = document.querySelector('.fall');
const stage = document.querySelector('.stage');
const bg = document.querySelector('.bg');
const light = document.querySelector('.light');
const darkness = document.querySelector('.darkness');
const objects = Array.from(document.querySelectorAll('.fall .object'));

const jar = document.querySelector('.jar');
const jarImg = document.querySelector('.jar-img');
const jarLabel = document.querySelector('.jar-label');
const aliceSize = document.querySelector('.alice-size');
const aliceImg = document.querySelector('.alice-img');

const loadingMore = document.querySelector('.loading-more');
const dozeBubble = document.querySelector('.doze-bubble');
const zzz = document.querySelector('.zzz');
const fakeScrollbar = document.querySelector('.fake-scrollbar');
const fakeThumb = document.querySelector('.fake-thumb');
const depthFill = document.querySelector('.depth-fill');
const depthLabel = document.querySelector('.depth-label');

const panel = document.querySelector('.reveal-panel');
const panelHow = document.querySelector('.panel-how');
const tagJar = document.querySelector('.tag-jar');
const tagScroll = document.querySelector('.tag-scroll');
const tagAlice = document.querySelector('.tag-alice');

const landing = document.querySelector('.landing');
const seeFixButton = document.querySelector('.see-fix');
const seeTrapButton = document.querySelector('.see-trap');

const watchTime = document.querySelector('.watch-time');
const watchClicks = document.querySelector('.watch-clicks');
const lensButton = document.querySelector('.lens-button');
const lens = document.querySelector('.lens');
const lensHint = document.querySelector('.lens-hint');
const progressList = document.querySelector('.progress');
const watchIcon = document.querySelector('.watch-icon');


// ---------- 2. Settings to play with ----------
const LOOP = 30;          // screens before the page silently jumps back up
const ENDURANCE = 90;     // screens of falling before the Reveal opens by itself
const MIN_FALL = 3;       // screens to fall before stopping counts as "stopping"

const DOZE_BUBBLE = 8;    // seconds without scrolling: "Do cats eat bats?"
const DOZE_SLEEPY = 14;   // seconds: "Do bats eat cats?", z z z, the screen dims
const DOZE_THUMP = 22;    // seconds: "Thump!" and the Reveal
// (moving the looking-glass also counts as being awake: exploring isn't stopping)

const LENS_PULSE = 60;    // seconds before the looking-glass starts pulsing

const LANES = 5;          // vertical columns the objects fall in (they never leave their own)
const SPEED = 1.2;        // how fast objects rise: 1 = as fast as the page scrolls (for depth 1)
const GAP_MIN = 0.4;      // smallest gap between two objects in a column, in screen heights
const GAP_MAX = 1.4;      // biggest gap: bigger numbers = fewer objects on screen at once
const ZOOM = 1.5;         // how much the background zooms in (1 = no zoom)
const WIGGLE = 6;         // default wiggle, in degrees (an object can set its own with data-wiggle)
const SWAY = 14;          // how far objects drift left and right, in pixels
const MILES = 4000;       // how deep the hole is, in the honest version (Alice's own guess)
const ALICE_START = 1.6;  // Alice's size at the top of the hole (1 = her normal size)
const ALICE_END = 0.6;    // her size at the bottom
const ALICE_LANDED = 1.1; // her size sitting on the floor, in the Fix

// People who turned off animations in their system settings get no wiggle
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// ---------- 3. State: what is happening right now ----------
let mode = 'experience';  // 'experience', 'reveal' or 'fix'
let loops = 0;            // how many times the page has jumped back
let lastActivity = performance.now(); // when the user last scrolled
let dozeStage = 0;        // 0 = awake, 1 = bubble, 2 = sleepy
let clock = 0;            // our own clock for the wiggle, so it can slow down
let wiggleSpeed = 1;      // 1 = normal, smaller = sleepier
let lastTime = performance.now();
let chapterStart = performance.now();


// ---------- 4. The pocket watch (saved in the browser) ----------
// localStorage keeps data in the browser even after the page is closed,
// so the time and clicks add up across all the chapters.
const LEDGER_KEY = 'wonderland-ledger';
let ledger = JSON.parse(localStorage.getItem(LEDGER_KEY)) || { seconds: 0, clicks: 0 };

// Reloading the page starts the watch from zero. Moving from one chapter
// to the next (a normal link) keeps the count going.
const navigation = performance.getEntriesByType('navigation')[0];
if (navigation && navigation.type === 'reload') {
  ledger = { seconds: 0, clicks: 0 };
}

function saveLedger() {
  localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
}

function showLedger() {
  const minutes = Math.floor(ledger.seconds / 60);
  const seconds = String(ledger.seconds % 60).padStart(2, '0'); // 5 → "05"
  watchTime.textContent = `${minutes}m ${seconds}s`;
  watchClicks.textContent = `${ledger.clicks} ${ledger.clicks === 1 ? 'click' : 'clicks'}`;
}

// Every second the page is visible, add one second
// The watch only counts time LOST: it stops in the Fix, where the
// design is honest and nothing is wasting your time.
// (mode is declared further down; by the time this runs, it exists)
setInterval(function () {
  if (!document.hidden && mode !== 'fix') {
    ledger.seconds++;
    saveLedger();
    showLedger();
  }
}, 1000);

// Every click counts, except in the Fix
document.addEventListener('click', function () {
  if (mode === 'fix') return;
  ledger.clicks++;
  saveLedger();
  showLedger();
});

showLedger();


// ---------- 4b. The chapters in the nav ----------
// The nav only shows the chapters you've reached. They're centred,
// so with 1, 2 or 3 icons nobody can tell how many are left.
// Each page says which chapter it is with <body data-chapter="…">.
const CHAPTERS = [
  { icon: '0-rabbit.png',   book: 'Before the Fall',           design: '',                  href: 'before-the-fall.html' },
  { icon: '1-jam.png',      book: 'Down the Rabbit-Hole',      design: 'Infinite scroll',   href: 'index.html' },
  { icon: '2-key.png',      book: 'The Hall of Doors',         design: 'Fake affordances',  href: 'hall-of-doors.html' },
  { icon: '3-mushroom.png', book: 'Advice from a Caterpillar', design: 'Data-hungry forms', href: 'caterpillar.html' },
  { icon: '4-grin.png',     book: 'The Cheshire Cat',          design: 'Lost navigation',   href: 'cheshire-cat.html' },
  { icon: '5-teacup.png',   book: 'A Mad Tea-Party',           design: 'Fake scarcity',     href: 'tea-party.html' },
  { icon: '6-crown.png',    book: 'The Trial',                 design: 'Rules that change', href: 'trial.html' }
];

const current = Number(document.body.dataset.chapter || 0);

// The furthest chapter reached so far, saved in the browser
const REACHED_KEY = 'wonderland-reached';
const reachedBefore = Number(localStorage.getItem(REACHED_KEY) || 0);
const reached = Math.max(reachedBefore, current);
localStorage.setItem(REACHED_KEY, reached);

function buildNav() {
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

// If the watch icon isn't in assets/icons yet, hide the broken image
watchIcon.addEventListener('error', function () { watchIcon.style.visibility = 'hidden'; });


// ---------- 5. Helpers ----------

// A "random" number between 0 and 1 that is always the same for the
// same inputs, so scrolling back up shows the same positions again
function randomFor(index, loop) {
  const x = Math.sin(index * 12.9898 + loop * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// How many pixels have we scrolled inside the fall section?
function scrolledInFall() {
  return Math.max(window.scrollY - fall.offsetTop, 0);
}

// Total distance fallen: the loops we've jumped back from, plus this loop
function distanceFallen() {
  return loops * LOOP * window.innerHeight + scrolledInFall();
}


// ---------- 6. Objects: depth, shadows, jiggle ----------
objects.forEach(function (obj) {
  obj.depth = Number(obj.dataset.depth);
  obj.spin = Number(obj.dataset.spin || 0);       // degrees per screen scrolled
  obj.wiggle = Number(obj.dataset.wiggle || WIGGLE);
  obj.jiggleStart = -9999;                        // when it was last clicked

  // Shadows: a bigger depth = closer to us, farther from the wall,
  // so the shadow lands farther below the object, blurrier and fainter
  obj.style.setProperty('--shadow-y', `${16 + obj.depth * 30}px`);
  obj.style.setProperty('--shadow-blur', `${4 + obj.depth * 14}px`);
  obj.style.setProperty('--shadow-alpha', 0.9 - obj.depth * 0.25);

  // Clicking an object makes it jiggle… and that's all it does
  if (obj !== jar) {
    obj.addEventListener('click', function () {
      obj.jiggleStart = clock;
    });
  }
});


// ---------- 7. Lanes: how objects avoid overlapping ----------
// Objects at different speeds would always end up crossing each other.
// So the screen is split into columns, and everything in one column
// moves at the SAME speed, one after the other, like a queue.
// Different columns move at different speeds: that's the parallax.
// Objects are sorted by depth and split into groups, one per column.
const sorted = objects.slice().sort(function (a, b) { return a.depth - b.depth; });
const perLane = Math.ceil(sorted.length / LANES);

// Which column each depth group goes in, from left to right (mixed up,
// so the slowest and fastest columns aren't simply in order)
const laneOrder = [1, 4, 0, 3, 2];

const lanes = [];
for (let i = 0; i < LANES; i++) {
  const members = sorted.slice(i * perLane, (i + 1) * perLane);
  if (members.length === 0) continue;
  const avgDepth = members.reduce(function (sum, o) { return sum + o.depth; }, 0) / members.length;

  // The jar goes first in its column's queue, so it always shows up early,
  // even in the short (10-screen) Fix
  const hasJar = members.includes(jar);
  if (hasJar) {
    members.splice(members.indexOf(jar), 1);
    members.unshift(jar);
  }

  lanes.push({
    column: laneOrder[i] !== undefined ? laneOrder[i] : i,
    speed: avgDepth * SPEED,
    // so the columns don't all start at the same moment (the jar's column starts soon)
    delay: hasJar ? 0.6 : randomFor(i, -2),
    members: members
  });
}

// The sizes are needed to line the objects up in their queue.
// Measure once the images have loaded, and again if the window is resized.
function measure() {
  const laneW = window.innerWidth / LANES;
  const screenH = window.innerHeight;

  lanes.forEach(function (lane, laneIndex) {
    let position = 0; // where each object sits in the queue, in pixels

    lane.members.forEach(function (obj, i) {
      // No object can be wider than its column, minus room to sway.
      // Spinning objects get extra room, because a turned object takes more space.
      const fit = obj.spin ? 0.7 : 0.85;
      obj.style.maxWidth = `${laneW * fit - SWAY * 2}px`;
      obj.w = obj.offsetWidth;
      obj.h = obj.offsetHeight;

      obj.queue = position;
      const gap = screenH * (GAP_MIN + randomFor(laneIndex * 50 + i, -3) * (GAP_MAX - GAP_MIN));
      position += obj.h + gap;
    });

    // The full length of the queue: after this, it starts again from the first object
    lane.length = Math.max(position, screenH * 2);
  });
}
window.addEventListener('load', measure);
window.addEventListener('resize', measure);
measure();

// Move every object to where it should be after falling `distance` pixels
function placeObjects(distance) {
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const laneW = screenW / LANES;

  lanes.forEach(function (lane) {
    // How far this whole column has moved. It waits a moment at the start,
    // so at the top of the page the hole is empty and objects rise in gradually.
    const travelled = distance * lane.speed - lane.delay * screenH;

    lane.members.forEach(function (obj) {
      const index = objects.indexOf(obj);
      const ahead = travelled - obj.queue; // distance from the bottom of the screen

      if (ahead < 0) {
        obj.style.transform = `translate(0px, ${screenH}px)`; // still waiting below
        obj.seen = 0;
        return;
      }

      // Which round of the queue is it on (0, 1, 2…), and where inside it?
      const loop = Math.floor(ahead / lane.length);
      const inLoop = ahead - loop * lane.length;
      obj.seen = loop + 1; // how many times this object has passed by (for the lens)

      // Vertical position: starts below the screen and rises
      const y = screenH - inLoop;

      // Horizontal position: somewhere inside its own column, new every round
      const room = Math.max(laneW - obj.w - SWAY * 2, 0);
      const x = lane.column * laneW + SWAY + randomFor(index, loop) * room;

      // Wiggle and sway: sin() goes smoothly back and forth between -1 and 1.
      // Each object has its own rhythm (index), so they don't move together.
      let wiggle = 0;
      let sway = 0;
      if (!reduceMotion) {
        wiggle = Math.sin(clock / 500 + index * 2) * obj.wiggle;
        sway = Math.sin(clock / 800 + index * 3) * SWAY;

        // A click makes it jiggle hard for 0.7 seconds, then calm down
        const sinceClick = clock - obj.jiggleStart;
        if (sinceClick < 700) {
          wiggle += Math.sin(sinceClick / 35) * 18 * (1 - sinceClick / 700);
        }
      }

      // Spin: turns as it falls (only if it has data-spin)
      const spin = (distance / screenH) * obj.spin;

      obj.style.transform = `translate(${x + sway}px, ${y}px) rotate(${spin + wiggle}deg)`;
    });
  });
}


// ---------- 8. The endless loop (Experience only) ----------
// When you reach the end of a loop, the page silently jumps back up by
// exactly one loop. The objects use the TOTAL distance fallen, so nothing
// on screen jumps: only the (fake) scrollbar does.
function checkLoop() {
  const loopPx = LOOP * window.innerHeight;
  const scrolled = scrolledInFall();

  // (one extra screen on each side, so a jump never lands right on the
  // other edge and triggers a jump straight back)
  if (scrolled >= loopPx + window.innerHeight) {
    loops++;
    window.scrollTo(0, window.scrollY - loopPx);
  } else if (scrolled < window.innerHeight * 0.5 && loops > 0) {
    // scrolling back up past the start of a loop: jump forward instead
    loops--;
    window.scrollTo(0, window.scrollY + loopPx);
  }
}


// ---------- 9. Dozing off (Experience only) ----------
// Any scroll, wheel, touch or key resets the timer: Alice wakes up
function wakeUp() {
  lastActivity = performance.now();
  if (dozeStage > 0) {
    dozeStage = 0;
    dozeBubble.classList.remove('is-visible');
    root.classList.remove('is-sleepy', 'is-dozing');
  }
}
['scroll', 'wheel', 'touchmove', 'keydown'].forEach(function (type) {
  window.addEventListener(type, wakeUp, { passive: true });
});

function checkDoze(now) {
  // Stopping only counts once you've actually fallen a bit
  if (distanceFallen() < MIN_FALL * window.innerHeight) return;

  const idle = (now - lastActivity) / 1000; // seconds without scrolling

  if (idle >= DOZE_THUMP) {
    thump();
    openReveal('stopped');
  } else if (idle >= DOZE_SLEEPY && dozeStage < 2) {
    dozeStage = 2;
    dozeBubble.textContent = 'Do bats eat cats?';   // the words swap: she's falling asleep
    root.classList.add('is-sleepy', 'is-dozing');
  } else if (idle >= DOZE_BUBBLE && dozeStage < 1) {
    dozeStage = 1;
    dozeBubble.textContent = 'Do cats eat bats?';
    dozeBubble.classList.add('is-visible');
  }
}

function thump() {
  stage.classList.remove('is-thumping');
  void stage.offsetWidth;                 // a trick to restart the animation
  stage.classList.add('is-thumping');
}


// ---------- 10. The clickbait jar ----------
jar.addEventListener('click', function () {
  // In the Fix the jar delivers what the label promised: a surprise
  if (mode === 'fix' && !jar.classList.contains('is-open')) {
    jar.classList.add('is-open');
    jarImg.src = 'assets/img/rabbit-hole/jam-caterpillar.png';
    jarImg.alt = 'A caterpillar inside the jar';
    jarLabel.textContent = 'There really was something inside!';
    return;
  }

  if (mode !== 'experience' || jar.classList.contains('is-open')) return;

  showJarEmpty();

  // A moment to see it's empty, then the Reveal
  setTimeout(function () {
    openReveal('jar');
  }, 1300);
});


function showJarEmpty() {
  jar.classList.add('is-open');
  jarImg.src = 'assets/img/rabbit-hole/jam-empty.png';
  jarImg.alt = 'An empty jar';
  jarLabel.textContent = '\u2026it was empty.';
}

// In the Reveal, hovering the jar shows what it promised: full.
// Moving away shows the truth again: empty.
function showJarPromise(full) {
  if (mode !== 'reveal') return;
  jarImg.src = `assets/img/rabbit-hole/${full ? 'jam-full' : 'jam-empty'}.png`;
  jarLabel.textContent = full ? 'You\u2019ll never guess what\u2019s inside!' : '\u2026it was empty.';
}
jar.addEventListener('mouseenter', function () { showJarPromise(true); });
jar.addEventListener('mouseleave', function () { showJarPromise(false); });
jar.addEventListener('focus', function () { showJarPromise(true); });
jar.addEventListener('blur', function () { showJarPromise(false); });


// ---------- 11. The Reveal ----------
const HOW = {
  stopped: 'You stopped. Most people don\u2019t.',
  jar: 'You clicked the jar. It was empty.',
  endurance: `${ENDURANCE} screens later, you were still falling.`
};

function openReveal(reason) {
  if (mode !== 'experience') return;
  mode = 'reveal';

  // Clear the dozing effects, freeze the page
  dozeBubble.classList.remove('is-visible');
  root.classList.remove('is-sleepy', 'is-dozing', 'lens-on');
  lensButton.setAttribute('aria-pressed', 'false');
  lensButton.classList.remove('is-pulsing');
  loadingMore.classList.remove('is-visible');
  root.classList.add('is-locked', 'is-revealed');

  panelHow.textContent = HOW[reason];
  showSpotted();
  placeTags();

  // Move keyboard focus to the panel, so screen readers read it
  setTimeout(function () { panel.focus(); }, 700);
}

// Put each tag next to the thing it explains, without any two overlapping
function placeTags() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const navBottom = 105;
  const panelLeft = W - 24 - panel.offsetWidth;

  // The jar: shown empty and explained as clickbait, even if it wasn't clicked.
  // It always comes to the same spot, left of Alice, so the layout is predictable.
  showJarEmpty();
  const jarW = jar.offsetWidth;
  const jarH = jar.offsetHeight;
  const jarX = Math.min(W * 0.2, panelLeft * 0.25) - jarW / 2 + 40;
  const jarY = H * 0.58 - jarH / 2;
  jar.style.transform = `translate(${jarX}px, ${jarY}px) rotate(-4deg)`;
  const jarRect = { left: jarX, top: jarY, right: jarX + jarW, bottom: jarY + jarH };

  const aliceBox = aliceImg.getBoundingClientRect();

  // Where each tag would like to be (its centre)
  const wanted = [
    { tag: tagJar,    x: jarX + jarW / 2,                         y: jarY - 50 },
    { tag: tagScroll, x: panelLeft - tagScroll.offsetWidth / 2 - 20, y: H * 0.3 },
    { tag: tagAlice,  x: aliceBox.left + aliceBox.width / 2,      y: aliceBox.bottom + 20 }
  ];

  // Only the middle of the tag box is banner (the rest of the image is empty),
  // so overlaps are checked on that visible part
  function visible(x, y, tag) {
    const w = tag.offsetWidth;
    const h = tag.offsetHeight * 0.62;
    return { left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2 };
  }
  function overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  const taken = [jarRect]; // nothing may cover the jar
  wanted.forEach(function (item) {
    const w = item.tag.offsetWidth;
    // keep it on screen, left of the panel, below the nav
    let x = Math.min(Math.max(item.x, w / 2 + 10), panelLeft - w / 2 - 10);
    let y = Math.min(Math.max(item.y, navBottom + 50), H - 60);

    // if it overlaps something already placed, slide it down (or up) until it doesn't
    let tries = 0;
    let box = visible(x, y, item.tag);
    while (taken.some(function (t) { return overlaps(box, t); }) && tries < 40) {
      y += (tries % 2 === 0 ? 1 : -1) * (tries + 1) * 18;   // 18px down, 36 up, 54 down…
      y = Math.min(Math.max(y, navBottom + 50), H - 60);
      box = visible(x, y, item.tag);
      tries++;
    }
    taken.push(box);

    item.tag.style.left = `${x - w / 2}px`;
    item.tag.style.top = `${y - item.tag.offsetHeight / 2}px`;
    item.tag.classList.add('is-placed');
  });
}


// The paper blurs only where it has slid up under the nav
panel.addEventListener('scroll', function () {
  // where the paper's top edge is now (it starts 105px down, below the nav)
  panel.style.setProperty('--paper-y', `${Math.max(105 - panel.scrollTop, 0)}px`);
});


// ---------- 12. The Fix ----------
function openFix() {
  mode = 'fix';
  loops = 0;
  root.dataset.mode = 'good';
  root.classList.remove('is-locked', 'is-revealed');
  [tagJar, tagScroll, tagAlice].forEach(function (tag) { tag.classList.remove('is-placed'); });

  // The honest jar: still playful, but the label tells the truth about what's inside
  jar.classList.remove('is-open');
  jarImg.src = 'assets/img/rabbit-hole/jam-full.png';
  jarImg.alt = 'A closed jar';
  jarLabel.textContent = 'Something\u2019s inside, and it\u2019s alive!';

  window.scrollTo(0, 0);
  measure();
}

// Back to the trick, from the start
function openExperience() {
  mode = 'experience';
  loops = 0;
  dozeStage = 0;
  root.dataset.mode = 'dark';
  landing.classList.remove('is-visible');
  aliceImg.src = 'assets/img/rabbit-hole/alice-falling.png';
  aliceImg.alt = 'Alice, falling';

  jar.classList.remove('is-open');
  jarImg.src = 'assets/img/rabbit-hole/jam-full.png';
  jarImg.alt = 'A jar of orange marmalade';
  jarLabel.textContent = 'You\u2019ll never guess what\u2019s inside!';

  window.scrollTo(0, 0);
  lastActivity = performance.now();
  chapterStart = performance.now();
  measure();
}

seeFixButton.addEventListener('click', openFix);
seeTrapButton.addEventListener('click', openExperience);


// ---------- 13. The looking-glass lens ----------
// The lens x-rays the page: under it you see the truth behind the trick.
//  - the jar is empty,
//  - every object says how many times it has already passed by,
//  - the scrollbar says where you really are,
//  - Alice hasn't moved at all.
// Holding the lens on a trick for a moment "spots" it. It never opens
// the Reveal by itself: it only rewards looking closely.
const xray = document.querySelector('.xray');
const xrayJar = document.querySelector('.xray-jar');
const xrayJarNote = document.querySelector('.xray-jar-note');
const xrayScrollNote = document.querySelector('.xray-scroll-note');
const xrayAliceNote = document.querySelector('.xray-alice-note');
const panelSpotted = document.querySelector('.panel-spotted');

const LENS_RADIUS = 117;   // the lens is 240px wide, minus its border
const SPOT_TIME = 700;     // milliseconds the lens has to stay on a trick to spot it

let lensX = -500;
let lensY = -500;
let lensTarget = null;     // which trick the lens is on right now
let lensTargetSince = 0;   // since when

// One "seen N times" note per object
objects.forEach(function (obj) {
  if (obj === jar) return;
  obj.note = document.createElement('p');
  obj.note.className = 'xray-note';
  xray.appendChild(obj.note);
});

// The tricks spotted in this chapter, saved like the watch
const SPOTTED_KEY = 'wonderland-spotted';
let spottedAll = JSON.parse(localStorage.getItem(SPOTTED_KEY)) || {};
if (navigation && navigation.type === 'reload') spottedAll = {};
const spotted = new Set(spottedAll[current] || []);

const TRICK_NAMES = {
  infinite: 'it never ends',
  clickbait: 'the label lies',
  scrollbar: 'the scrollbar lies'
};

function spot(trick) {
  if (spotted.has(trick)) return;
  spotted.add(trick);
  spottedAll[current] = Array.from(spotted);
  localStorage.setItem(SPOTTED_KEY, JSON.stringify(spottedAll));

  // feedback: the ring flashes and the hint says what you found
  lens.classList.remove('is-spotting');
  void lens.offsetWidth;
  lens.classList.add('is-spotting');
  lensHint.textContent = `Spotted: ${TRICK_NAMES[trick]}`;
  setTimeout(function () { lensHint.textContent = 'Look closer\u2026'; }, 2000);
}

// In the Reveal panel: tick the tricks you found, and say how many
function showSpotted() {
  document.querySelectorAll('.panel-list li').forEach(function (li) {
    const found = spotted.has(li.dataset.trick);
    li.classList.toggle('is-spotted', found);
    li.classList.toggle('is-missed', !found);
  });
  const n = spotted.size;
  panelSpotted.textContent = n === 0
    ? 'You spotted none of them. The looking-glass could have shown you all three.'
    : n === 3
      ? 'You spotted all 3 with the looking-glass!'
      : `You spotted ${n} of 3 with the looking-glass.`;
}

lensButton.addEventListener('click', function () {
  const on = !root.classList.contains('lens-on');
  root.classList.toggle('lens-on', on);
  lensButton.setAttribute('aria-pressed', String(on));
  lensButton.classList.remove('is-pulsing');
  lensHint.textContent = mode === 'fix' ? 'Nothing hidden here.' : 'Look closer\u2026';
});

window.addEventListener('pointermove', function (event) {
  lensX = event.clientX;
  lensY = event.clientY;
  if (!root.classList.contains('lens-on')) return;

  // Looking around with the lens counts as being awake: it pauses the dozing
  wakeUp();

  // The lens follows the cursor (240px wide, so move it by half to centre it)
  lens.style.transform = `translate(${lensX - 120}px, ${lensY - 120}px)`;
  xray.style.setProperty('--lx', `${lensX}px`);
  xray.style.setProperty('--ly', `${lensY}px`);
});

// Is the lens centre over this box (with a little margin)?
function lensOver(box, margin) {
  return lensX > box.left - margin && lensX < box.right + margin &&
         lensY > box.top - margin && lensY < box.bottom + margin;
}

// Runs every frame while the lens is on: moves the x-ray notes onto the
// things they describe, and checks what the lens is looking at
function updateXray(now) {
  if (!root.classList.contains('lens-on') || mode !== 'experience') {
    jarImg.style.maskImage = 'none';
    jarImg.style.webkitMaskImage = 'none';
    return;
  }

  // The jar: an empty jar is drawn on top of it, inside the lens only…
  const jarBox = jarImg.getBoundingClientRect();
  xrayJar.style.width = `${jarImg.offsetWidth}px`;
  xrayJar.style.transform = `translate(${jarBox.left + jarBox.width / 2 - jarImg.offsetWidth / 2}px, ${jarBox.top + jarBox.height / 2 - jarImg.offsetHeight / 2}px)`;
  xrayJarNote.style.left = `${jarBox.left + jarBox.width / 2}px`;
  xrayJarNote.style.top = `${jarBox.top + jarBox.height / 2}px`;
  // …and the full jar underneath is cut out where the lens is, so it doesn't show through
  const hole = `radial-gradient(circle ${LENS_RADIUS}px at ${lensX - jarBox.left}px ${lensY - jarBox.top}px, transparent 99%, black 100%)`;
  jarImg.style.maskImage = hole;
  jarImg.style.webkitMaskImage = hole;

  // Every object: how many times it has passed by
  const H = window.innerHeight;
  let overRepeat = false;
  objects.forEach(function (obj) {
    if (!obj.note) return;
    const box = obj.getBoundingClientRect();
    const onScreen = obj.seen > 0 && box.bottom > 0 && box.top < H;
    obj.note.style.display = onScreen ? 'block' : 'none';
    if (!onScreen) return;
    obj.note.style.left = `${box.left + box.width / 2}px`;
    obj.note.style.top = `${box.top + box.height / 2}px`;
    obj.note.textContent = obj.seen === 1 ? 'seen once' : `seen ${obj.seen} times`;
    if (obj.seen > 1 && lensOver(box, 0)) overRepeat = true;
  });

  // The scrollbar: where you really are
  const barBox = fakeScrollbar.getBoundingClientRect();
  const thumbBox = fakeThumb.getBoundingClientRect();
  // The bar says you're nearly at the end; the truth is you're on another lap
  // of the same loop, and the end never comes
  const lapPercent = Math.round(scrolledInFall() / (LOOP * window.innerHeight) * 100);
  xrayScrollNote.innerHTML = `This bar lies.<br>Real position: lap ${loops + 1}, ${Math.min(lapPercent, 100)}% of it.<br>The end: never.`;
  xrayScrollNote.style.left = `${barBox.left - xrayScrollNote.offsetWidth / 2 - 14}px`;
  // the note follows the lens up and down the bar, so it's always inside the circle
  const noteY = lensOver(barBox, 140) ? lensY : thumbBox.top + thumbBox.height / 2;
  xrayScrollNote.style.top = `${Math.min(Math.max(noteY, barBox.top + 40), barBox.bottom - 40)}px`;

  // Alice: she hasn't moved
  const aliceBox = aliceImg.getBoundingClientRect();
  xrayAliceNote.style.left = `${aliceBox.left + aliceBox.width / 2}px`;
  xrayAliceNote.style.top = `${aliceBox.top + aliceBox.height / 2}px`;

  // What is the lens looking at? Holding it there for a moment spots the trick.
  let target = null;
  if (lensOver(jarBox, 20)) target = 'clickbait';
  else if (lensOver(barBox, 60)) target = 'scrollbar';
  else if (overRepeat || lensOver(aliceBox, 0)) target = 'infinite';

  if (target !== lensTarget) {
    lensTarget = target;
    lensTargetSince = now;
  } else if (target && now - lensTargetSince > SPOT_TIME) {
    spot(target);
  }
}


// ---------- 14. Every frame (about 60 times a second) ----------
function update(now) {
  const dt = now - lastTime;
  lastTime = now;
  const screenH = window.innerHeight;

  // Our own clock for the wiggle: it slows down when Alice gets sleepy
  const targetSpeed = root.classList.contains('is-dozing') ? 0.25 : 1;
  wiggleSpeed += (targetSpeed - wiggleSpeed) * 0.03;
  clock += dt * wiggleSpeed;

  if (mode === 'experience') {
    checkLoop();

    const distance = distanceFallen();
    const progress = Math.min(distance / (ENDURANCE * screenH), 1); // 0 → 1 over the whole fall
    placeObjects(distance);
    setAtmosphere(progress);
    sizeAlice(progress);

    // z z z by Alice's head
    const head = aliceImg.getBoundingClientRect();
    zzz.style.transform = `translate(${head.right - head.width * 0.25}px, ${head.top + head.height * 0.1}px)`;

    // The fake scrollbar: races towards the end, then jumps back at every loop
    const loopProgress = scrolledInFall() / (LOOP * screenH);
    const eased = 1 - Math.pow(1 - Math.min(loopProgress, 1), 3);
    const track = fakeScrollbar.clientHeight - fakeThumb.clientHeight;
    fakeThumb.style.transform = `translateY(${eased * track}px)`;

    // "Loading more…" just before the jump back
    loadingMore.classList.toggle('is-visible', loopProgress > 0.88);

    // The three ways out
    checkDoze(now);
    if (distance >= ENDURANCE * screenH) openReveal('endurance');

    // After a minute, the lens pulses
    if ((now - chapterStart) / 1000 > LENS_PULSE && !root.classList.contains('lens-on')) {
      lensButton.classList.add('is-pulsing');
    }
  }

  if (mode === 'fix') {
    const fallLength = fall.offsetHeight - screenH;
    const progress = Math.min(scrolledInFall() / fallLength, 1);
    placeObjects(scrolledInFall());
    setAtmosphere(progress * 0.75); // not as dark: the landing has to be readable

    // The honest depth meter: how far you've fallen, and how far is left
    depthFill.style.height = `${progress * 100}%`;
    const miles = Math.round(progress * MILES);
    depthLabel.textContent = `${miles.toLocaleString('en')} of ${MILES.toLocaleString('en')} miles`;
    depthLabel.style.top = `${progress * 100}%`; // the label travels with the fill

    // The real bottom
    const landed = progress > 0.97;
    landing.classList.toggle('is-visible', landed);
    sizeAlice(progress);
    if (landed) aliceSize.style.transform = `scale(${ALICE_LANDED})`; // a bit bigger once she's down
    const aliceSrc = landed ? 'alice-floor.png' : 'alice-falling.png';
    if (!aliceImg.src.endsWith(aliceSrc)) {
      aliceImg.src = `assets/img/rabbit-hole/${aliceSrc}`;
      aliceImg.alt = landed ? 'Alice, sitting on the floor after landing' : 'Alice, falling';
    }
  }

  // The looking-glass x-ray
  updateXray(now);

  // In the Reveal nothing moves: we simply don't update the positions

  requestAnimationFrame(update);
}

// Alice gets smaller as she falls deeper, as if she were moving away from us
function sizeAlice(progress) {
  const scale = ALICE_START + (ALICE_END - ALICE_START) * progress;
  aliceSize.style.transform = `scale(${scale})`;
}

// Background zoom, fading daylight, closing vignette, darkness
function setAtmosphere(progress) {
  bg.style.transform = `scale(${1 + progress * (ZOOM - 1)})`;
  light.style.opacity = 1 - progress;
  stage.style.setProperty('--vig', `${55 - progress * 50}%`);
  darkness.style.opacity = progress * progress * 0.8;
}


// ---------- 15. Start ----------
// Start in the dark version, and unfrozen, whatever the HTML says
root.dataset.mode = 'dark';
root.classList.remove('is-locked', 'is-revealed');

// Always start at the top of the hole, even after a reload
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
requestAnimationFrame(update);