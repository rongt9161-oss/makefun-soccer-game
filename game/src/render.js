// Everything the eye sees: the stands and crowd, the pitch, the players,
// the ball with its shadow and trail, the scoreboard, the banners and the
// overlays. One draw call per frame, in a fixed order, from the game state.
import { BALL_R, PLAYER_R, VIEW } from './config.js';
import { matchClockText } from './match.js';
import { drawGoals, drawPitch } from './pitch.js';
import { clamp, mulberry32 } from './random.js';
import { allPlayers } from './teams.js';

const CROWD_COLORS = ['#e8b98a', '#c98d64', '#8a5a3b', '#f2a81d', '#17a398', '#e8e8e8', '#d94f4f', '#7ec8ff', '#ffd76a'];

// The crowd is a fixed scatter of dots in the stands ring around the pitch,
// generated once per seed so every load of the same seed draws the same fans.
export function makeCrowd(seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const dots = [];
  const bands = [
    { x0: 14, y0: 72, x1: 1270, y1: 102 }, // top, under the scoreboard
    { x0: 14, y0: 726, x1: 1270, y1: 786 }, // bottom
    { x0: 12, y0: 110, x1: 78, y1: 714 }, // left
    { x0: 1232, y0: 110, x1: 1268, y1: 714 }, // right
  ];
  for (const b of bands) {
    const count = Math.floor(((b.x1 - b.x0) * (b.y1 - b.y0)) / 260);
    for (let i = 0; i < count; i++) {
      dots.push({
        x: b.x0 + rng() * (b.x1 - b.x0),
        y: b.y0 + rng() * (b.y1 - b.y0),
        r: 2.2 + rng() * 2.4,
        color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
        phase: rng() * Math.PI * 2,
      });
    }
  }
  return dots;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, crowd, time, excitement) {
  for (const d of crowd) {
    const idle = Math.sin(time * 2.4 + d.phase) * 1.2;
    const jump = excitement > 0 ? -Math.abs(Math.sin(time * 9 + d.phase)) * 9 * excitement : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + idle + jump, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, controlled, charge, time) {
  const isControlled = p === controlled;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R * 0.8, PLAYER_R * 0.95, PLAYER_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled ring and marker.
  if (isControlled) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 14);
    ctx.lineTo(p.x - 6, p.y - PLAYER_R - 24);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Body and number.
  ctx.fillStyle = p.team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.face) * PLAYER_R, p.y + Math.sin(p.face) * PLAYER_R);
  ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 6), p.y + Math.sin(p.face) * (PLAYER_R + 6));
  ctx.stroke();
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 40;
    const x = p.x - w / 2;
    const y = p.y + PLAYER_R + 7;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, x, y, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = p.stamina < 25 ? '#ff5a5a' : '#7dff8a';
    roundRect(ctx, x, y, w * clamp(p.stamina / 100, 0, 1), 5, 2.5);
    ctx.fill();
  }
  // Shot power bar while charging.
  if (isControlled && charge > 0) {
    const w = 46;
    const x = p.x - w / 2;
    const y = p.y - PLAYER_R - 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = charge > 0.66 ? '#ff5a5a' : '#ffd76a';
    roundRect(ctx, x, y, w * charge, 7, 3.5);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Motion trail: the ball reads at speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260 || ball.z > 30) {
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const t = ball.trail[i];
      const alpha = (1 - i / ball.trail.length) * 0.35;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.35, BALL_R * (0.45 + 0.4 * (1 - i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Ground shadow, shrinking as the ball rises.
  const lift = clamp(ball.z / 320, 0, 0.8);
  ctx.fillStyle = `rgba(0,0,0,${(0.35 * (1 - lift)).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, BALL_R * (1 - lift * 0.5), BALL_R * 0.45 * (1 - lift * 0.5), 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted off the ground by its height.
  const bx = ball.x;
  const by = ball.y - ball.z * 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(bx - 2.5, by - 2, 1.8, 0, Math.PI * 2);
  ctx.arc(bx + 3, by + 1, 1.8, 0, Math.PI * 2);
  ctx.arc(bx - 1, by + 3.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawPassLane(ctx, game) {
  const { ball, aimTarget, controlled } = game;
  // A pass the player is about to make: lane from the ball to the marked
  // teammate. A pass already in flight to the controlled player: lane from
  // the ball to its receiver, so the plan stays visible while it travels.
  if (ball.owner === controlled && aimTarget) {
    drawLane(ctx, ball.x, ball.y, aimTarget, game.time);
  } else if (!ball.owner && ball.passTo === controlled) {
    drawLane(ctx, ball.x, ball.y, ball.passTo, game.time);
  }
}

function drawLane(ctx, x0, y0, target, time) {
  ctx.strokeStyle = 'rgba(255,226,122,0.85)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 3 + Math.sin(time * 6) * 1.5;
  ctx.strokeStyle = '#ffe27a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(target.x, target.y, PLAYER_R + 6 + pulse, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScoreboard(ctx, game) {
  const { match } = game;
  const w = 620;
  const h = 56;
  const x = (VIEW.w - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(8,26,18,0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home chip + name.
  ctx.fillStyle = '#f2a81d';
  roundRect(ctx, x + 12, y + 18, 14, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARBOR', x + 34, y + h / 2 + 1);
  // Score, dead centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score.home} – ${match.score.away}`, x + w / 2, y + h / 2 + 1);
  // Away name + chip.
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('DOCKSIDE', x + w - 116, y + h / 2 + 1);
  ctx.fillStyle = '#17a398';
  roundRect(ctx, x + w - 106, y + 18, 14, 20, 3);
  ctx.fill();
  // Clock, in gold, at the right of the board.
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(matchClockText(match), x + w - 12, y + h / 2 + 1);
}

function drawHints(ctx, game) {
  ctx.fillStyle = 'rgba(255,255,255,0.60)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stamina = Math.round(game.controlled.stamina);
  ctx.fillText(
    `WASD / arrows move  ·  Click or X pass  ·  Hold SPACE to shoot  ·  SHIFT sprint (stamina ${stamina})  ·  Q switch player  ·  P pause  ·  M mute`,
    VIEW.w / 2, 792,
  );
}

function drawConfetti(ctx, confetti) {
  for (const c of confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = clamp(c.life, 0, 1);
    ctx.fillStyle = c.color;
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawGoalBanner(ctx, game) {
  const { match } = game;
  const pop = 1 + Math.sin(Math.min(match.goalTimer, 0.4) * 8) * 0.04;
  ctx.save();
  ctx.translate(VIEW.w / 2, 330);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText('GOAL!', 0, 0);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('GOAL!', 0, 0);
  const scorer = match.scorer;
  const name = scorer ? `${scorer.team.name} #${scorer.num}` : '';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(name, 0, 74);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, 0, 74);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6,20,13,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 640;
  const h = 380;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.fillStyle = 'rgba(10,32,22,0.96)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#f2a81d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('HARBOR LIGHTS CUP', VIEW.w / 2, y + 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Harbor Lights  vs  Dockside Rovers', VIEW.w / 2, y + 116);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '17px system-ui, sans-serif';
  const lines = [
    'A 5 v 5 arcade match — two minutes, ninety match minutes, one cup.',
    '',
    'WASD / arrows — move        Click or X — pass to the marked teammate',
    'Hold SPACE — charge a shot, release to shoot        SHIFT — sprint',
    'Q — switch player        P — pause        M — mute',
    '',
    'Score more than Dockside before the clock hits 90:00.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.w / 2, y + 158 + i * 26);
  });
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = 0.65 + Math.sin(game.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER or CLICK to kick off', VIEW.w / 2, y + h - 36);
  ctx.globalAlpha = 1;
}

function drawFullTime(ctx, game) {
  const { match } = game;
  ctx.fillStyle = 'rgba(6,20,13,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 620;
  const h = 300;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.fillStyle = 'rgba(10,32,22,0.96)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.w / 2, y + 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`HARBOR ${match.score.home} – ${match.score.away} DOCKSIDE`, VIEW.w / 2, y + 138);
  const result = match.score.home > match.score.away
    ? 'Harbor Lights lift the cup!'
    : match.score.home < match.score.away
      ? 'Dockside Rovers take it — run it back.'
      : 'Dead level — a cup shared, a rematch owed.';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(result, VIEW.w / 2, y + 196);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW.w / 2, y + 250);
}

export function drawGame(ctx, game, crowd) {
  const { ball, match } = game;
  // Stands.
  ctx.fillStyle = '#0e3d24';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawCrowd(ctx, crowd, game.time, match.excitement);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, then the ball, then the pass lane that shows the plan.
  for (const p of allPlayers(game.teams)) {
    drawPlayer(ctx, p, game.controlled, game.charge, game.time);
  }
  drawPassLane(ctx, game);
  drawBall(ctx, ball);
  drawConfetti(ctx, match.confetti);
  drawScoreboard(ctx, game);
  if (match.phase === 'goal') drawGoalBanner(ctx, game);
  if (match.phase === 'title') drawTitle(ctx, game);
  if (match.phase === 'fulltime') drawFullTime(ctx, game);
  if (game.paused) {
    ctx.fillStyle = 'rgba(6,20,13,0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', VIEW.w / 2, VIEW.h / 2);
  }
  if (match.phase === 'play') drawHints(ctx, game);
}
