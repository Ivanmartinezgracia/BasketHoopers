const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = 900, H = 550;

const playerScoreEl = document.getElementById('playerScore');
const botScoreEl = document.getElementById('botScore');
const possessionEl = document.getElementById('possession');
const gameMsgEl = document.getElementById('gameMsg');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMsg = document.getElementById('overlayMsg');
const finalPts = document.getElementById('finalPts');
const botFinalPts = document.getElementById('botFinalPts');
const restartBtn = document.getElementById('restartBtn');

const GROUND_Y = 470;
const RIM_Y = 200;
const RIM_W = 44;
const RIM_CAP_R = 4;
const GRAVITY = 0.35;
const WIN_SCORE = 5;

const LEFT_HOOP_X = 180;
const LEFT_BACKBOARD_X = 140;
const RIGHT_HOOP_X = 720;
const RIGHT_BACKBOARD_X = 760;

let keys = {};
let mouseX = 0, mouseY = 0;
let game;

document.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
document.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) * (W / rect.width);
  mouseY = (e.clientY - rect.top) * (H / rect.height);
});

canvas.addEventListener('click', e => {
  if (game) game.onClick();
});

restartBtn.addEventListener('click', () => {
  overlay.classList.add('hidden');
  game = new Game();
});

function lerp(a, b, t) { return a + (b - a) * t; }
function dist(x1, y1, x2, y2) { return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2); }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

class Player {
  constructor(x, team) {
    this.x = x;
    this.y = GROUND_Y;
    this.w = 28;
    this.h = 50;
    this.vx = 0;
    this.vy = 0;
    this.team = team;
    this.hasBall = false;
    this.onGround = true;
    this.dir = 1;
    this.jumpCooldown = 0;
    this.blockCooldown = 0;
    this.armAngle = 0;
  }

  get headY() { return this.y - this.h + 6; }
  get headR() { return 10; }
  get handX() { return this.x + this.dir * 10; }
  get handY() { return this.y - this.h / 2 - 4; }

  update(dt) {
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
    this.blockCooldown = Math.max(0, this.blockCooldown - dt);

    this.x += this.vx;
    this.vy += GRAVITY;
    this.y += this.vy;

    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    this.x = clamp(this.x, 20, W - 20);
  }

  move(dir) {
    const speed = 4.5;
    this.vx = dir * speed;
    if (dir !== 0) this.dir = dir;
  }

  jump() {
    if (this.onGround) {
      this.vy = -12;
      this.onGround = false;
    }
  }

  draw(alpha) {
    const a = alpha || 1;
    ctx.save();
    ctx.globalAlpha = a;

    const color = this.team === 'player' ? '#4488ff' : '#ff4444';
    const dark = this.team === 'player' ? '#2266cc' : '#cc2222';

    ctx.shadowColor = color;
    ctx.shadowBlur = 8;

    ctx.fillStyle = color;
    ctx.fillRect(this.x - this.w / 2, this.y - this.h, this.w, this.h);

    ctx.shadowBlur = 2;
    ctx.fillStyle = dark;
    ctx.fillRect(this.x - this.w / 2 + 3, this.y - this.h + 3, this.w - 6, this.h - 6);

    ctx.shadowBlur = 0;

    const skin = '#e8b88a';
    ctx.fillStyle = skin;
    ctx.shadowBlur = 4;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(this.x, this.headY, this.headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(this.x - 3, this.headY - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.x + 3, this.headY - 1, 2, 0, Math.PI * 2);
    ctx.fill();

    if (this.hasBall) {
      ctx.fillStyle = '#ff8800';
      ctx.shadowColor = '#ff8800';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(this.handX, this.handY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#cc6600';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.handX, this.handY, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

class Ball {
  constructor() {
    this.x = 200;
    this.y = GROUND_Y - 10;
    this.vx = 0;
    this.vy = 0;
    this.r = 9;
    this.onGround = false;
    this.trail = [];
    this.prevX = this.x;
    this.prevY = this.y;
  }

  update(dt) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;

    if (this.y + this.r >= GROUND_Y) {
      this.y = GROUND_Y - this.r;
      this.vy *= -0.5;
      this.vx *= 0.85;
      if (Math.abs(this.vy) < 1) this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    this.x = clamp(this.x, this.r, W - this.r);

    this.vx *= 0.995;

    if (!this.onGround) {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 12) this.trail.shift();
    } else {
      this.trail = [];
    }
  }

  draw() {
    for (let i = 0; i < this.trail.length; i++) {
      const t = i / this.trail.length;
      const r = this.r * t * 0.5;
      ctx.fillStyle = `rgba(255,136,0,${t * 0.3})`;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ff8800';
    ctx.shadowColor = '#ff8800';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#884400';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#884400';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x - this.r * 0.7, this.y);
    ctx.lineTo(this.x + this.r * 0.7, this.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - this.r * 0.7);
    ctx.lineTo(this.x, this.y + this.r * 0.7);
    ctx.stroke();
  }
}

class Hoop {
  constructor(x, backboardX, side) {
    this.x = x;
    this.backboardX = backboardX;
    this.side = side;
    this.rimY = RIM_Y;
    this.rimW = RIM_W;
    this.netH = 40;
    this.swishTimer = 0;
  }

  get rimLeft() { return this.x - this.rimW / 2; }
  get rimRight() { return this.x + this.rimW / 2; }

  get connLeft() {
    return this.side === 'right' ? this.rimRight : this.backboardX + 2;
  }

  get connRight() {
    return this.side === 'right' ? this.backboardX - 2 : this.rimLeft;
  }

  draw() {
    const poleX = this.side === 'right' ? this.backboardX + 8 : this.backboardX - 8;

    ctx.fillStyle = '#666';
    ctx.fillRect(poleX - 3, this.rimY - 60, 6, GROUND_Y - this.rimY + 60);

    ctx.fillStyle = 'rgba(200,200,200,0.3)';
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 3;
    ctx.fillRect(this.backboardX - 2, this.rimY - 60, 4, 70);
    ctx.strokeRect(this.backboardX - 2, this.rimY - 60, 4, 70);

    ctx.strokeStyle = '#ff4400';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff4400';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(this.rimLeft, this.rimY);
    ctx.lineTo(this.rimRight, this.rimY);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff4400';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.rimRight, this.rimY, RIM_CAP_R, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4400';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.rimLeft, this.rimY, RIM_CAP_R, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4400';
    ctx.fill();

    ctx.fillStyle = '#888';
    ctx.shadowColor = '#888';
    ctx.shadowBlur = 4;
    ctx.fillRect(this.connLeft, this.rimY - 3, this.connRight - this.connLeft, 6);
    ctx.shadowBlur = 0;

    const swish = this.swishTimer > 0 ? 1 - this.swishTimer / 30 : 0;
    for (let i = 0; i < 6; i++) {
      const nx = this.rimLeft + (this.rimW / 6) * i + this.rimW / 12;
      ctx.strokeStyle = `rgba(255,255,255,${0.4 + swish * 0.4})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(nx, this.rimY);
      const sway = swish * Math.sin(Date.now() / 200 + i);
      ctx.quadraticCurveTo(nx + sway * 5, this.rimY + this.netH / 2, nx + sway * 8, this.rimY + this.netH);
      ctx.stroke();
    }
  }

  update() {
    if (this.swishTimer > 0) this.swishTimer--;
  }
}

class Game {
  constructor() {
    this.state = 'playing';
    this.playerScore = 0;
    this.botScore = 0;
    this.ballInAir = false;
    this.scoredTimer = 0;
    this.shotClock = 0;
    this.player = new Player(200, 'player');
    this.bot = new Player(600, 'bot');
    this.ball = new Ball();
    this.hoopLeft = new Hoop(LEFT_HOOP_X, LEFT_BACKBOARD_X, 'left');
    this.hoopRight = new Hoop(RIGHT_HOOP_X, RIGHT_BACKBOARD_X, 'right');
    this.possession = 'player';
    this.shootPower = 0;
    this.aimAngle = 0;
    this.showTrajectory = false;
    this.botTimer = 0;
    this.botState = 'defend';
    this.ballShooter = null;
    this.setPossession('player');
    this.scoredPlayer = null;
    this.botShootTimer = 0;
    this.botBlockTimer = 0;
    this.botStealCooldown = 0;
    this.particles = [];
    this.msgFade = 0;
  }

  setPossession(team) {
    this.possession = team;
    possessionEl.textContent = `POSESIÓN: ${team === 'player' ? 'TÚ' : 'BOT'}`;
    if (team === 'player') {
      this.player.hasBall = true;
      this.bot.hasBall = false;
      this.shotClock = 600;
      this.player.dir = 1;
    } else {
      this.player.hasBall = false;
      this.bot.hasBall = true;
      this.bot.dir = -1;
      this.botTimer = 0;
      this.botState = 'approach';
      this.botShootTimer = 60 + Math.random() * 60;
    }
  }

  onClick() {
    if (this.state !== 'playing') return;
    if (this.scoredTimer > 0) return;

    if (this.possession === 'player' && this.player.hasBall) {
      this.shoot(this.player, mouseX, mouseY);
    }
  }

  shoot(shooter, tx, ty) {
    const dx = tx - shooter.handX;
    const dy = ty - shooter.handY;
    const d = dist(shooter.handX, shooter.handY, tx, ty);

    let angle = Math.atan2(dy, dx);
    angle = clamp(angle, -1.4, -0.25);

    const power = clamp(d * 0.055, 7, 17);
    const vx = Math.cos(angle) * power;
    const vy = Math.sin(angle) * power;

    this.ball.x = shooter.handX;
    this.ball.y = shooter.handY;
    this.ball.vx = vx;
    this.ball.vy = vy;
    this.ball.prevX = this.ball.x;
    this.ball.prevY = this.ball.y;
    this.ballInAir = true;
    shooter.hasBall = false;
    this.ballShooter = shooter;
    this.ball.trail = [];
    this.possession = null;

    if (this.botState !== 'blocking') {
      this.botState = 'chase';
    }

    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 2;
      this.particles.push({
        x: this.ball.x, y: this.ball.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2,
        life: 20, maxLife: 20, color: '#ff8800', r: 2 + Math.random() * 2
      });
    }
  }

  drawTrajectory(fromX, fromY, toX, toY) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const d = dist(fromX, fromY, toX, toY);
    if (d < 20) return;

    let angle = Math.atan2(dy, dx);
    angle = clamp(angle, -1.4, -0.25);
    const power = clamp(d * 0.055, 7, 17);
    const vx = Math.cos(angle) * power;
    const vy = Math.sin(angle) * power;

    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(255,255,200,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);

    let px = fromX, py = fromY;
    let pvx = vx, pvy = vy;
    for (let t = 0; t < 60; t++) {
      px += pvx;
      pvx *= 0.995;
      pvy += GRAVITY;
      py += pvy;
      if (py > GROUND_Y) break;
      if (t % 3 === 0) {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,200,0.3)';
    for (let t = 0; t < 60; t += 4) {
      const tt = t;
      let px2 = fromX, py2 = fromY;
      let pvx2 = vx, pvy2 = vy;
      for (let i = 0; i < tt; i++) {
        px2 += pvx2;
        pvx2 *= 0.995;
        pvy2 += GRAVITY;
        py2 += pvy2;
      }
      if (py2 > GROUND_Y) break;
      ctx.beginPath();
      ctx.arc(px2, py2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  checkRimPhysics(hoop) {
    const b = this.ball;
    const rimLeft = hoop.rimLeft;
    const rimRight = hoop.rimRight;

    const caps = [
      { x: rimLeft, y: RIM_Y },
      { x: rimRight, y: RIM_Y }
    ];

    for (const cap of caps) {
      const d = dist(b.x, b.y, cap.x, cap.y);
      const minDist = b.r + RIM_CAP_R;
      if (d < minDist) {
        const angle = Math.atan2(b.y - cap.y, b.x - cap.x);
        const overlap = minDist - d;
        b.x += Math.cos(angle) * overlap;
        b.y += Math.sin(angle) * overlap;
        const speed = Math.max(Math.abs(b.vx) * 0.5, 1);
        const vertSpeed = Math.max(Math.abs(b.vy) * 0.4, 1);
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * vertSpeed;
        if (b.vy > -1 && b.y < RIM_Y) b.vy = -2;
        return true;
      }
    }

    const connLeft = hoop.connLeft;
    const connRight = hoop.connRight;
    if (b.y + b.r > RIM_Y - 4 && b.y - b.r < RIM_Y + 4 &&
        b.x + b.r > connLeft && b.x - b.r < connRight) {
      if (b.x < (connLeft + connRight) / 2) {
        b.x = connLeft - b.r;
        b.vx *= -0.6;
      } else {
        b.x = connRight + b.r;
        b.vx *= -0.6;
      }
      return true;
    }

    return false;
  }

  checkBackboardCollision(hoop) {
    const b = this.ball;
    const bbX = hoop.backboardX;

    if (hoop.side === 'right') {
      if (b.x + b.r > bbX && b.y > RIM_Y - 60 && b.y < RIM_Y + 10) {
        b.x = bbX - b.r;
        b.vx *= -0.6;
        return true;
      }
    } else {
      if (b.x - b.r < bbX + 2 && b.y > RIM_Y - 60 && b.y < RIM_Y + 10) {
        b.x = bbX + 2 + b.r;
        b.vx *= -0.6;
        return true;
      }
    }
    return false;
  }

  checkHoopCollision() {
    const b = this.ball;

    const hoops = [
      { hoop: this.hoopLeft, scorer: this.bot, side: 'left' },
      { hoop: this.hoopRight, scorer: this.player, side: 'right' }
    ];

    for (const { hoop, scorer: hoopOwner, side } of hoops) {
      const rimLeft = hoop.rimLeft;
      const rimRight = hoop.rimRight;
      const crossedRim = b.prevY <= RIM_Y && b.y > RIM_Y;

      if (crossedRim && b.x > rimLeft + 4 && b.x < rimRight - 4 && b.vy > 0) {
        if (hoopOwner === this.player) {
          this.playerScore++;
          playerScoreEl.textContent = this.playerScore;
          hoop.swishTimer = 30;
          this.msgFade = 40;
          gameMsgEl.textContent = '¡CANASTA! ¡+1!';
          this.spawnScoreParticles(RIGHT_HOOP_X, RIM_Y, '#4488ff');
          if (this.playerScore >= WIN_SCORE) {
            this.endGame('player');
            return;
          }
          this.scoredTimer = 40;
          this.scoredPlayer = this.player;
          this.player.hasBall = true;
          this.possession = 'player';
          this.ballInAir = false;
          this.ball.x = this.player.handX;
          this.ball.y = this.player.handY;
          this.ball.vx = 0;
          this.ball.vy = 0;
          possessionEl.textContent = 'POSESIÓN: TÚ';
        } else {
          this.botScore++;
          botScoreEl.textContent = this.botScore;
          hoop.swishTimer = 30;
          this.msgFade = 40;
          gameMsgEl.textContent = '¡EL BOT ANOTÓ!';
          this.spawnScoreParticles(LEFT_HOOP_X, RIM_Y, '#ff4444');
          if (this.botScore >= WIN_SCORE) {
            this.endGame('bot');
            return;
          }
          this.scoredTimer = 40;
          this.scoredPlayer = this.bot;
          this.bot.hasBall = true;
          this.possession = 'bot';
          this.ballInAir = false;
          this.ball.x = this.bot.handX;
          this.ball.y = this.bot.handY;
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.botState = 'approach';
          this.botTimer = 0;
          this.botShootTimer = 60 + Math.random() * 60;
          possessionEl.textContent = 'POSESIÓN: BOT';
        }
        return;
      }
    }

    for (const { hoop, side } of hoops) {
      if (this.checkRimPhysics(hoop)) break;
    }

    for (const { hoop } of hoops) {
      if (this.checkBackboardCollision(hoop)) break;
    }
  }

  spawnScoreParticles(x, y, color) {
    for (let i = 0; i < 25; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
      const s = 2 + Math.random() * 4;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 40, maxLife: 40, color, r: 2 + Math.random() * 3
      });
    }
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life--;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  drawParticles() {
    for (const p of this.particles) {
      const a = p.life / p.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  resolvePossession() {
    if (this.ballInAir) return;
    if (this.scoredTimer > 0) return;
    if (this.possession) return;

    const b = this.ball;
    const pDist = dist(this.player.x, this.player.y - 25, b.x, b.y);
    const bDist = dist(this.bot.x, this.bot.y - 25, b.x, b.y);
    const pickupRange = 45;

    if (pDist < pickupRange && this.state === 'playing') {
      this.setPossession('player');
      this.ball.x = this.player.handX;
      this.ball.y = this.player.handY;
      this.ball.vx = 0;
      this.ball.vy = 0;
      gameMsgEl.textContent = 'Recogiste el balón';
      this.msgFade = 30;
    } else if (bDist < pickupRange && this.state === 'playing') {
      this.setPossession('bot');
      this.ball.x = this.bot.handX;
      this.ball.y = this.bot.handY;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.botState = 'approach';
      this.botTimer = 0;
      this.botShootTimer = 50 + Math.random() * 40;
      gameMsgEl.textContent = 'El bot tiene el balón';
      this.msgFade = 30;
    }
  }

  updateBot() {
    if (this.state !== 'playing') return;

    this.botStealCooldown = Math.max(0, this.botStealCooldown - 1);

    if (this.possession === 'player' && this.player.hasBall) {
      this.botState = 'defend';
      const targetX = lerp(this.player.x, RIGHT_HOOP_X - 80, 0.4) + (Math.random() - 0.5) * 30;
      if (Math.abs(this.bot.x - targetX) > 15) {
        if (targetX > this.bot.x) this.bot.move(1);
        else this.bot.move(-1);
      } else {
        this.bot.vx = 0;
      }
      this.bot.dir = this.player.x > this.bot.x ? 1 : -1;

      const pDist = dist(this.bot.x, this.bot.y, this.player.x, this.player.y);
      if (pDist < 55 && this.botStealCooldown <= 0 && Math.random() < 0.02) {
        this.player.hasBall = false;
        this.ballInAir = false;
        this.ballShooter = null;
        this.ball.x = this.bot.handX;
        this.ball.y = this.bot.handY;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.setPossession('bot');
        this.botState = 'approach';
        this.botTimer = 0;
        this.botShootTimer = 50 + Math.random() * 40;
        this.botStealCooldown = 60;
        gameMsgEl.textContent = '¡El BOT te robó el balón!';
        this.msgFade = 30;
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = 1 + Math.random() * 2;
          this.particles.push({
            x: this.player.x, y: this.player.y - 20,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1,
            life: 20, maxLife: 20, color: '#ff4444', r: 2 + Math.random() * 2
          });
        }
      }
    }

    if (this.possession !== 'bot') {
      if (this.ballInAir && this.botState !== 'blocking') {
        const bx = this.ball.x + this.ball.vx * 10;
        if (bx > this.bot.x) {
          this.bot.move(1);
        } else {
          this.bot.move(-1);
        }
      }
      if (!this.ballInAir && !this.possession) {
        const bDist = dist(this.bot.x, this.bot.y - 25, this.ball.x, this.ball.y);
        if (bDist > 30) {
          if (this.ball.x > this.bot.x) this.bot.move(1);
          else this.bot.move(-1);
        } else {
          this.bot.vx = 0;
        }
      }
      return;
    }

    this.botTimer++;

    if (this.botState === 'approach') {
      const targetX = LEFT_HOOP_X + 80 + Math.random() * 60;
      if (Math.abs(this.bot.x - targetX) > 10) {
        if (targetX > this.bot.x) this.bot.move(1);
        else this.bot.move(-1);
        this.bot.dir = targetX > this.bot.x ? 1 : -1;
      } else {
        this.bot.vx = 0;
        this.botState = 'aiming';
        this.botTimer = 0;
      }
    }

    if (this.botState === 'aiming') {
      if (this.botTimer > this.botShootTimer) {
        const targetX = LEFT_HOOP_X + (Math.random() - 0.5) * 40;
        const targetY = RIM_Y - 10 + Math.random() * 30;
        const accuracy = 0.75 + Math.random() * 0.15;
        const tx = lerp(LEFT_HOOP_X, targetX, accuracy);
        const ty = lerp(RIM_Y + 50, targetY, accuracy);
        this.shoot(this.bot, tx, ty);
        this.botState = 'shot';
      } else {
        if (Math.random() < 0.02) {
          this.bot.jump();
        }
      }
    }

    if (this.botState === 'shot') {
      this.bot.vx = 0;
    }
  }

  checkBlock() {
    if (!this.ballInAir) return;
    if (this.possession !== null) return;
    if (!this.ballShooter) return;

    const blockDist = dist(this.player.x, this.player.y - 30, this.ball.x, this.ball.y);
    if (blockDist < 50 && this.player.vy < 0) {
      const deflected = Math.random() < 0.5;
      if (deflected) {
        this.ball.vx = (Math.random() - 0.5) * 8;
        this.ball.vy = -3 + Math.random() * 4;
        gameMsgEl.textContent = '¡BLOQUEO!';
        this.msgFade = 30;
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = 1 + Math.random() * 3;
          this.particles.push({
            x: this.ball.x, y: this.ball.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1,
            life: 20, maxLife: 20, color: '#44ff44', r: 2 + Math.random() * 2
          });
        }
        this.ballShooter = null;
        return true;
      }
    }
    return false;
  }

  recoverBall() {
    if (this.state !== 'playing') return;
    if (this.scoredTimer > 0) return;
    if (this.possession === 'player' && this.player.hasBall) return;

    this.ballInAir = false;
    this.ballShooter = null;
    this.scoredTimer = 0;
    this.ball.trail = [];
    this.particles = [];
    this.setPossession('player');
    this.ball.x = this.player.handX;
    this.ball.y = this.player.handY;
    this.ball.vx = 0;
    this.ball.vy = 0;
    gameMsgEl.textContent = '¡Balón recuperado!';
    this.msgFade = 30;
  }

  endGame(winner) {
    this.state = 'gameover';
    overlay.classList.remove('hidden');
    if (winner === 'player') {
      overlayTitle.textContent = '¡VICTORIA!';
      overlayTitle.className = 'win';
      overlayMsg.textContent = `Ganaste ${this.playerScore} a ${this.botScore}`;
    } else {
      overlayTitle.textContent = 'DERROTA';
      overlayTitle.className = 'lose';
      overlayMsg.textContent = `Perdiste ${this.playerScore} a ${this.botScore}`;
    }
    finalPts.textContent = this.playerScore;
    botFinalPts.textContent = this.botScore;
  }

  drawCourt() {
    ctx.fillStyle = '#c8842a';
    ctx.fillRect(0, 0, W, GROUND_Y);

    ctx.fillStyle = '#b07020';
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, GROUND_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.arc(LEFT_HOOP_X, GROUND_Y, 80, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(RIGHT_HOOP_X, GROUND_Y, 80, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(LEFT_HOOP_X, GROUND_Y, 80, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(RIGHT_HOOP_X, GROUND_Y, 80, Math.PI, 0);
    ctx.stroke();
  }

  drawUI() {
    if (this.msgFade > 0) {
      const a = Math.min(1, this.msgFade / 20);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 22px "Segoe UI", monospace';
      ctx.shadowColor = '#ffcc00';
      ctx.shadowBlur = 15;
      ctx.textAlign = 'center';
      ctx.fillText(gameMsgEl.textContent, W / 2, 50);
      ctx.restore();
      this.msgFade -= 0.5;
    }

    if (this.possession === 'player') {
      this.drawTrajectory(this.player.handX, this.player.handY, mouseX, mouseY);
    }

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '12px "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CANASTA DEL BOT', LEFT_HOOP_X, RIM_Y - 75);
    ctx.fillText('CANASTA DEL JUGADOR', RIGHT_HOOP_X, RIM_Y - 75);
    ctx.restore();
  }

  update() {
    if (this.state !== 'playing') return;

    const dt = 1;
    this.hoopLeft.update();
    this.hoopRight.update();

    if (this.scoredTimer > 0) {
      this.scoredTimer -= dt;
      if (this.scoredTimer <= 0) {
        this.scoredTimer = 0;
      }
      if (!this.ballInAir) {
        this.updateParticles();
      }
      return;
    }

    this.player.update(dt);
    this.bot.update(dt);

    if (this.player.onGround && keys['w'] && this.player.jumpCooldown <= 0) {
      this.player.jump();
      this.player.jumpCooldown = 10;
    }
    if (keys['a'] || keys['arrowleft']) this.player.move(-1);
    else if (keys['d'] || keys['arrowright']) this.player.move(1);
    else this.player.vx = 0;

    this.updateBot();

    if (this.ballInAir) {
      this.ball.update(dt);
      this.checkHoopCollision();
      this.checkBlock();

      if (this.ball.onGround && Math.abs(this.ball.vy) < 0.5 && Math.abs(this.ball.vx) < 0.5) {
        this.ballInAir = false;
        this.ballShooter = null;
      }
    } else if (!this.possession) {
      this.ball.update(dt);
      this.resolvePossession();
    } else if (this.possession === 'player' && this.player.hasBall) {
      this.ball.x = this.player.handX;
      this.ball.y = this.player.handY;
      this.ball.vx = 0;
      this.ball.vy = 0;
    } else if (this.possession === 'bot' && this.bot.hasBall) {
      this.ball.x = this.bot.handX;
      this.ball.y = this.bot.handY;
      this.ball.vx = 0;
      this.ball.vy = 0;
    }

    if (this.player.vy < -2) this.player.blockCooldown = 15;

    this.updateParticles();
  }

  draw() {
    ctx.clearRect(0, 0, W, H);
    this.drawCourt();
    this.hoopLeft.draw();
    this.hoopRight.draw();
    this.player.draw();
    this.bot.draw();
    if (this.ballInAir || !this.possession) {
      this.ball.draw();
    }
    this.drawUI();
    this.drawParticles();
  }
}

document.getElementById('recoverBtn').addEventListener('click', () => {
  if (game) game.recoverBall();
});

game = new Game();

function loop() {
  game.update();
  game.draw();
  requestAnimationFrame(loop);
}

loop();
