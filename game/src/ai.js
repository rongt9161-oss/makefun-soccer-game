// The other nine players: what each one does when the human is not driving
// it. Every decision returns a move target and, for a ball carrier, an
// optional action ('pass' or 'shoot'). Goalkeepers never dive — they track
// the ball on their line and block what comes at them.
import { AI_SHOOT_RANGE, AI_SPEED } from './config.js';
import { attackGoalX, pitchBottom, pitchCY, pitchLeft, pitchRight, pitchTop } from './pitch.js';
import { clamp, dist } from './random.js';
import { formationSlot, nearestPlayer, opponentsOf, teammatesOf } from './teams.js';

function interceptPoint(p, ball) {
  // Run at where the ball will be, not where it is.
  const t = clamp(dist(p.x, p.y, ball.x, ball.y) / 520, 0, 0.6);
  return { x: ball.x + ball.vx * t, y: ball.y + ball.vy * t };
}

function pressPoint(p, carrier) {
  // Step slightly ahead of the carrier, between them and our goal.
  const gx = attackGoalX(p.team);
  const t = 0.15;
  return {
    x: carrier.x + carrier.vx * t + (p.team.attack === 1 ? -14 : 14),
    y: carrier.y + carrier.vy * t,
  };
}

function decideCarrier(p, ctx) {
  const { ball, rng } = ctx;
  const gx = attackGoalX(p.team);
  const dGoal = dist(p.x, p.y, gx, pitchCY);
  const goalAngle = Math.atan2(pitchCY - p.y, gx - p.x);
  const facing = Math.abs(Math.atan2(Math.sin(goalAngle - p.face), Math.cos(goalAngle - p.face)));
  // The keeper has the ball: wait a beat, then play it out upfield.
  if (p.role === 'GK') {
    p.holdTime = (p.holdTime || 0) + ctx.dt;
    if (p.holdTime > 0.7) {
      p.holdTime = 0;
      return { move: { x: p.x, y: p.y }, action: 'pass' };
    }
    return { move: { x: p.x, y: p.y }, action: null };
  }
  p.holdTime = 0;
  // Shoot when close and roughly facing the goal.
  if (dGoal < AI_SHOOT_RANGE && facing < 0.6) {
    return { move: { x: gx, y: pitchCY }, action: 'shoot', charge: 0.55 + rng() * 0.3 };
  }
  // Pressed hard: pass out instead of losing it.
  const foes = opponentsOf(ctx.teams, p.team.key);
  const near = nearestPlayer(foes, p.x, p.y);
  if (p.pressTime > 0.4 && near.dist < 70) {
    return { move: { x: gx, y: pitchCY }, action: 'pass' };
  }
  // Dribble at the goal with a small weave so the run reads on screen.
  const weave = Math.sin(ctx.time * 2.2 + p.num) * 55;
  return {
    move: { x: gx - p.team.attack * 30, y: clamp(pitchCY + weave, pitchTop + 50, pitchBottom - 50) },
    action: null,
  };
}

// One AI decision for one player. Returns { move, action, charge } or null
// when the human drives this player.
export function decidePlayer(p, ctx) {
  if (p === ctx.controlled) return null;
  const { ball, teams } = ctx;
  const mates = teammatesOf(teams, p.team.key);
  if (ball.owner === p) return decideCarrier(p, ctx);
  if (ball.passTo === p) return { move: interceptPoint(p, ball), action: null };
  if (!ball.owner) {
    if (p.role === 'GK') {
      // Anticipation: when the ball is flying at our goal, stand where it
      // will cross the line, not where it is now.
      const ownGX = p.team.attack === 1 ? pitchLeft : pitchRight;
      const towardGoal = (p.team.attack === 1 && ball.vx < -80) || (p.team.attack === -1 && ball.vx > 80);
      if (towardGoal && Math.abs(ball.vx) > 1) {
        const t = Math.abs((ownGX - ball.x) / ball.vx);
        const predictedY = clamp(ball.y + ball.vy * t, pitchCY - 74, pitchCY + 74);
        return { move: { x: ownGX + (p.team.attack === 1 ? 16 : -16), y: predictedY }, action: null };
      }
      if (dist(ball.x, ball.y, ownGX, pitchCY) < 230) {
        return { move: interceptPoint(p, ball), action: null };
      }
      return { move: formationSlot(p, ball), action: null };
    }
    const { player } = nearestPlayer(mates, ball.x, ball.y);
    if (player === p) return { move: interceptPoint(p, ball), action: null };
    return { move: formationSlot(p, ball), action: null };
  }
  // Someone owns the ball.
  if (ball.owner.team.key !== p.team.key) {
    if (p.role === 'GK') return { move: formationSlot(p, ball), action: null };
    const { player } = nearestPlayer(mates, ball.owner.x, ball.owner.y);
    if (player === p) return { move: pressPoint(p, ball.owner), action: null };
    return { move: formationSlot(p, ball), action: null };
  }
  // A teammate owns it: hold the shape, strikers make a run in behind.
  if (p.role === 'FW') {
    const gx = attackGoalX(p.team);
    return {
      move: {
        x: gx - p.team.attack * 170,
        y: clamp(ball.y + (p.slot.y - 0.5) * 280, pitchTop + 40, pitchBottom - 40),
      },
      action: null,
    };
  }
  return { move: formationSlot(p, ball), action: null };
}

// Pick the teammate a pass should go to: best aligned with the aim, close
// enough to reach, never the keeper unless nothing else is on.
export function choosePassTarget(from, aimAngle, mates) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === from) continue;
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const a = Math.atan2(dy, dx);
    const diff = Math.abs(Math.atan2(Math.sin(a - aimAngle), Math.cos(a - aimAngle)));
    const align = Math.cos(diff);
    if (align < 0.15) continue;
    let score = align * 2 - d / 900;
    if (m.role === 'GK') score -= 1.5;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (best) return best;
  // Fallback: the nearest teammate, so a pass always has somewhere to go.
  let near = null;
  let nearD = Infinity;
  for (const m of mates) {
    if (m === from) continue;
    const d = dist(from.x, from.y, m.x, m.y);
    if (d < nearD) { nearD = d; near = m; }
  }
  return near;
}

export { AI_SPEED };
