// Harbor Lights Soccer — every pixel: the stands and the crowd, the striped
// harbourside pitch with its marked areas, the goals, the players and the ball,
// the scoreboard and clock, and the title, goal and full-time screens.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GOAL_DEPTH,
  GOAL_MOUTH,
  PITCH,
  PLAYER_RADIUS,
  TEAMS,
} from './config.js';
import {
  clockText,
  controlledPlayer,
  goalMouthBottom,
  goalMouthTop,
  halfText,
  pitchCenterX,
  pitchCenterY,
} from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, match, time) {
  ctx.fillStyle = '#12333d';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Floodlight glow at the corners.
  for (const [fx, fy] of [[40, 30], [1240, 30], [40, 770], [1240, 770]]) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 130);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.28)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 130, fy - 130, 260, 260);
  }
  // The crowd, bouncing when the harbour roars.
  const excitement = match.crowdExcitement;
  for (const fan of match.crowd) {
    const bounce = excitement > 0.02 ? Math.abs(Math.sin(time * 9 + fan.phase)) * 7 * excitement : 0;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hoardings around the pitch.
  ctx.fillStyle = '#0e9aa7';
  ctx.fillRect(PITCH.x - 14, PITCH.y - 12, PITCH.width + 28, 8);
  ctx.fillRect(PITCH.x - 14, PITCH.y + PITCH.height + 4, PITCH.width + 28, 8);
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HARBOR LIGHTS  •  PORT MERIDIAN  •  MAKE.FUN CUP', pitchCenterX(), PITCH.y - 8);
}

function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  // Mowing stripes.
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (width / 10) * i, y, width / 10, height);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(pitchCenterX(), y);
  ctx.lineTo(pitchCenterX(), y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitchCenterX(), pitchCenterY(), 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(pitchCenterX(), pitchCenterY(), 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots and arcs, both ends.
  for (const side of [1, -1]) {
    const edge = side === 1 ? x : x + width;
    const boxW = 150;
    const boxH = 330;
    const sixW = 62;
    const sixH = 190;
    ctx.strokeRect(
      side === 1 ? edge : edge - boxW,
      pitchCenterY() - boxH / 2,
      boxW,
      boxH,
    );
    ctx.strokeRect(
      side === 1 ? edge : edge - sixW,
      pitchCenterY() - sixH / 2,
      sixW,
      sixH,
    );
    const spotX = side === 1 ? edge + 108 : edge - 108;
    ctx.beginPath();
    ctx.arc(spotX, pitchCenterY(), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, pitchCenterY(), 62, side === 1 ? -Math.PI / 3 : Math.PI * (2 / 3), side === 1 ? Math.PI / 3 : Math.PI * (4 / 3));
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, start] of [
    [x, y, 0],
    [x + width, y, Math.PI / 2],
    [x + width, y + height, Math.PI],
    [x, y + height, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, teamKey) {
  const isHome = teamKey === 'home';
  const lineX = isHome ? PITCH.x : PITCH.x + PITCH.width;
  const top = goalMouthTop();
  const depth = isHome ? -GOAL_DEPTH : GOAL_DEPTH;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(Math.min(lineX, lineX + depth), top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = '#f2f7f7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lineX + depth, top);
  ctx.lineTo(lineX + depth, top + GOAL_MOUTH);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 1; i < 6; i += 1) {
    const gy = top + (GOAL_MOUTH / 6) * i;
    ctx.beginPath();
    ctx.moveTo(lineX, gy);
    ctx.lineTo(lineX + depth, gy);
    ctx.stroke();
  }
  for (let i = 1; i < 3; i += 1) {
    const gx = lineX + (depth / 3) * i;
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, top + GOAL_MOUTH);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  for (const py of [top, top + GOAL_MOUTH]) {
    ctx.beginPath();
    ctx.arc(lineX, py, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, match, player, time) {
  const team = TEAMS[player.team];
  const isControlled = match.controlledId === player.id;
  const hasBall = match.ball.owner === player;
  // Control ring and stamina arc under the driven player.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + (player.stamina / 100) * Math.PI * 2);
    ctx.stroke();
  }
  // Shadow, then the kit: a circle, a shirt band and the number.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = hasBall ? 0 : Math.sin(time * 6 + player.id.charCodeAt(5)) * 0.8;
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, PLAYER_RADIUS - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + bob + 0.5);
  if (player.role === 'GK') {
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('GK', player.x, player.y + bob - PLAYER_RADIUS - 9);
  }
}

function drawBall(ctx, match, time) {
  const ball = match.ball;
  // The shadow stays on the grass; the ball itself rises with z.
  const shadowScale = Math.max(0.45, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const spin = time * 4 + ball.x * 0.02;
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2733';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(spin) * 3, by + Math.sin(spin) * 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - Math.cos(spin + 1.1) * 4.5, by - Math.sin(spin + 1.1) * 4.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // A travelling ball leaves a short motion trail.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x, by);
    ctx.lineTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, match) {
  const cx = CANVAS_WIDTH / 2;
  ctx.fillStyle = 'rgba(10, 26, 33, 0.92)';
  roundRect(ctx, cx - 250, 14, 500, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0e9aa7';
  ctx.fillRect(cx - 246, 18, 10, 44);
  ctx.fillStyle = '#e07830';
  ctx.fillRect(cx + 236, 18, 10, 44);
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('HAR', cx - 168, 40);
  ctx.fillText('EMB', cx + 168, 40);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score.home}  –  ${match.score.away}`, cx, 41);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(clockText(match), cx - 88, 40);
  ctx.fillStyle = '#9db8c0';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(halfText(match), cx + 88, 40);
  // Shots on the night, bottom-right, on its own dark chip.
  ctx.fillStyle = 'rgba(10, 26, 33, 0.8)';
  roundRect(ctx, CANVAS_WIDTH - 264, CANVAS_HEIGHT - 40, 250, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#c8d8dc';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Shots  HAR ${match.shots.home} · EMB ${match.shots.away}`, CANVAS_WIDTH - 26, CANVAS_HEIGHT - 27);
}

function drawCenterMessage(ctx, match) {
  if (match.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(10, 26, 33, 0.75)';
    roundRect(ctx, pitchCenterX() - 190, pitchCenterY() - 150, 380, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.kickoffTeam === 'home' ? 'HARBOUR LIGHTS KICK OFF' : 'EMBER ROVERS KICK OFF', pitchCenterX(), pitchCenterY() - 127);
  }
  if (match.message && match.messageTime < 1.6) {
    ctx.fillStyle = 'rgba(10, 26, 33, 0.75)';
    roundRect(ctx, pitchCenterX() - 130, 78, 260, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f2f7f7';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.message, pitchCenterX(), 96);
  }
  if (match.phase === 'goal' && match.bannerTime < 2.4) {
    const pop = match.bannerTime < 0.25 ? 0.7 + (match.bannerTime / 0.25) * 0.3 : 1;
    ctx.save();
    ctx.translate(pitchCenterX(), pitchCenterY() - 40);
    ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(10, 26, 33, 0.82)';
    roundRect(ctx, -230, -52, 460, 104, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOAL!', 0, -6);
    ctx.fillStyle = '#f2f7f7';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(match.goalMessage, 0, 30);
    ctx.restore();
  }
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(8, 22, 29, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PORT MERIDIAN  •  THE MAKE.FUN CUP', CANVAS_WIDTH / 2, 168);
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('HARBOR LIGHTS', CANVAS_WIDTH / 2, 258);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#9db8c0';
  ctx.fillText('—  SOCCER  —', CANVAS_WIDTH / 2, 322);
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Harbor Lights  vs  Ember Rovers', CANVAS_WIDTH / 2, 396);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#c8d8dc';
  ctx.fillText('Five-a-side on the harbourside pitch. First to the final whistle wins the night.', CANVAS_WIDTH / 2, 440);
  ctx.fillStyle = '#0e9aa7';
  roundRect(ctx, CANVAS_WIDTH / 2 - 260, 492, 520, 118, 12);
  ctx.fill();
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move     Space — shoot (hold to charge)', CANVAS_WIDTH / 2, 520);
  ctx.fillText('X or click — pass     Shift — sprint     Tab — switch player', CANVAS_WIDTH / 2, 548);
  ctx.fillText('R — restart     A pass travels, a shot rises, the crowd remembers.', CANVAS_WIDTH / 2, 576);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER to kick off', CANVAS_WIDTH / 2, 668);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(8, 22, 29, 0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const homeWon = match.score.home > match.score.away;
  const drawn = match.score.home === match.score.away;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = '#f2f7f7';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`Harbor Lights ${match.score.home} – ${match.score.away} Ember Rovers`, CANVAS_WIDTH / 2, 310);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = drawn ? '#c8d8dc' : homeWon ? '#0e9aa7' : '#e07830';
  ctx.fillText(
    drawn
      ? 'Honours even under the floodlights.'
      : homeWon
        ? 'The harbour roars — Harbor Lights take the night!'
        : 'Ember Rovers steal it at Port Meridian.',
    CANVAS_WIDTH / 2,
    372,
  );
  ctx.fillStyle = '#c8d8dc';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Shots on the night — Harbor Lights ${match.shots.home}, Ember Rovers ${match.shots.away}`, CANVAS_WIDTH / 2, 424);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R to play it again', CANVAS_WIDTH / 2, 500);
}

/** Draw one frame of the match, whatever phase it is in. */
export function drawGame(ctx, match, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawStands(ctx, match, time);
  drawPitch(ctx);
  drawGoal(ctx, 'home');
  drawGoal(ctx, 'away');
  for (const player of match.players) drawPlayer(ctx, match, player, time);
  drawBall(ctx, match, time);
  drawScoreboard(ctx, match);
  drawCenterMessage(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
  // The driven player's name, bottom-left, so the human always knows who they are.
  const driven = controlledPlayer(match);
  if (driven && match.phase !== 'title') {
    ctx.fillStyle = 'rgba(10, 26, 33, 0.8)';
    roundRect(ctx, 14, CANVAS_HEIGHT - 40, 250, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`YOU: #${driven.number} ${TEAMS[driven.team].short} · ${driven.role}`, 26, CANVAS_HEIGHT - 27);
  }
}
