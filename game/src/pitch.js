// The pitch: its geometry (lines, boxes, goals) and its drawing. Every other
// module reads the geometry from here so the sim and the render never disagree.
import { PITCH } from './config.js';

export const pitchLeft = PITCH.x;
export const pitchRight = PITCH.x + PITCH.w;
export const pitchTop = PITCH.y;
export const pitchBottom = PITCH.y + PITCH.h;
export const pitchCX = PITCH.x + PITCH.w / 2;
export const pitchCY = PITCH.y + PITCH.h / 2;
export const goalTop = pitchCY - PITCH.goalHalf;
export const goalBottom = pitchCY + PITCH.goalHalf;

// The goal a team attacks: home attacks right (x = pitchRight), away left.
export function attackGoalX(team) {
  return team.attack === 1 ? pitchRight : pitchLeft;
}
export function ownGoalX(team) {
  return team.attack === 1 ? pitchLeft : pitchRight;
}

// Is (x, y) inside the goal mouth opening (the gap in the side wall)?
export function inGoalMouth(y, z = 0) {
  return y > goalTop + 4 && y < goalBottom - 4 && z < 70;
}

function stripe(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawPitch(ctx) {
  // Mown stripes.
  const stripes = 10;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    stripe(ctx, PITCH.x + i * sw, PITCH.y, sw, PITCH.h, i % 2 ? '#2f9e4f' : '#2a8f47');
  }
  // Surround shadow so the pitch sits above the stands.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(PITCH.x - 3, PITCH.y - 3, PITCH.w + 6, PITCH.h + 6);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(pitchCX, PITCH.y);
  ctx.lineTo(pitchCX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCX, pitchCY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCX, pitchCY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas and spots, both ends.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? pitchLeft : pitchRight;
    const bx = dir === 1 ? PITCH.x : pitchRight - PITCH.boxDepth;
    const ax = dir === 1 ? PITCH.x : pitchRight - PITCH.areaDepth;
    ctx.strokeRect(bx, pitchCY - PITCH.boxHalf, PITCH.boxDepth, PITCH.boxHalf * 2);
    ctx.strokeRect(ax, pitchCY - PITCH.areaHalf, PITCH.areaDepth, PITCH.areaHalf * 2);
    const spotX = dir === 1 ? PITCH.x + 108 : pitchRight - 108;
    ctx.beginPath();
    ctx.arc(spotX, pitchCY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs (quarter arcs, inside the pitch).
    const corners = [
      { cx: PITCH.x, cy: PITCH.y, a0: 0, a1: Math.PI / 2 },
      { cx: pitchRight, cy: PITCH.y, a0: Math.PI / 2, a1: Math.PI },
      { cx: pitchRight, cy: PITCH.y + PITCH.h, a0: Math.PI, a1: Math.PI * 1.5 },
      { cx: PITCH.x, cy: PITCH.y + PITCH.h, a0: -Math.PI / 2, a1: 0 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, 14, c.a0, c.a1);
      ctx.stroke();
    }
  }
}

// Goals are drawn after the players so the net reads in front of the ball
// when it crosses the line.
export function drawGoals(ctx) {
  for (const dir of [1, -1]) {
    const lineX = dir === 1 ? pitchLeft : pitchRight;
    const outerX = dir === 1 ? lineX - PITCH.goalDepth : lineX + PITCH.goalDepth;
    // Net box.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(lineX, outerX), goalTop, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = goalTop + (PITCH.goalHalf * 2 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, outerX), y);
      ctx.lineTo(Math.max(lineX, outerX), y);
      ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      const x = Math.min(lineX, outerX) + (PITCH.goalDepth * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x, goalTop);
      ctx.lineTo(x, goalBottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, goalTop);
    ctx.lineTo(outerX, goalTop);
    ctx.lineTo(outerX, goalBottom);
    ctx.lineTo(lineX, goalBottom);
    ctx.stroke();
  }
}
