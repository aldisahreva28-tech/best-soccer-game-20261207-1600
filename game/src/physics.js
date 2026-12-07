// Harbor Lights Soccer — physics: the ball, the players, tackles, goals and
// restarts. The ball has a height (z) so a shot can rise over a defender and
// drop back to the grass; everything else lives on the pitch plane.

import {
  BALL,
  GOAL_DEPTH,
  GOAL_MOUTH,
  PITCH,
  PLAYER_RADIUS,
  SPEEDS,
  STAMINA,
  TEAMS,
} from './config.js';
import {
  goalLine,
  goalMouthBottom,
  goalMouthTop,
  goalkeeperOf,
  pitchCenterX,
  pitchCenterY,
  resetForKickoff,
  teamOf,
} from './state.js';

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Steer a player toward a point at up to `speed`, with smooth acceleration. */
export function movePlayerToward(player, targetX, targetY, dt, speed, sprinting = false) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    player.sprinting = false;
    return;
  }
  const wantX = (dx / dist) * speed;
  const wantY = (dy / dist) * speed;
  const accel = 1400;
  player.vx += clamp(wantX - player.vx, -accel * dt, accel * dt);
  player.vy += clamp(wantY - player.vy, -accel * dt, accel * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = clamp(player.x, PITCH.x - GOAL_DEPTH - 4, PITCH.x + PITCH.width + GOAL_DEPTH + 4);
  player.y = clamp(player.y, PITCH.y - 6, PITCH.y + PITCH.height + 6);
  if (Math.abs(player.vx) > 4) player.facing = player.vx > 0 ? 1 : -1;
  player.sprinting = sprinting && dist > 8;
}

export function playerTopSpeed(player) {
  let speed = player.role === 'GK' ? SPEEDS.keeper : SPEEDS.walk;
  if (player.hasBall) speed = Math.min(speed, SPEEDS.dribble);
  if (player.sprinting && player.stamina > 0) speed = SPEEDS.sprint;
  if (player.stamina < STAMINA.tiredBelow) speed *= 0.82;
  return speed;
}

/** Drain stamina while sprinting, recover it otherwise. */
export function updateStamina(player, dt) {
  if (player.sprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
  } else {
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * dt);
  }
  if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
}

/** The dribbled ball rides a step ahead of its carrier, in the direction faced. */
export function dribbleBall(match) {
  const ball = match.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  ball.x = carrier.x + carrier.facing * BALL.dribbleGap;
  ball.y = carrier.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
}

/** Launch the ball from `kicker` toward a point, with an optional rise. */
export function kickBall(match, kicker, targetX, targetY, speed, rise = 0) {
  const ball = match.ball;
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  kicker.hasBall = false;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = rise;
  ball.lastTouch = kicker.team;
  kicker.kickCooldown = 0.35;
}

/** Pass to the teammate best placed in the direction of (targetX, targetY). */
export function passBall(match, passer, targetX, targetY) {
  if (passer.kickCooldown > 0) return false;
  const mates = teamOf(match, passer.team).filter(
    (player) => player !== passer && player.role !== 'GK',
  );
  if (mates.length === 0) return false;
  const aimX = targetX - passer.x;
  const aimY = targetY - passer.y;
  const aimLen = Math.hypot(aimX, aimY) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const mx = mate.x - passer.x;
    const my = mate.y - passer.y;
    const len = Math.hypot(mx, my) || 1;
    const alignment = (mx * aimX + my * aimY) / (len * aimLen);
    const score = alignment * 2 - len / 700;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return false;
  // Lead the receiver so the pass arrives at their feet while they run.
  const lead = 0.28;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const dist = distance(passer.x, passer.y, tx, ty);
  const speed = Math.min(BALL.passSpeed + dist * 0.55, 760);
  kickBall(match, passer, tx, ty, speed, 0);
  return true;
}

/** Shoot at the goal the kicker is attacking; hold longer for a harder, higher shot. */
export function shootBall(match, shooter, charge) {
  if (shooter.kickCooldown > 0) return false;
  const power = clamp(charge, 0, 1);
  const goal = goalLine(shooter.team === 'home' ? 'away' : 'home');
  const aimY = pitchCenterY() + (shooter.y - pitchCenterY()) * 0.32;
  const targetX = goal.x + goal.direction * 30;
  const speed = BALL.shotMin + (BALL.shotMax - BALL.shotMin) * power;
  const rise = 60 + power * 190;
  match.shots[shooter.team] += 1;
  kickBall(match, shooter, targetX, aimY, speed, rise);
  return true;
}

/** A defender lunges at the carrier: a clean win pops the ball loose. */
export function tryTackle(match, tackler) {
  if (tackler.tackleCooldown > 0) return;
  const ball = match.ball;
  if (!ball.owner || ball.owner.team === tackler.team) return;
  const carrier = ball.owner;
  if (distance(tackler.x, tackler.y, carrier.x, carrier.y) > PLAYER_RADIUS * 2 + 10) return;
  tackler.tackleCooldown = 0.9;
  carrier.hasBall = false;
  ball.owner = null;
  const away = Math.atan2(ball.y - tackler.y, ball.x - tackler.x);
  ball.vx = Math.cos(away) * 260;
  ball.vy = Math.sin(away) * 260;
  ball.vz = 90;
  ball.lastTouch = tackler.team;
}

/** Step the free ball: roll, rise and fall, bounce off the frame of the goal. */
export function stepBall(match, dt) {
  const ball = match.ball;
  if (ball.owner) {
    dribbleBall(match);
    return;
  }
  const drag = ball.z > 2 ? BALL.airFriction : BALL.friction;
  const keep = Math.pow(drag, dt * 60);
  ball.vx *= keep;
  ball.vy *= keep;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  // The posts: a ball hitting the frame of either goal bounces back.
  for (const teamKey of ['home', 'away']) {
    const line = goalLine(teamKey);
    const postTop = { x: line.x, y: goalMouthTop() };
    const postBottom = { x: line.x, y: goalMouthBottom() };
    for (const post of [postTop, postBottom]) {
      if (ball.z < 30 && distance(ball.x, ball.y, post.x, post.y) < ball.radius + 6) {
        const nx = ball.x - post.x;
        const ny = ball.y - post.y;
        const len = Math.hypot(nx, ny) || 1;
        const dot = (ball.vx * nx + ball.vy * ny) / len;
        if (dot < 0) {
          ball.vx -= 2 * dot * (nx / len);
          ball.vy -= 2 * dot * (ny / len);
          ball.vx *= 0.7;
          ball.vy *= 0.7;
        }
      }
    }
  }
  // The touchlines: the ball stays in play off the sides, the game keeps flowing.
  if (ball.y < PITCH.y + ball.radius && ball.vy < 0) {
    ball.y = PITCH.y + ball.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.height - ball.radius && ball.vy > 0) {
    ball.y = PITCH.y + PITCH.height - ball.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
}

/** A player running into a slow free ball traps it and starts dribbling. */
export function checkBallPickup(match) {
  const ball = match.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 640 && ball.z < 40) return; // too hot to trap; it may still be intercepted below
  for (const player of match.players) {
    if (player.kickCooldown > 0) continue;
    const reach = player.radius + ball.radius + (player.role === 'GK' ? 8 : 2);
    if (distance(player.x, player.y, ball.x, ball.y) < reach && ball.z < 46) {
      ball.owner = player;
      player.hasBall = true;
      ball.lastTouch = player.team;
      return;
    }
  }
}

/** A fast ball flying past a defender can be cut out and trapped. */
export function checkInterception(match) {
  const ball = match.ball;
  if (ball.owner) return;
  if (Math.hypot(ball.vx, ball.vy) < 300) return;
  for (const player of match.players) {
    if (player.team === ball.lastTouch) continue;
    if (distance(player.x, player.y, ball.x, ball.y) < player.radius + ball.radius + 4 && ball.z < 40) {
      ball.owner = player;
      player.hasBall = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      ball.lastTouch = player.team;
      return;
    }
  }
}

/**
 * Has the ball crossed a goal line inside the mouth? Returns the scoring team,
 * or null. A ball behind the line outside the mouth is a goal kick.
 */
export function checkGoalOrDeadBall(match) {
  const ball = match.ball;
  if (ball.owner) return null;
  const leftLine = PITCH.x;
  const rightLine = PITCH.x + PITCH.width;
  const inMouth = ball.y > goalMouthTop() && ball.y < goalMouthBottom();
  if (ball.x < leftLine - 4) {
    if (inMouth && ball.z < 60) return 'away';
    return 'deadball-left';
  }
  if (ball.x > rightLine + 4) {
    if (inMouth && ball.z < 60) return 'home';
    return 'deadball-right';
  }
  return null;
}

/** Celebrate a goal, then set up the other team's kickoff. */
export function awardGoal(match, scoringTeam) {
  match.score[scoringTeam] += 1;
  match.goalScorer = scoringTeam;
  match.goalMessage = scoringTeam === 'home' ? 'HARBOUR LIGHTS SCORE!' : 'EMBER ROVERS SCORE!';
  match.phase = 'goal';
  match.phaseTime = 0;
  match.banner = 'GOAL!';
  match.bannerTime = 0;
  match.crowdExcitement = 1;
  match.ball.owner = null;
}

/** A ball that left the pitch behind a goal becomes a goal kick for the defence. */
export function awardGoalKick(match, side) {
  const defending = side === 'deadball-left' ? 'home' : 'away';
  const keeper = goalkeeperOf(match, defending);
  const kickX = defending === 'home' ? PITCH.x + 150 : PITCH.x + PITCH.width - 150;
  match.ball.x = kickX;
  match.ball.y = pitchCenterY();
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  if (keeper) {
    keeper.x = kickX;
    keeper.y = pitchCenterY();
    keeper.hasBall = true;
    match.ball.owner = keeper;
    match.lastOwnerId = keeper.id;
  }
  match.ball.lastTouch = defending;
  match.phase = 'deadball';
  match.phaseTime = 0;
  match.deadBall = { kind: 'goalkick', x: kickX, y: pitchCenterY(), team: defending };
  match.message = 'GOAL KICK';
  match.messageTime = 0;
  match.controlledId = 'home-3'; // the human always drives Harbor Lights
}

/** After a goal, the conceding team kicks off from the centre spot. */
export function resumeAfterGoal(match) {
  const conceding = match.goalScorer === 'home' ? 'away' : 'home';
  resetForKickoff(match, conceding);
}

/** Keep the ball inside the goal net's depth once it has crossed the line. */
export function keepBallInNet(match) {
  const ball = match.ball;
  const leftBound = PITCH.x - GOAL_DEPTH - ball.radius;
  const rightBound = PITCH.x + PITCH.width + GOAL_DEPTH + ball.radius;
  if (ball.x < leftBound) ball.x = leftBound;
  if (ball.x > rightBound) ball.x = rightBound;
}

/** The nearest outfield player to the ball, for auto-switching control. */
export function nearestOutfieldPlayer(match, teamKey) {
  const ball = match.ball;
  let best = null;
  let bestDist = Infinity;
  for (const player of teamOf(match, teamKey)) {
    if (player.role === 'GK') continue;
    const d = distance(player.x, player.y, ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

export { pitchCenterX, pitchCenterY, TEAMS };
