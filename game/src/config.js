// Harbor Lights Soccer — canvas, pitch and match constants.
// A 5-a-side arcade soccer game: Harbor Lights (teal) host Ember Rovers (amber)
// on the harbourside pitch at Port Meridian. Everything is drawn, never loaded.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch sits inside the stands; the scoreboard strip lives above it.
export const PITCH = { x: 80, y: 116, width: 1120, height: 596 };
export const GOAL_MOUTH = 150;
export const GOAL_DEPTH = 26;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

// A full match is 120 real seconds, shown on the clock as 90 match minutes.
export const MATCH_SECONDS = 120;
export const MATCH_MINUTES = 90;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbor Lights',
    short: 'HAR',
    shirt: '#0e9aa7',
    shorts: '#0b3d4d',
    trim: '#f2f7f7',
    attackDirection: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Ember Rovers',
    short: 'EMB',
    shirt: '#e07830',
    shorts: '#3a2a1c',
    trim: '#fff3e2',
    attackDirection: -1, // attacks the left-hand goal
  },
};

// Formation spots, as fractions of the pitch from the team's own goal line.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5, number: 1 },
  { role: 'DF', x: 0.26, y: 0.28, number: 4 },
  { role: 'DF', x: 0.26, y: 0.72, number: 5 },
  { role: 'MF', x: 0.52, y: 0.5, number: 8 },
  { role: 'FW', x: 0.74, y: 0.5, number: 9 },
];

export const SPEEDS = {
  walk: 175, // base outfield speed, px per second
  sprint: 248, // while Shift is held and stamina remains
  dribble: 132, // carrying the ball
  keeper: 205,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 34, // per second of sprinting
  recover: 17, // per second while not sprinting
  tiredBelow: 25, // under this, top speed fades
};

export const BALL = {
  friction: 0.92, // velocity kept per second on the ground (exponential)
  airFriction: 0.985,
  gravity: 520, // pulls the ball's height back down, px/s^2
  passSpeed: 540,
  shotMin: 640,
  shotMax: 980,
  dribbleGap: 20, // ball sits this far ahead of its carrier
};
