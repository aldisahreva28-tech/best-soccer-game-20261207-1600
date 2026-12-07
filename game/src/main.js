// Harbor Lights Soccer — boot and the one loop.
// Title, kickoff, play, goal and full time; the human drives one Harbor Lights
// outfielder while the other nine think for themselves. ?shot=start|play|goal|end
// stages a frozen scene for screenshots instead of starting the match.

import { CANVAS_HEIGHT, CANVAS_WIDTH, PITCH } from './config.js';
import { updateAI } from './ai.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import {
  awardGoal,
  awardGoalKick,
  checkBallPickup,
  checkGoalOrDeadBall,
  checkInterception,
  clamp,
  distance,
  keepBallInNet,
  nearestOutfieldPlayer,
  passBall,
  playerTopSpeed,
  resumeAfterGoal,
  shootBall,
  stepBall,
  tryTackle,
  updateStamina,
} from './physics.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import {
  controlledPlayer,
  createMatch,
  resetForKickoff,
  teamOf,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const input = new Input(canvas);
const sounds = new SoundBank();
const match = createMatch();
// A handle for play-testing in the browser console; the game never reads it.
window.__harborMatch = match;

const params = new URLSearchParams(window.location.search);
const shotScene = params.get('shot');
let shotMode = false;
if (shotScene) {
  shotMode = true;
  stageShot(match, shotScene);
  drawGame(ctx, match, 1.2);
  window.__shotReady = true;
}

let lastTime = performance.now();
let time = 0;

function switchToNearestTeammate() {
  const current = controlledPlayer(match);
  const ball = match.ball;
  const mates = teamOf(match, 'home').filter(
    (player) => player.role !== 'GK' && player !== current,
  );
  let best = null;
  let bestDist = Infinity;
  for (const mate of mates) {
    const d = distance(mate.x, mate.y, ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = mate;
    }
  }
  if (best) {
    match.controlledId = best.id;
    sounds.click();
  }
}

/** Drive the controlled player from the keyboard and the mouse. */
function driveControlledPlayer(dt) {
  const player = controlledPlayer(match);
  if (!player) return;
  updateStamina(player, dt);
  const direction = input.moveDirection();
  const sprint = input.sprinting() && player.stamina > 0;
  if (direction) {
    const speed = playerTopSpeed(player);
    const wantX = direction.x * speed;
    const wantY = direction.y * speed;
    const accel = 1500;
    player.vx += clamp(wantX - player.vx, -accel * dt, accel * dt);
    player.vy += clamp(wantY - player.vy, -accel * dt, accel * dt);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = clamp(player.x, PITCH.x - 30, PITCH.x + PITCH.width + 30);
    player.y = clamp(player.y, PITCH.y - 6, PITCH.y + PITCH.height + 6);
    if (Math.abs(player.vx) > 4) player.facing = player.vx > 0 ? 1 : -1;
    player.sprinting = sprint;
  } else {
    player.vx *= 0.82;
    player.vy *= 0.82;
    player.sprinting = false;
  }

  const click = input.takeClick();
  if (click) {
    sounds.ensure();
    // Clicking a teammate switches to them; clicking the pitch passes there.
    const mate = teamOf(match, 'home').find(
      (player) => player.role !== 'GK' && distance(player.x, player.y, click.x, click.y) < 26,
    );
    if (mate && mate !== player) {
      match.controlledId = mate.id;
      sounds.click();
    } else if (match.ball.owner === player) {
      if (passBall(match, player, click.x, click.y)) sounds.kick();
    }
  }
  if (input.takePassKey() && match.ball.owner === player) {
    if (passBall(match, player, player.x + player.facing * 300, player.y)) sounds.kick();
  }
  const charge = input.takeShot();
  if (charge !== null && match.ball.owner === player) {
    if (shootBall(match, player, charge)) sounds.kick();
  }
  const tacklePressed = input.takeTackleKey();
  const switchPressed = input.takeSwitchKey();
  if (tacklePressed || switchPressed) {
    if (match.ball.owner && match.ball.owner.team !== 'home') {
      tryTackle(match, player);
    } else if (switchPressed) {
      switchToNearestTeammate();
    }
  }
  // Auto-switch: when the other side has the ball, control follows the nearest defender.
  if (match.ball.owner && match.ball.owner.team !== 'home') {
    const nearest = nearestOutfieldPlayer(match, 'home');
    if (nearest && nearest !== player && distance(nearest.x, nearest.y, match.ball.x, match.ball.y) < 120) {
      match.controlledId = nearest.id;
    }
  }
  if (match.ball.owner && match.ball.owner.team === 'home' && match.ball.owner.id !== match.lastOwnerId) {
    // A pass just landed with a teammate: take control of the receiver.
    match.controlledId = match.ball.owner.id;
  }
  match.lastOwnerId = match.ball.owner ? match.ball.owner.id : null;
}

function stepMatch(dt) {
  match.phaseTime += dt;
  if (match.messageTime < 10) match.messageTime += dt;
  if (match.bannerTime < 10) match.bannerTime += dt;
  match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.25);

  if (match.phase === 'title') {
    if (input.takeStartKey()) {
      sounds.ensure();
      sounds.whistle(1);
      resetForKickoff(match, 'home');
      input.takeClick(); // a click on the title screen is not a pass
    }
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.takeRestartKey()) {
      const fresh = createMatch(match.seed + 1);
      Object.assign(match, fresh);
      input.takeClick();
    }
    return;
  }
  if (match.phase === 'kickoff') {
    if (match.phaseTime > 0.9) {
      match.phase = 'play';
      match.phaseTime = 0;
    }
    return;
  }
  if (match.phase === 'goal') {
    stepBall(match, dt);
    keepBallInNet(match);
    if (match.phaseTime > 2.6) resumeAfterGoal(match);
    return;
  }
  if (match.phase === 'deadball') {
    if (match.phaseTime > 0.9) {
      match.phase = 'play';
      match.phaseTime = 0;
      match.deadBall = null;
    }
    return;
  }

  // Play: the clock runs, the players think, the ball flies.
  match.clock += dt;
  if (match.clock >= match.matchLength) {
    match.clock = match.matchLength;
    match.phase = 'fulltime';
    match.phaseTime = 0;
    match.winner =
      match.score.home === match.score.away ? null : match.score.home > match.score.away ? 'home' : 'away';
    match.ball.owner = null;
    sounds.whistle(3);
    return;
  }
  input.update(dt);
  driveControlledPlayer(dt);
  updateAI(match, dt);
  stepBall(match, dt);
  checkBallPickup(match);
  checkInterception(match);
  const outcome = checkGoalOrDeadBall(match);
  if (outcome === 'home' || outcome === 'away') {
    awardGoal(match, outcome);
    sounds.cheer();
    sounds.whistle(1);
  } else if (outcome === 'deadball-left' || outcome === 'deadball-right') {
    awardGoalKick(match, outcome);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;
  if (!shotMode) {
    try {
      stepMatch(dt);
    } catch (err) {
      // One bad frame must never freeze the match: report it and keep playing.
      console.error('Harbor Lights Soccer: frame error, continuing', err);
    }
    input.clearPressed();
    drawGame(ctx, match, time);
  }
  requestAnimationFrame(frame);
}

if (!shotMode) requestAnimationFrame(frame);
