// Harbor Lights Soccer — the other twenty-two boots: teammates hold their shape,
// press the carrier, make runs, and the keepers guard their lines. The human
// controls one Harbor Lights outfielder; everyone else thinks for themselves.

import { PITCH, SPEEDS, TEAMS } from './config.js';
import {
  goalLine,
  pitchCenterX,
  pitchCenterY,
  teamOf,
} from './state.js';
import {
  clamp,
  distance,
  movePlayerToward,
  nearestOutfieldPlayer,
  passBall,
  playerTopSpeed,
  shootBall,
  tryTackle,
  updateStamina,
} from './physics.js';

/** Where a player stands when their team has the ball, shifted toward the attack. */
function attackingSpot(player, match) {
  const team = TEAMS[player.team];
  const push = 0.16;
  const fx = clamp(player.homeX / PITCH.width, 0, 1);
  const shifted = team.attackDirection === 1 ? fx + push : fx - push;
  const x = PITCH.x + clamp(shifted, 0.08, 0.92) * PITCH.width;
  const laneY = player.homeY + (match.ball.y - pitchCenterY()) * 0.18;
  return { x, y: clamp(laneY, PITCH.y + 30, PITCH.y + PITCH.height - 30) };
}

/** Where a player stands when the other team has the ball: goal-side of the play. */
function defendingSpot(player, match) {
  const team = TEAMS[player.team];
  const ownGoal = goalLine(player.team);
  const between = 0.55;
  const x = player.homeX + (match.ball.x - player.homeX) * 0.3;
  const goalSide = ownGoal.x + (match.ball.x - ownGoal.x) * between;
  const spotX = team.attackDirection === 1 ? Math.min(x, goalSide) : Math.max(x, goalSide);
  const y = clamp(
    player.homeY + (match.ball.y - player.homeY) * 0.35,
    PITCH.y + 30,
    PITCH.y + PITCH.height - 30,
  );
  return { x: clamp(spotX, PITCH.x + 24, PITCH.x + PITCH.width - 24), y };
}

/** The keeper shuffles along the line, tracking the ball, and rushes a close shot. */
function keeperThink(match, keeper, dt) {
  const ball = match.ball;
  const ownGoal = goalLine(keeper.team);
  const ballThreat = distance(ball.x, ball.y, ownGoal.x, pitchCenterY());
  const ballComingIn =
    (keeper.team === 'home' && ball.vx < -160) || (keeper.team === 'away' && ball.vx > 160);
  if (!ball.owner && ballThreat < 260 && ballComingIn) {
    // Dive for it: meet the ball where it will cross the line.
    const t = clamp((ownGoal.x - ball.x) / (ball.vx || 1), 0, 1.2);
    const meetY = clamp(ball.y + ball.vy * t, PITCH.y + 20, PITCH.y + PITCH.height - 20);
    const meetX = keeper.team === 'home' ? PITCH.x + 34 : PITCH.x + PITCH.width - 34;
    movePlayerToward(keeper, meetX, meetY, dt, SPEEDS.keeper * 1.15);
    return;
  }
  if (!ball.owner && ballThreat < 300) {
    const meetX = keeper.team === 'home' ? PITCH.x + 46 : PITCH.x + PITCH.width - 46;
    movePlayerToward(keeper, meetX, ball.y, dt, SPEEDS.keeper);
    return;
  }
  // Hold the line, a step off it, level with the ball.
  const lineX = keeper.team === 'home' ? PITCH.x + 34 : PITCH.x + PITCH.width - 34;
  const trackY = clamp(
    pitchCenterY() + (ball.y - pitchCenterY()) * 0.42,
    pitchCenterY() - 90,
    pitchCenterY() + 90,
  );
  movePlayerToward(keeper, lineX, trackY, dt, SPEEDS.keeper * 0.7);
}

/** An outfielder with the ball: dribble up the pitch, pass when pressed, shoot in range. */
function carrierThink(match, carrier, dt) {
  const team = TEAMS[carrier.team];
  const goal = goalLine(carrier.team === 'home' ? 'away' : 'home');
  const goalDist = distance(carrier.x, carrier.y, goal.x, pitchCenterY());
  const nearestFoe = nearestFoeDistance(match, carrier);
  if (goalDist < 330 && carrier.kickCooldown <= 0) {
    shootBall(match, carrier, clamp(1 - goalDist / 420, 0.35, 1));
    return;
  }
  if (nearestFoe < 46 && carrier.kickCooldown <= 0 && Math.random() < 0.6) {
    const mates = teamOf(match, carrier.team).filter((p) => p !== carrier && p.role !== 'GK');
    const ahead = mates.filter(
      (mate) => (mate.x - carrier.x) * team.attackDirection > 30,
    );
    const target = ahead.length > 0 ? ahead[0] : mates[0];
    if (target) {
      passBall(match, carrier, target.x, target.y);
      return;
    }
  }
  // Carry it forward, drifting toward the open half of the pitch.
  const forwardX = carrier.x + team.attackDirection * 190;
  const openY = carrier.y < pitchCenterY() ? carrier.y + 90 : carrier.y - 90;
  const targetY = nearestFoe < 90 ? openY : carrier.y;
  movePlayerToward(carrier, forwardX, clamp(targetY, PITCH.y + 40, PITCH.y + PITCH.height - 40), dt, playerTopSpeed(carrier));
}

function nearestFoeDistance(match, player) {
  let best = Infinity;
  for (const foe of match.players) {
    if (foe.team === player.team) continue;
    best = Math.min(best, distance(player.x, player.y, foe.x, foe.y));
  }
  return best;
}

function nearestFoe(match, player) {
  let best = null;
  let bestDist = Infinity;
  for (const foe of match.players) {
    if (foe.team === player.team) continue;
    const d = distance(player.x, player.y, foe.x, foe.y);
    if (d < bestDist) {
      bestDist = d;
      best = foe;
    }
  }
  return best;
}

/** One AI brain tick for every player the human is not driving. */
export function updateAI(match, dt) {
  const ball = match.ball;

  for (const player of match.players) {
    if (player.id === match.controlledId) continue;
    updateStamina(player, dt);
    if (player.role === 'GK') {
      keeperThink(match, player, dt);
      continue;
    }
    if (ball.owner === player) {
      carrierThink(match, player, dt);
      continue;
    }
    // Re-read possession per player: the carrier may have just passed or shot,
    // and a stale "someone has it" would read .team off a freed ball.
    const hasPossession = ball.owner !== null;
    const myTeamHasIt = hasPossession && ball.owner.team === player.team;
    if (!hasPossession) {
      // Loose ball: the closest outfielder of each side chases it.
      const chaser = nearestOutfieldPlayer(match, player.team);
      if (chaser === player) {
        movePlayerToward(player, ball.x, ball.y, dt, playerTopSpeed(player), true);
        continue;
      }
      const spot = defendingSpot(player, match);
      movePlayerToward(player, spot.x, spot.y, dt, playerTopSpeed(player) * 0.85);
      continue;
    }
    if (myTeamHasIt) {
      // Support the carrier: spread out, offer a lane, stay onside of the play.
      if (player.role === 'FW' || player.role === 'MF') {
        const spot = attackingSpot(player, match);
        // Drift into space away from the nearest marker.
        const marker = nearestFoe(match, player);
        let tx = spot.x;
        let ty = spot.y;
        if (marker && distance(player.x, player.y, marker.x, marker.y) < 70) {
          tx += player.x < pitchCenterX() ? -40 : 40;
          ty += player.y < pitchCenterY() ? -50 : 50;
        }
        movePlayerToward(player, clamp(tx, PITCH.x + 30, PITCH.x + PITCH.width - 30), clamp(ty, PITCH.y + 30, PITCH.y + PITCH.height - 30), dt, playerTopSpeed(player) * 0.8);
      } else {
        const spot = defendingSpot(player, match);
        movePlayerToward(player, spot.x, spot.y, dt, playerTopSpeed(player) * 0.75);
      }
      continue;
    }
    // Defending: the closest presses the carrier, the rest fall goal-side.
    const presser = nearestOutfieldPlayer(match, player.team);
    if (presser === player) {
      const carrier = ball.owner;
      movePlayerToward(player, carrier.x, carrier.y, dt, playerTopSpeed(player), true);
      tryTackle(match, player);
    } else {
      const spot = defendingSpot(player, match);
      movePlayerToward(player, spot.x, spot.y, dt, playerTopSpeed(player) * 0.85);
    }
  }
}
