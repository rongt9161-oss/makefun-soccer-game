// Harbor Lights Cup — every tunable number lives here, so the game can be
// rebalanced without touching the simulation or the renderer.
export const VIEW = { w: 1280, h: 800 };

export const PITCH = {
  x: 90, y: 110, w: 1100, h: 600,
  goalDepth: 36, goalHalf: 78,
  boxDepth: 150, boxHalf: 165,
  areaDepth: 62, areaHalf: 105,
};
export const GOAL = { cx: 640, cy: 410 }; // pitch centre

export const MATCH_SECONDS = 120; // real seconds of play = 90 match minutes
export const MATCH_MINUTES = 90;

export const TEAMS = {
  home: {
    key: 'home', name: 'Harbor Lights', short: 'HARBOR',
    color: '#f2a81d', dark: '#a86f04', trim: '#fff7e0',
    attack: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away', name: 'Dockside Rovers', short: 'DOCKSIDE',
    color: '#17a398', dark: '#0b5f59', trim: '#e8fffc',
    attack: -1, // attacks the left-hand goal
  },
};

// Formation slots, in team-local fractions of the pitch (0 = own goal line,
// 1 = opponent goal line, 0.5 = halfway line), mirrored by attack direction.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50, num: 1 },
  { role: 'DF', x: 0.24, y: 0.26, num: 2 },
  { role: 'DF', x: 0.24, y: 0.74, num: 3 },
  { role: 'MF', x: 0.50, y: 0.50, num: 8 },
  { role: 'FW', x: 0.74, y: 0.50, num: 9 },
];

export const PLAYER_R = 13;
export const BALL_R = 9;
export const PLAYER_SPEED = 235;
export const PLAYER_SPRINT = 305;
export const DRIBBLE_FACTOR = 0.92;
export const BALL_FRICTION = 0.9; // per second, exponential damping
export const BALL_Z_GRAVITY = 980;
export const PASS_SPEED = 540;
export const SHOT_BASE_SPEED = 520;
export const SHOT_MAX_SPEED = 880;
export const SHOT_LIFT = 150;
export const SHOT_MAX_LIFT = 300;
export const TACKLE_SECONDS = 0.35; // contact time before a steal
export const TACKLE_IMMUNITY = 0.5;
export const GOAL_CELEBRATION = 2.4; // seconds the GOAL banner holds
export const AI_SPEED = 0.92; // opponents run slightly slower than the player
export const AI_SHOOT_RANGE = 300;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 30;
export const STAMINA_REGEN = 14;
export const STAMINA_LOW = 25; // below this, speed and shot power fall off
