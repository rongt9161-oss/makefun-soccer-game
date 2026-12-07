// The match: its phases (title, play, goal, full time), the clock, the
// score, stamina, control switching, tackles and goalkeeper saves. One
// fixed-step update drives the whole game, so the ?shot= scenes can stage a
// frame by stepping the same code the live game runs.
import {
  AI_SPEED, BALL_R, GOAL_CELEBRATION, MATCH_MINUTES, MATCH_SECONDS,
  PLAYER_R, PLAYER_SPEED, PLAYER_SPRINT, DRIBBLE_FACTOR,
  STAMINA_DRAIN, STAMINA_LOW, STAMINA_MAX, STAMINA_REGEN,
  TACKLE_IMMUNITY, TACKLE_SECONDS,
} from './config.js';
import { attachBall, makeBall, passBall, shootBall, updateBall } from './ball.js';
import { choosePassTarget, decidePlayer } from './ai.js';
import { attackGoalX, inGoalMouth, pitchCY, pitchLeft, pitchRight } from './pitch.js';
import { dist, mulberry32 } from './random.js';
import { canPickUp, separatePlayers, steerPlayer } from './physics.js';
import { allPlayers, makeTeams, nearestPlayer, resetPositions } from './teams.js';

export function createGame(seed) {
  const rng = mulberry32(seed);
  const teams = makeTeams();
  const ball = makeBall();
  const match = {
    phase: 'title', clock: 0, score: { home: 0, away: 0 },
    goalTimer: 0, scorer: null, confetti: [], excitement: 0,
    crowdSeed: seed,
  };
  resetPositions(teams, 'home');
  const game = {
    seed, rng, teams, ball, match, time: 0,
    controlled: teams.home.players[4],
    charge: 0, charging: false, aimTarget: null,
    muted: false, frozen: false,
  };
  attachBall(ball, teams.home.players[4]);
  return game;
}

export function matchClockText(match) {
  const total = Math.floor((match.clock / MATCH_SECONDS) * MATCH_MINUTES * 60);
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function kickoff(game, attackingKey) {
  const { teams, ball, match } = game;
  resetPositions(teams, attackingKey);
  ball.x = 640; ball.y = 410; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.trail = [];
  const kicker = teams[attackingKey].players.find((p) => p.role === 'FW');
  attachBall(ball, kicker);
  game.controlled = attackingKey === 'home' ? kicker : nearestPlayer(teams.home.players, ball.x, ball.y).player;
  match.phase = 'play';
  match.goalTimer = 0;
  match.scorer = null;
  game.charge = 0;
  game.charging = false;
}

export function resetMatch(game) {
  game.match.score = { home: 0, away: 0 };
  game.match.clock = 0;
  game.match.confetti = [];
  game.match.excitement = 0;
  kickoff(game, 'home');
}

function spawnConfetti(game, x, y) {
  const colors = ['#f2a81d', '#17a398', '#ffffff', '#ff5a5a', '#7ec8ff'];
  for (let i = 0; i < 130; i++) {
    game.match.confetti.push({
      x, y,
      vx: (game.rng() - 0.5) * 420,
      vy: -game.rng() * 380 - 40,
      color: colors[i % colors.length],
      rot: game.rng() * Math.PI * 2,
      vr: (game.rng() - 0.5) * 12,
      life: 1.6 + game.rng() * 0.8,
    });
  }
}

function onGoal(game, side) {
  const { ball, match } = game;
  const scoringKey = side === 'goal-home' ? 'home' : 'away';
  match.score[scoringKey] += 1;
  match.phase = 'goal';
  match.goalTimer = GOAL_CELEBRATION;
  match.scorer = ball.lastTouch;
  match.excitement = 1;
  spawnConfetti(game, ball.x, ball.y);
  game.charge = 0;
  game.charging = false;
}

function switchControlTo(game, player) {
  if (player && player.team.key === 'home') game.controlled = player;
}

// Steer one player toward a target point, easing off as it arrives.
function moveToward(p, target, speed, dt) {
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) {
    steerPlayer(p, null, speed, dt);
    return;
  }
  const slow = d < 60 ? 0.45 + (0.55 * d) / 60 : 1;
  steerPlayer(p, { x: dx / d, y: dy / d }, speed * slow, dt);
}

export function updateGame(game, dt, acts) {
  const { ball, match, teams } = game;
  game.time += dt;
  // Confetti and crowd excitement always decay, in every phase.
  for (const c of match.confetti) {
    c.vy += 520 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0 && c.y < 820);
  match.excitement = Math.max(0, match.excitement - dt * 0.45);

  if (match.phase === 'title') {
    if (acts.start) kickoff(game, 'home');
    return;
  }
  if (match.phase === 'fulltime') {
    if (acts.restart) resetMatch(game);
    return;
  }
  if (match.phase === 'goal') {
    match.goalTimer -= dt;
    if (match.goalTimer <= 0) {
      // The team that conceded kicks off.
      kickoff(game, match.scorer && match.scorer.team.key === 'home' ? 'away' : 'home');
    }
    return;
  }

  // --- play ---
  match.clock += dt;
  if (match.clock >= MATCH_SECONDS) {
    match.phase = 'fulltime';
    match.clock = MATCH_SECONDS;
    return;
  }
  if (acts.restart) {
    resetMatch(game);
    return;
  }

  const players = allPlayers(teams);
  const controlled = game.controlled;
  const hasBall = ball.owner === controlled;

  // Human input: move, sprint, pass, charged shot, switch player.
  if (acts.switchPlayer) {
    const mates = teams.home.players.filter((p) => p !== controlled);
    const next = nearestPlayer(mates, ball.x, ball.y).player;
    if (next) game.controlled = next;
  }
  const sprinting = acts.sprint && controlled.stamina > 1 && acts.move;
  let speed = PLAYER_SPEED;
  if (hasBall) speed *= DRIBBLE_FACTOR;
  if (sprinting) speed = PLAYER_SPRINT;
  if (controlled.stamina < STAMINA_LOW) speed *= 0.78;
  if (game.charging) speed *= 0.6; // planting your feet to power a shot
  moveToward(controlled, {
    x: controlled.x + (acts.move ? acts.move.x * 60 : 0),
    y: controlled.y + (acts.move ? acts.move.y * 60 : 0),
  }, speed, dt);
  // Stamina: sprinting drains, everything else recovers.
  if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - STAMINA_DRAIN * dt);
  else controlled.stamina = Math.min(STAMINA_MAX, controlled.stamina + STAMINA_REGEN * dt);

  // Pass: click or X, toward the mouse aim.
  game.aimTarget = null;
  if (hasBall) {
    game.aimTarget = choosePassTarget(controlled, acts.aimAngle, teams.home.players);
    if (acts.pass) {
      const target = game.aimTarget;
      if (target) {
        passBall(ball, controlled, target);
        switchControlTo(game, target);
        game.charge = 0;
        game.charging = false;
      }
    }
  }
  // Charged shot: hold Space, release to shoot toward the mouse aim.
  // At full power the shot goes off on its own.
  if (hasBall && acts.shootHeld && !game.charging) game.charging = true;
  if (game.charging) {
    if (acts.shootHeld && hasBall) {
      game.charge = Math.min(1, game.charge + dt / 0.8);
      if (game.charge >= 1) {
        const power = controlled.stamina < STAMINA_LOW ? 0.8 : 1;
        shootBall(ball, controlled, acts.aimAngle, power);
        game.charge = 0;
        game.charging = false;
      }
    } else {
      if (hasBall && game.charge > 0.08) {
        const power = controlled.stamina < STAMINA_LOW ? game.charge * 0.8 : game.charge;
        shootBall(ball, controlled, acts.aimAngle, power);
      }
      game.charge = 0;
      game.charging = false;
    }
  }

  // AI drives everyone else.
  const ctx = { ball, teams, rng: game.rng, time: game.time, dt, controlled: game.controlled };
  for (const p of players) {
    if (p === game.controlled) continue;
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
    const decision = decidePlayer(p, ctx);
    if (!decision) continue;
    const aiSpeed = PLAYER_SPEED * AI_SPEED * (p.role === 'GK' ? 0.98 : 1);
    moveToward(p, decision.move, aiSpeed, dt);
    if (decision.action === 'pass' && ball.owner === p) {
      const mates = teams[p.team.key].players;
      const gx = attackGoalX(p.team);
      const aim = Math.atan2(pitchCY - p.y, gx - p.x);
      const target = choosePassTarget(p, aim, mates);
      if (target) passBall(ball, p, target);
    } else if (decision.action === 'shoot' && ball.owner === p) {
      const gx = attackGoalX(p.team);
      const err = (game.rng() - 0.5) * 0.22;
      const aim = Math.atan2(pitchCY - p.y, gx - p.x) + err;
      shootBall(ball, p, aim, decision.charge || 0.6);
    }
  }

  // Ball: fly, bounce, score — or sit at a carrier's feet.
  let goal = updateBall(ball, dt);
  if (!goal && ball.owner && ball.z < 70) {
    // A carrier who walks the ball over the line scores too — but only at
    // the goal they attack, so a keeper holding it on their own line is safe.
    const attack = ball.owner.team.attack;
    if (attack === 1 && ball.x > pitchRight - 2 && inGoalMouth(ball.y, ball.z)) goal = 'goal-home';
    else if (attack === -1 && ball.x < pitchLeft + 2 && inGoalMouth(ball.y, ball.z)) goal = 'goal-away';
  }
  if (goal) {
    onGoal(game, goal);
    return;
  }

  // Pickups: the nearest player to a loose ball takes it.
  if (!ball.owner) {
    const sorted = [...players].sort(
      (a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y),
    );
    for (const p of sorted) {
      // A keeper claims more than an outfielder: any ball within reach below
      // the bar height, except a bullet along the ground, which beats him.
      if (p.role === 'GK') {
        const d = dist(p.x, p.y, ball.x, ball.y);
        const sp = Math.hypot(ball.vx, ball.vy);
        if (d < 30 && ball.z < 75 && !(sp > 900 && ball.z < 40)) {
          attachBall(ball, p);
          if (p.team.key === 'home') switchControlTo(game, p);
          break;
        }
        continue;
      }
      if (canPickUp(p, ball)) {
        attachBall(ball, p);
        if (p.team.key === 'home') switchControlTo(game, p);
        break;
      }
    }
  }

  // Tackles: an opponent glued to the carrier steals it after a short press —
  // except a keeper, who smothers a carrier at his feet at once.
  if (ball.owner) {
    const carrier = ball.owner;
    const foes = carrier.team.key === 'home' ? teams.away.players : teams.home.players;
    const near = nearestPlayer(foes, carrier.x, carrier.y);
    if (near.dist < PLAYER_R + BALL_R + 6 && carrier.tackleCooldown <= 0) {
      if (near.player.role === 'GK') {
        const keeper = near.player;
        carrier.pressTime = 0;
        carrier.tackleCooldown = TACKLE_IMMUNITY;
        keeper.tackleCooldown = TACKLE_IMMUNITY;
        attachBall(ball, keeper);
        if (keeper.team.key === 'home') switchControlTo(game, keeper);
        else game.controlled = nearestPlayer(teams.home.players, ball.x, ball.y).player;
      } else {
        carrier.pressTime += dt;
        if (carrier.pressTime > TACKLE_SECONDS) {
          const thief = near.player;
          carrier.pressTime = 0;
          carrier.tackleCooldown = TACKLE_IMMUNITY;
          thief.tackleCooldown = TACKLE_IMMUNITY;
          attachBall(ball, thief);
          if (thief.team.key === 'home') switchControlTo(game, thief);
          else game.controlled = nearestPlayer(teams.home.players, ball.x, ball.y).player;
        }
      }
    } else {
      carrier.pressTime = Math.max(0, carrier.pressTime - dt * 2);
    }
  }

  separatePlayers(players);
  for (const p of players) {
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }
}
