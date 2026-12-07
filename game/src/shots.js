// Harbor Lights Soccer — the four staged scenes for screenshots.
// Each scene sets the match to one frozen, deterministic moment and renders
// it with the real rules and the real renderer, so every screenshot is a true
// render of the game's own code: kickoff, live play, a goal, and full time.

import { GOAL_MOUTH, PITCH } from './config.js';
import {
  goalMouthTop,
  mulberry32,
  pitchCenterX,
  pitchCenterY,
  resetForKickoff,
} from './state.js';

function scatterPlayers(match, random, spread) {
  for (const player of match.players) {
    if (player.role === 'GK') continue;
    player.x += (random() - 0.5) * spread;
    player.y += (random() - 0.5) * spread;
    player.x = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.width - 30, player.x));
    player.y = Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.height - 30, player.y));
  }
}

/** Kickoff: both teams on their spots, the ball on the centre spot. */
export function stageKickoff(match) {
  resetForKickoff(match, 'home');
  match.phase = 'kickoff';
  match.phaseTime = 0.4;
  match.clock = 0;
}

/** Live play: Harbor Lights building an attack, the ball at a winger's feet. */
export function stageLivePlay(match) {
  const random = mulberry32(4107);
  resetForKickoff(match, 'home');
  match.phase = 'play';
  match.phaseTime = 12;
  match.clock = 41.5; // 31:07 on the match clock
  scatterPlayers(match, random, 260);
  const winger = match.players.find((player) => player.id === 'home-3');
  const striker = match.players.find((player) => player.id === 'home-4');
  const defender = match.players.find((player) => player.id === 'away-2');
  if (winger && striker && defender) {
    winger.x = PITCH.x + PITCH.width * 0.68;
    winger.y = pitchCenterY() - 150;
    winger.hasBall = true;
    winger.facing = 1;
    match.ball.owner = winger;
    match.ball.x = winger.x + 20;
    match.ball.y = winger.y;
    striker.x = PITCH.x + PITCH.width * 0.82;
    striker.y = pitchCenterY() + 40;
    defender.x = winger.x + 55;
    defender.y = winger.y + 46;
  }
  const keeper = match.players.find((player) => player.id === 'away-0');
  if (keeper) {
    keeper.x = PITCH.x + PITCH.width - 40;
    keeper.y = pitchCenterY() + 24;
  }
}

/** A goal: the ball a yard over the line, the net rippling, the crowd up. */
export function stageGoal(match) {
  const random = mulberry32(90210);
  resetForKickoff(match, 'home');
  match.phase = 'goal';
  match.phaseTime = 0.5;
  match.bannerTime = 0.5;
  match.clock = 67.2; // 50:24 on the match clock
  match.score = { home: 2, away: 1 };
  match.goalScorer = 'home';
  match.goalMessage = 'HARBOUR LIGHTS SCORE!';
  match.banner = 'GOAL!';
  match.crowdExcitement = 1;
  scatterPlayers(match, random, 300);
  match.ball.owner = null;
  match.ball.x = PITCH.x + PITCH.width + 14;
  match.ball.y = goalMouthTop() + GOAL_MOUTH * 0.4;
  match.ball.z = 26;
  match.ball.vx = 320;
  match.ball.vy = -40;
  const scorer = match.players.find((player) => player.id === 'home-4');
  if (scorer) {
    scorer.x = PITCH.x + PITCH.width - 170;
    scorer.y = goalMouthTop() + 30;
    scorer.facing = 1;
  }
  const keeper = match.players.find((player) => player.id === 'away-0');
  if (keeper) {
    keeper.x = PITCH.x + PITCH.width - 60;
    keeper.y = pitchCenterY() + 90;
  }
}

/** Full time: the whistle has gone, Harbor Lights ahead by one. */
export function stageFullTime(match) {
  const random = mulberry32(777);
  resetForKickoff(match, 'home');
  match.phase = 'fulltime';
  match.phaseTime = 1;
  match.clock = match.matchLength;
  match.score = { home: 2, away: 1 };
  match.shots = { home: 9, away: 6 };
  match.winner = 'home';
  scatterPlayers(match, random, 320);
  match.ball.owner = null;
  match.ball.x = pitchCenterX() + 120;
  match.ball.y = pitchCenterY() - 60;
  match.crowdExcitement = 0.55;
}

/** Pick a scene by the ?shot= query: start | play | goal | end. */
export function stageShot(match, scene) {
  if (scene === 'play') stageLivePlay(match);
  else if (scene === 'goal') stageGoal(match);
  else if (scene === 'end') stageFullTime(match);
  else stageKickoff(match);
}
