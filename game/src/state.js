// Harbor Lights Soccer — the match state: players, ball, clock, score, phase.
// One function builds a fresh match; everything else reads or steps this object.

import {
  BALL_RADIUS,
  FORMATION,
  GOAL_MOUTH,
  MATCH_SECONDS,
  PITCH,
  PLAYER_RADIUS,
  TEAMS,
} from './config.js';

/** A tiny deterministic generator so staged screenshots render the same every time. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pitchCenterX() {
  return PITCH.x + PITCH.width / 2;
}

export function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}

export function goalMouthTop() {
  return pitchCenterY() - GOAL_MOUTH / 2;
}

export function goalMouthBottom() {
  return pitchCenterY() + GOAL_MOUTH / 2;
}

/** A goal's mouth: the line the ball must cross, and the direction it is attacked from. */
export function goalLine(teamKey) {
  const team = TEAMS[teamKey];
  return {
    x: teamKey === 'home' ? PITCH.x : PITCH.x + PITCH.width,
    direction: team.attackDirection,
  };
}

function buildPlayer(teamKey, spot, index) {
  const team = TEAMS[teamKey];
  // Home spots are measured from the left goal; away spots mirror them.
  const fx = team.attackDirection === 1 ? spot.x : 1 - spot.x;
  return {
    id: `${teamKey}-${index}`,
    team: teamKey,
    role: spot.role,
    number: spot.number,
    x: PITCH.x + fx * PITCH.width,
    y: PITCH.y + spot.y * PITCH.height,
    homeX: PITCH.x + fx * PITCH.width,
    homeY: PITCH.y + spot.y * PITCH.height,
    vx: 0,
    vy: 0,
    facing: team.attackDirection,
    radius: PLAYER_RADIUS,
    stamina: 100,
    sprinting: false,
    controlled: false,
    tackleCooldown: 0,
    kickCooldown: 0,
    hasBall: false,
  };
}

function buildCrowd(random) {
  const crowd = [];
  // Two stands: a long one above the pitch, a long one below it, plus end pockets.
  const stands = [
    { x0: 60, y0: 34, x1: 1220, y1: 100, rows: 3 },
    { x0: 60, y0: 724, x1: 1220, y1: 786, rows: 3 },
    { x0: 8, y0: 200, x1: 62, y1: 620, rows: 2 },
    { x0: 1218, y0: 200, x1: 1272, y1: 620, rows: 2 },
  ];
  for (const stand of stands) {
    for (let row = 0; row < stand.rows; row += 1) {
      const y = stand.y0 + ((stand.y1 - stand.y0) * (row + 0.5)) / stand.rows;
      const step = 13;
      for (let x = stand.x0 + 6; x < stand.x1 - 4; x += step) {
        const palette = ['#f4e3c2', '#e8b04b', '#7fb6c9', '#d96a4a', '#9db98a', '#c9a7d8'];
        crowd.push({
          x: x + random() * 5,
          y: y + random() * 4 - 2,
          color: palette[Math.floor(random() * palette.length)],
          phase: random() * Math.PI * 2,
          size: 3 + random() * 2.5,
        });
      }
    }
  }
  return crowd;
}

/** A brand-new match, ready for kickoff. */
export function createMatch(seed = 20261207) {
  const random = mulberry32(seed);
  const players = [];
  for (const teamKey of ['home', 'away']) {
    FORMATION.forEach((spot, index) => players.push(buildPlayer(teamKey, spot, index)));
  }
  return {
    seed,
    phase: 'title', // title | kickoff | play | deadball | goal | fulltime
    phaseTime: 0,
    clock: 0, // real seconds played
    matchLength: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    ball: {
      x: pitchCenterX(),
      y: pitchCenterY(),
      z: 0, // height above the grass; a shot rises
      vx: 0,
      vy: 0,
      vz: 0,
      radius: BALL_RADIUS,
      owner: null, // the player dribbling it, or null while it travels
      lastTouch: 'home',
    },
    players,
    controlledId: 'home-3', // the home midfielder starts under your control
    lastOwnerId: null, // who held the ball last frame; a change hands you the receiver
    kickoffTeam: 'home',
    goalScorer: null,
    goalMessage: '',
    deadBall: null, // { kind: 'throwin' | 'goalkick', x, y, team }
    banner: '',
    bannerTime: 0,
    crowdExcitement: 0,
    crowd: buildCrowd(random),
    shots: { home: 0, away: 0 },
    message: '',
    messageTime: 0,
    winner: null,
  };
}

export function teamOf(match, teamKey) {
  return match.players.filter((player) => player.team === teamKey);
}

export function controlledPlayer(match) {
  return match.players.find((player) => player.id === match.controlledId) ?? null;
}

export function goalkeeperOf(match, teamKey) {
  return match.players.find((player) => player.team === teamKey && player.role === 'GK');
}

/** Match-clock text: 120 real seconds are shown as a 90-minute soccer clock. */
export function clockText(match) {
  const minutes = Math.floor((match.clock / match.matchLength) * 90);
  const seconds = Math.floor((((match.clock / match.matchLength) * 90) % 1) * 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function halfText(match) {
  return match.clock < match.matchLength / 2 ? '1ST HALF' : '2ND HALF';
}

/** Put everyone back on their formation spots for a kickoff. */
export function resetForKickoff(match, kickingTeam) {
  for (const player of match.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.hasBall = false;
    player.tackleCooldown = 0;
    player.stamina = Math.max(player.stamina, 60);
  }
  const kicker = match.players.find(
    (player) => player.team === kickingTeam && player.role === 'FW',
  );
  if (kicker) {
    kicker.x = pitchCenterX() - TEAMS[kickingTeam].attackDirection * 26;
    kicker.y = pitchCenterY() + 10;
    kicker.hasBall = true;
    match.ball.owner = kicker;
    match.lastOwnerId = kicker.id;
  }
  // Opponents wait outside the centre circle, as the laws ask.
  for (const player of match.players) {
    if (player.team === kickingTeam || player.role === 'GK') continue;
    const dx = player.x - pitchCenterX();
    const dy = player.y - pitchCenterY();
    const dist = Math.hypot(dx, dy);
    if (dist < 96 && dist > 0.01) {
      player.x = pitchCenterX() + (dx / dist) * 96;
      player.y = pitchCenterY() + (dy / dist) * 96;
    }
  }
  match.ball.x = pitchCenterX();
  match.ball.y = pitchCenterY();
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.ball.lastTouch = kickingTeam;
  match.kickoffTeam = kickingTeam;
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.controlledId = 'home-3'; // the human always drives Harbor Lights
}
