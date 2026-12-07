// The ball: its state, how it is kicked, passed and shot, and how it moves
// when nobody owns it — friction, lift, walls, nets and goals.
import {
  BALL_FRICTION, BALL_R, BALL_Z_GRAVITY, PASS_SPEED,
  SHOT_BASE_SPEED, SHOT_LIFT, SHOT_MAX_LIFT, SHOT_MAX_SPEED,
} from './config.js';
import {
  goalTop, inGoalMouth, pitchBottom, pitchLeft,
  pitchRight, pitchTop,
} from './pitch.js';
import { clamp } from './random.js';

export function makeBall() {
  return {
    x: 640, y: 410, z: 0, vx: 0, vy: 0, vz: 0,
    owner: null, passTo: null, lastTouch: null, trail: [],
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Put the ball at a player's feet, moving with them.
export function attachBall(ball, player) {
  ball.owner = player;
  ball.passTo = null;
  ball.x = player.x + Math.cos(player.face) * 18;
  ball.y = player.y + Math.sin(player.face) * 18;
  ball.z = 0;
  ball.vx = player.vx;
  ball.vy = player.vy;
  ball.vz = 0;
}

export function releaseBall(ball) {
  ball.owner = null;
}

// Kick the ball in a direction at a speed, with optional lift (a shot rises).
export function kickBall(ball, angle, speed, lift = 0) {
  ball.owner = null;
  ball.passTo = null;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
}

export function passBall(ball, from, target) {
  // Lead the receiver: aim where they will be, not where they stand.
  const lead = 0.28;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const angle = Math.atan2(ty - ball.y, tx - ball.x);
  kickBall(ball, angle, PASS_SPEED, 0);
  ball.passTo = target;
  ball.lastTouch = from;
}

export function shootBall(ball, from, angle, charge) {
  const speed = SHOT_BASE_SPEED + (SHOT_MAX_SPEED - SHOT_BASE_SPEED) * charge;
  const lift = SHOT_LIFT + (SHOT_MAX_LIFT - SHOT_LIFT) * charge;
  kickBall(ball, angle, speed, lift);
  ball.lastTouch = from;
}

// Advance a loose ball one fixed step. Returns 'goal-home', 'goal-away' or null.
export function updateBall(ball, dt) {
  if (ball.owner) {
    attachBall(ball, ball.owner);
    pushTrail(ball);
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.max(0, 1 - BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  // Lift: rise, fall, and bounce once, softly, on landing.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL_Z_GRAVITY * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -140 ? -ball.vz * 0.35 : 0;
    }
  }
  // Top and bottom walls always bounce a low ball.
  if (ball.z < 60) {
    if (ball.y < pitchTop + BALL_R) { ball.y = pitchTop + BALL_R; ball.vy = Math.abs(ball.vy) * 0.7; }
    if (ball.y > pitchBottom - BALL_R) { ball.y = pitchBottom - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.7; }
  } else {
    ball.y = clamp(ball.y, pitchTop - 30, pitchBottom + 30);
  }
  // Side walls bounce, except through the goal mouth, where the ball runs
  // into the net — and a goal is scored when it crosses the line low.
  if (ball.z < 70 && inGoalMouth(ball.y, ball.z)) {
    if (ball.x < pitchLeft - 34) {
      ball.x = pitchLeft - 34;
      ball.vx = Math.abs(ball.vx) * 0.25;
    } else if (ball.x > pitchRight + 34) {
      ball.x = pitchRight + 34;
      ball.vx = -Math.abs(ball.vx) * 0.25;
    }
    if (ball.x < pitchLeft + 2) return 'goal-away';
    if (ball.x > pitchRight - 2) return 'goal-home';
  } else {
    if (ball.x < pitchLeft + BALL_R) { ball.x = pitchLeft + BALL_R; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > pitchRight - BALL_R) { ball.x = pitchRight - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.7; }
  }
  pushTrail(ball);
  return null;
}

function pushTrail(ball) {
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.pop();
}
