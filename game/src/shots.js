// Screenshot staging: each ?shot= scene is the real game stepped forward
// from a fixed seed — the same update code the live game runs, frozen on the
// frame where the scene reads best. No scene is drawn by hand.
import { kickoff, updateGame } from './match.js';

const DT = 1 / 60;

function emptyActs() {
  return {
    move: null, aimAngle: 0, sprint: false, pass: false,
    shootHeld: false, start: false, restart: false, switchPlayer: false,
  };
}

function step(game, seconds) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) updateGame(game, DT, emptyActs());
}

function findPlayer(game, teamKey, role) {
  return game.teams[teamKey].players.find((p) => p.role === role);
}

function place(game, teamKey, role, x, y) {
  const p = findPlayer(game, teamKey, role);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  return p;
}

// A loose ball already travelling, so the frame catches a pass in flight.
function flyingBall(game, x, y, vx, vy, passTo) {
  const { ball } = game;
  ball.owner = null;
  ball.passTo = passTo || null;
  ball.x = x; ball.y = y; ball.z = 0;
  ball.vx = vx; ball.vy = vy; ball.vz = 0;
  ball.trail = [];
}

// Cover: a full-pitch view of an attack developing — both goals, both teams,
// the ball travelling to the striker, scoreboard and clock legible.
function stageCover(game) {
  kickoff(game, 'home');
  game.match.score = { home: 2, away: 1 };
  game.match.clock = (67 * 60 + 32) / 45;
  place(game, 'home', 'GK', 128, 410);
  place(game, 'home', 'DF', 700, 280);
  place(game, 'home', 'DF', 700, 540);
  const passer = place(game, 'home', 'MF', 860, 432);
  passer.face = 0;
  const striker = place(game, 'home', 'FW', 1010, 382);
  game.controlled = striker;
  place(game, 'away', 'GK', 1158, 402);
  place(game, 'away', 'DF', 1020, 300);
  place(game, 'away', 'DF', 1020, 502);
  place(game, 'away', 'MF', 905, 352);
  place(game, 'away', 'FW', 760, 472);
  flyingBall(game, 942, 408, 390, -58, striker);
  game.ball.lastTouch = passer;
  step(game, 0.08);
}

// A rising shot: the ball high with a trail, the keeper tracking it.
function stagePlay(game) {
  kickoff(game, 'home');
  game.match.score = { home: 1, away: 1 };
  game.match.clock = (34 * 60 + 10) / 45;
  const striker = place(game, 'home', 'FW', 978, 402);
  striker.face = 0;
  game.controlled = striker;
  place(game, 'home', 'MF', 872, 452);
  place(game, 'home', 'DF', 700, 300);
  place(game, 'home', 'DF', 700, 520);
  place(game, 'home', 'GK', 128, 410);
  place(game, 'away', 'GK', 1158, 408);
  place(game, 'away', 'DF', 1082, 332);
  place(game, 'away', 'DF', 1062, 500);
  place(game, 'away', 'MF', 900, 360);
  place(game, 'away', 'FW', 740, 460);
  const { ball } = game;
  ball.owner = null;
  ball.passTo = null;
  ball.x = 1000; ball.y = 388; ball.z = 34;
  ball.vx = 740; ball.vy = -50; ball.vz = 260;
  ball.lastTouch = striker;
  ball.trail = [];
  step(game, 0.22);
}

// The goal: step the real rules until the ball crosses the line, then hold
// the celebration mid-burst — banner, confetti, crowd on its feet.
function stageGoal(game) {
  kickoff(game, 'home');
  game.match.score = { home: 1, away: 1 };
  game.match.clock = (71 * 60 + 5) / 45;
  const striker = place(game, 'home', 'FW', 1090, 400);
  striker.face = 0;
  game.controlled = striker;
  place(game, 'home', 'MF', 880, 450);
  place(game, 'home', 'DF', 700, 300);
  place(game, 'home', 'DF', 700, 520);
  place(game, 'home', 'GK', 128, 410);
  place(game, 'away', 'GK', 1158, 404);
  place(game, 'away', 'DF', 1060, 320);
  place(game, 'away', 'DF', 1060, 500);
  place(game, 'away', 'MF', 900, 360);
  place(game, 'away', 'FW', 740, 460);
  const { ball } = game;
  ball.owner = null;
  ball.passTo = null;
  // High and wide of the keeper, so the ball beats him into the net instead
  // of into his gloves: the goal must actually happen for this scene.
  ball.x = 1140; ball.y = 350; ball.z = 0;
  ball.vx = 700; ball.vy = -30; ball.vz = 0;
  ball.lastTouch = striker;
  ball.trail = [];
  step(game, 0.5);
}

// Full time: run the clock out with the score set, so the overlay is real.
function stageEnd(game) {
  kickoff(game, 'home');
  game.match.score = { home: 3, away: 2 };
  game.match.clock = 119.4;
  place(game, 'home', 'FW', 900, 380);
  place(game, 'away', 'FW', 780, 440);
  step(game, 1.2);
}

const SCENES = { cover: stageCover, play: stagePlay, goal: stageGoal, end: stageEnd };

// Stage a scene and freeze the game on its frame. Returns false for an
// unknown scene name.
export function stageShot(game, name) {
  const stage = SCENES[name];
  if (!stage) return false;
  stage(game);
  game.frozen = true;
  return true;
}
