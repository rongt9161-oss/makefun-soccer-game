// Small, pure movement and collision helpers shared by the player update,
// the AI and the ball. Nothing here knows about teams or the match clock.
import { BALL_R, PLAYER_R } from './config.js';
import { pitchBottom, pitchLeft, pitchRight, pitchTop } from './pitch.js';

export function clampToPitch(p, margin = PLAYER_R + 2) {
  p.x = Math.max(pitchLeft + margin, Math.min(pitchRight - margin, p.x));
  p.y = Math.max(pitchTop + margin, Math.min(pitchBottom - margin, p.y));
}

// Accelerate a player toward a direction, with a top speed and quick stops.
export function steerPlayer(p, dir, speed, dt) {
  const accel = 1400;
  if (dir) {
    p.vx += dir.x * accel * dt;
    p.vy += dir.y * accel * dt;
    const v = Math.hypot(p.vx, p.vy);
    if (v > speed) {
      p.vx = (p.vx / v) * speed;
      p.vy = (p.vy / v) * speed;
    }
    p.face = Math.atan2(dir.y, dir.x);
  } else {
    const damp = Math.max(0, 1 - 9 * dt);
    p.vx *= damp;
    p.vy *= damp;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
  p.speed = Math.hypot(p.vx, p.vy);
}

// Push two overlapping players apart so the pack never stacks on one spot.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
  for (const p of players) clampToPitch(p);
}

// Can this player pick the ball up right now?
export function canPickUp(player, ball) {
  if (ball.owner) return false;
  if (ball.z > 26) return false;
  return Math.hypot(ball.x - player.x, ball.y - player.y) < PLAYER_R + BALL_R + 4;
}
