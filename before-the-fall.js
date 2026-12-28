// ============================================================
// Nothing but a Pack of Cards — before-the-fall.js
// The intro (index.html). Loaded after site.js.
//
// Alice dozes against the willow. The White Rabbit runs across the
// garden now and then. Click him and he runs to his hole and jumps in;
// Alice wakes up, runs after him and jumps in too. Both get sucked into
// the hole (they shrink and spin), and the Rabbit Hole chapter begins.
// After he has passed twice, a "Follow the White Rabbit" button
// appears too, for anyone who didn't notice him (or uses a keyboard).
// ============================================================


// ---------- 1. Elements ----------
const rabbit = document.querySelector('.rabbit');
const rabbitImg = document.querySelector('.rabbit-img');
const alice = document.querySelector('.alice-girl');
const aliceImg = document.querySelector('.alice-girl-img');
const followButton = document.querySelector('.follow');
const rabbitBubble = document.querySelector('.rabbit-bubble');


// ---------- 2. Settings to play with ----------
const RUN_TIME = 4300;      // ms for the rabbit to cross the screen
const REST_TIME = 4000;     // ms between two runs
const FIRST_RUN = 1500;     // ms before his first run
const PASSES_FOR_BUTTON = 0; // runs before the button appears (0 = there from the start)
const HOPS = 9;             // hops per crossing
const HOP_HEIGHT = 34;      // px

// Where things are in the garden picture (before-the-fall.webp, 1536 × 864 px)
const IMAGE_W = 1536;
const IMAGE_H = 864;
const HOLE = { x: 1418, y: 752 };   // the dark centre of the rabbit hole
const GROUND_Y = 800;               // the lawn the rabbit runs on (in front of the roots)
const ALICE_SPOT = { x: 520, y: 700 };  // where Alice sits, leaning on the trunk (her feet)

const NEXT_PAGE = 'rabbit-hole.html';

// What the rabbit says when you follow him: his line from the book, Chapter I
const RABBIT_LINE = 'Oh dear! Oh dear! I shall be late!';
const RABBIT_TALK_TIME = 2600;   // ms he stays still, talking, before dashing off

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// ---------- 3. The journey starts here: the watch starts from zero ----------
// It runs on this page (so you can see it at work), and goes back to zero
// when Alice jumps into the hole: the real count starts with the fall.
ledger = { seconds: 0, clicks: 0 };
saveLedger();
showLedger();
spottedAll = {};
localStorage.setItem(SPOTTED_KEY, JSON.stringify(spottedAll));

// The pictures of the two characters
const IMG = 'assets/img/before-the-fall/';
const ALICE_SLEEPING = IMG + 'alice-sleeping.png';  // leaning on the tree
const ALICE_MOVING = IMG + 'alice-moving.png';      // running after the rabbit
const ALICE_DOWN = IMG + 'alice-down.png';          // jumping into the hole

// Load them now, so they don't blink in when they're needed
[ALICE_MOVING, ALICE_DOWN].forEach(function (src) { new Image().src = src; });


// ---------- 4. From picture to screen ----------
// The garden fills the screen with background-size: cover, so the picture
// is scaled and cropped differently on every screen. This turns a point
// in the picture into a point on the screen.
function toScreen(x, y) {
  const scale = Math.max(window.innerWidth / IMAGE_W, window.innerHeight / IMAGE_H);
  const offsetX = (window.innerWidth - IMAGE_W * scale) / 2;
  const offsetY = (window.innerHeight - IMAGE_H * scale) / 2;
  return { x: offsetX + x * scale, y: offsetY + y * scale };
}




// ---------- 5. Moving the characters ----------
// Each character is an "actor": an element with its own position.
// The JS moves them with transform: translate (where), scale (size),
// rotate (spin) and opacity.
const rabbitActor = { el: rabbit, x: -300, y: 0 };
const aliceActor = { el: alice, x: 0, y: 0 };

function place(actor, x, y, scale, rotate, opacity) {
  actor.x = x;
  actor.y = y;
  actor.el.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`;
  actor.el.style.opacity = opacity;
}

// The top-left corner that puts an actor's feet at screen point (x, groundY),
// centred horizontally on x
function feetAt(actor, x, groundY) {
  return { x: x - actor.el.offsetWidth / 2, y: groundY - actor.el.offsetHeight };
}

function groundY() {
  return toScreen(0, GROUND_Y).y;
}

let rabbitRun = null;   // the rabbit's animation going on right now, if any
let passes = 0;
let following = false;  // true once you've clicked: no more normal runs

// Move an actor from one point to another, hopping. Calls done() at the end.
// ease (optional) changes the speed along the way: 'out' = slows down at the end
function hopTo(actor, from, to, duration, hops, height, done, ease) {
  const start = performance.now();
  function frame(now) {
    const linear = Math.min((now - start) / duration, 1);
    const t = ease === 'out' ? 1 - Math.pow(1 - linear, 2) : linear;
    const hop = reduceMotion ? 0 : Math.abs(Math.sin(t * Math.PI * hops)) * height;
    place(actor, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - hop, 1, 0, 1);
    if (linear < 1) {
      const id = requestAnimationFrame(frame);
      if (actor === rabbitActor) rabbitRun = id;
    } else {
      if (actor === rabbitActor) rabbitRun = null;
      done();
    }
  }
  const id = requestAnimationFrame(frame);
  if (actor === rabbitActor) rabbitRun = id;
}

// Sucked into the hole: the actor shrinks, spins and slides into the dark
// centre of the hole, with a little hop up first. Calls done() at the end.
function suckIn(actor, done) {
  const hole = toScreen(HOLE.x, HOLE.y);
  const from = { x: actor.x, y: actor.y };
  const to = { x: hole.x - actor.el.offsetWidth / 2, y: hole.y - actor.el.offsetHeight / 2 };
  const start = performance.now();
  const duration = reduceMotion ? 200 : 650;

  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const pull = t * t;                                  // slow at first, then faster: sucked in
    const arc = Math.sin(t * Math.PI) * 50 * (1 - t);    // a small hop up at the start
    place(
      actor,
      from.x + (to.x - from.x) * pull,
      from.y + (to.y - from.y) * pull - arc,
      1 - 0.97 * pull,                                   // shrinks almost to nothing
      reduceMotion ? 0 : -200 * pull,                    // and spins as it goes
      t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15
    );
    if (t < 1) requestAnimationFrame(frame);
    else done();
  }
  requestAnimationFrame(frame);
}


// ---------- 6. Alice, dozing against the willow ----------
function seatAlice() {
  if (following) return;
  const spot = toScreen(ALICE_SPOT.x, ALICE_SPOT.y);
  const p = feetAt(aliceActor, spot.x, spot.y);
  place(aliceActor, p.x, p.y, 1, 0, 1);
}
// Seat her as soon as her picture has a size (it may already be loaded,
// or still loading), and again whenever the window changes
if (aliceImg.complete) seatAlice();
aliceImg.addEventListener('load', seatAlice);
window.addEventListener('load', seatAlice);
window.addEventListener('resize', seatAlice);
requestAnimationFrame(seatAlice);


// ---------- 7. The rabbit's normal runs, left to right ----------
function runAcross() {
  if (following) return;
  const from = feetAt(rabbitActor, -rabbit.offsetWidth, groundY());
  const to = feetAt(rabbitActor, window.innerWidth + rabbit.offsetWidth, groundY());
  hopTo(rabbitActor, from, to, RUN_TIME, HOPS, HOP_HEIGHT, function () {
    passes++;
    if (passes >= PASSES_FOR_BUTTON) followButton.classList.add('is-visible');
    setTimeout(runAcross, REST_TIME);
  });
}
setTimeout(runAcross, FIRST_RUN);


// ---------- 8. Following him ----------
// The rabbit slows down and stops, says his line (on a paper scroll, like
// Alice's "Do cats eat bats?"), then dashes into the hole and gets sucked
// in. Only after he has spoken does Alice wake up and run after him.
function follow() {
  if (following) return;
  following = true;
  if (rabbitRun) cancelAnimationFrame(rabbitRun);
  followButton.disabled = true;

  const hole = toScreen(HOLE.x, HOLE.y);
  const ground = groundY();

  // The rabbit: if he's off screen, he comes in from the left
  const onScreen = rabbitActor.x > -rabbit.offsetWidth && rabbitActor.x < window.innerWidth;
  const rabbitFrom = onScreen ? { x: rabbitActor.x, y: rabbitActor.y } : feetAt(rabbitActor, -rabbit.offsetWidth, ground);
  const rabbitEdge = feetAt(rabbitActor, hole.x - rabbit.offsetWidth * 0.6, ground);

  // Where he stops to talk: partway to the hole (but never behind where he already is)
  const stopX = Math.max(rabbitFrom.x + 60, rabbitFrom.x + (rabbitEdge.x - rabbitFrom.x) * 0.45);
  const rabbitStop = { x: Math.min(stopX, rabbitEdge.x), y: rabbitEdge.y };

  // 1. he runs on, slowing down…
  hopTo(rabbitActor, rabbitFrom, rabbitStop, reduceMotion ? 300 : 1400, 4, HOP_HEIGHT, function () {
    // 2. …stops, and talks
    say(RABBIT_LINE);
    setTimeout(function () {
      hideBubble();

      // 3. he dashes into the hole…
      hopTo(rabbitActor, rabbitStop, rabbitEdge, reduceMotion ? 200 : 700, 4, HOP_HEIGHT, function () {
        suckIn(rabbitActor, function () {});
      });

      // 4. …and only now Alice wakes up and follows him
      aliceFollows(hole, ground);
    }, reduceMotion ? 1500 : RABBIT_TALK_TIME);
  }, 'out');
}

// The paper scroll above the rabbit's head
function say(text) {
  rabbitBubble.textContent = text;
  const x = rabbitActor.x + rabbit.offsetWidth / 2;
  const y = rabbitActor.y;
  // centred over his head, kept on screen
  const w = rabbitBubble.offsetWidth;
  const left = Math.min(Math.max(x - w / 2, 10), window.innerWidth - w - 10);
  rabbitBubble.style.transform = `translate(${left}px, ${y - rabbitBubble.offsetHeight - 6}px)`;
  rabbitBubble.classList.add('is-visible');
}
function hideBubble() {
  rabbitBubble.classList.remove('is-visible');
}

function aliceFollows(hole, ground) {
  aliceImg.src = ALICE_MOVING;
  aliceImg.alt = 'Alice, running after the White Rabbit';

  setTimeout(function () {
    const aliceFrom = { x: aliceActor.x, y: aliceActor.y };
    const aliceEdge = feetAt(aliceActor, hole.x - alice.offsetWidth * 0.55, ground);
    hopTo(aliceActor, aliceFrom, aliceEdge, reduceMotion ? 300 : 1800, 5, 12, function () {
      // at the hole: she jumps in after him
      aliceImg.src = ALICE_DOWN;
      aliceImg.alt = 'Alice, jumping down the rabbit hole';
      suckIn(aliceActor, function () {
        // Alice is in: the watch goes back to zero, and straight on to the fall
        ledger = { seconds: 0, clicks: 0 };
        saveLedger();
        window.location.href = NEXT_PAGE;
      });
    });
  }, reduceMotion ? 0 : 300);
}

rabbit.addEventListener('click', follow);
followButton.addEventListener('click', follow);