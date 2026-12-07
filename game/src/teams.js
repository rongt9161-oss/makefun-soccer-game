// The two teams: who they are, where they stand at kickoff, and where each
// player drifts when the ball is elsewhere. Formations are team-local and
// mirrored by attack direction, so both sides use the same shape.
import { FORMATION, PITCH, PLAYER_R, TEAMS } from './config.js';
import { pitchCX, pitchCY, pitchLeft, pitchRight } from './pitch.js';
import { clamp, lerp } from './random.js';

export function makeTeams() {
  const teams = {};
  for (const key of ['home', 'away']) {
    const def = TEAMS[key];
    const players = FORMATION.map((slot) => {
      const x = slotX(def, slot.x);
      const y = PITCH.y + PITCH.h * slot.y;
      return {
        team: def, role: slot.role, num: slot.num,
        x, y, vx: 0, vy: 0, face: def.attack === 1 ? 0 : Math.PI,
        stamina: 100, slot, pressTime: 0, tackleCooldown: 0,
        passCooldown: 0, shootCooldown: 0, speed: 0,
      };
    });
    teams[key] = { def, players };
  }
  return teams;
}

export function slotX(team, frac) {
  // frac 0 = own goal line, 1 = opponent goal line.
  const from = team.attack === 1 ? pitchLeft : pitchRight;
  return from + team.attack * frac * PITCH.w;
}

export function formationSlot(player, ball) {
  // A player's home position, pulled a little toward the ball so the shape
  // breathes with play instead of standing on painted spots.
  const team = player.team;
  const sx = slotX(team, player.slot.x);
  const sy = PITCH.y + PITCH.h * player.slot.y;
  const pull = player.role === 'GK' ? 0.05 : 0.22;
  return {
    x: lerp(sx, ball.x, pull),
    y: player.role === 'GK'
      ? clamp(ball.y, pitchCY - 70, pitchCY + 70)
      : lerp(sy, ball.y, pull),
  };
}

export function allPlayers(teams) {
  return [...teams.home.players, ...teams.away.players];
}

export function teammatesOf(teams, teamKey) {
  return teams[teamKey].players;
}

export function opponentsOf(teams, teamKey) {
  return teams[teamKey === 'home' ? 'away' : 'home'].players;
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { player: best, dist: bestD };
}

export function resetPositions(teams, attackingKey) {
  // Kickoff shape: everyone on their own half, ball at the centre spot.
  for (const key of ['home', 'away']) {
    for (const p of teams[key].players) {
      const x = slotX(p.team, p.slot.x);
      const y = PITCH.y + PITCH.h * p.slot.y;
      // The kicking-off forward starts on the ball; the rest hold their spots.
      p.x = p.role === 'FW' && key === attackingKey ? pitchCX - p.team.attack * 26 : x;
      p.y = p.role === 'FW' && key === attackingKey ? pitchCY : y;
      p.vx = 0; p.vy = 0;
      p.face = p.team.attack === 1 ? 0 : Math.PI;
      p.stamina = 100; p.pressTime = 0; p.tackleCooldown = 0;
    }
  }
}
