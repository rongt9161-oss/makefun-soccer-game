// Boot and the frame loop: fixed-step simulation, input turned into actions,
// sound on phase changes, and the ?shot= path that renders one staged frame.
import { createGame, matchClockText, updateGame } from './match.js';
import { createInput, consumePresses, moveVector } from './input.js';
import { drawGame, makeCrowd } from './render.js';
import { stageShot } from './shots.js';
import { playCheer, playKick, playWhistle, setMuted, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const game = createGame(seed);
const crowd = makeCrowd(seed);
const input = createInput(canvas);
game.paused = false;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastPhase = game.match.phase;
let lastOwner = game.ball.owner;
let lastBallSpeed = 0;

function buildActs(pressed, clicked) {
  const c = game.controlled;
  const aimAngle = Math.atan2(input.mouseY - c.y, input.mouseX - c.x);
  return {
    move: moveVector(input),
    aimAngle,
    sprint: input.keys.has('Shift'),
    pass: clicked || pressed.has('x'),
    shootHeld: input.keys.has(' '),
    start: pressed.has('Enter') || clicked,
    restart: pressed.has('r'),
    switchPlayer: pressed.has('q'),
  };
}

function handleMetaKeys(pressed) {
  if (pressed.has('p') && game.match.phase === 'play') game.paused = !game.paused;
  if (pressed.has('m')) {
    game.muted = !game.muted;
    setMuted(game.muted);
  }
}

function playPhaseSounds() {
  const phase = game.match.phase;
  if (phase !== lastPhase) {
    if (phase === 'goal') playCheer();
    if (phase === 'fulltime') playWhistle('fulltime');
    if (phase === 'play' && lastPhase === 'title') playWhistle('kickoff');
    lastPhase = phase;
  }
  // A kick or a shot: the ball just left a foot at pace.
  const speed = Math.hypot(game.ball.vx, game.ball.vy);
  if (lastOwner && !game.ball.owner && speed > 300 && speed > lastBallSpeed + 100) {
    playKick(Math.min(1, speed / 900));
  }
  lastOwner = game.ball.owner;
  lastBallSpeed = speed;
}

function announce() {
  if (!statusEl) return;
  const m = game.match;
  const text = `Harbor Lights ${m.score.home}, Dockside Rovers ${m.score.away}, ${matchClockText(m)}, ${m.phase}`;
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

if (shot) {
  if (stageShot(game, shot)) {
    drawGame(ctx, game, crowd);
    announce();
  } else {
    document.title = `Unknown shot: ${shot}`;
    drawGame(ctx, game, crowd);
  }
} else {
  const DT = 1 / 60;
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const { pressed, clicked } = consumePresses(input);
    if (pressed.size > 0 || clicked) unlockAudio();
    handleMetaKeys(pressed);
    const acts = buildActs(pressed, clicked);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!game.paused) {
      acc += elapsed;
      let steps = 0;
      while (acc >= DT && steps < 5) {
        updateGame(game, DT, acts);
        acc -= DT;
        steps++;
      }
      if (steps === 5) acc = 0;
    }
    playPhaseSounds();
    drawGame(ctx, game, crowd);
    announce();
  }
  requestAnimationFrame(frame);
}
