// script.js - Simple Pong implementation

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;

// Game objects
const paddleWidth = 12;
const paddleHeight = 100;
const paddleSpeed = 6;

const leftPaddle = {
  x: 20,
  y: (H - paddleHeight) / 2,
  width: paddleWidth,
  height: paddleHeight,
  dy: 0
};

const rightPaddle = {
  x: W - 20 - paddleWidth,
  y: (H - paddleHeight) / 2,
  width: paddleWidth,
  height: paddleHeight,
};

const ballRadius = 8;
let ball = {
  x: W / 2,
  y: H / 2,
  vx: 0,
  vy: 0,
  speed: 5,
  r: ballRadius
};

let leftScore = 0;
let rightScore = 0;
const winningScore = 10;

let paused = false;

// Input state
const keys = { ArrowUp: false, ArrowDown: false };

// UI elements
const leftScoreEl = document.getElementById('leftScore');
const rightScoreEl = document.getElementById('rightScore');
document.getElementById('restart').addEventListener('click', restartGame);
document.getElementById('togglePause').addEventListener('click', togglePause);

// Reset ball to center and serve towards the given direction (-1 left, +1 right) or random
function resetBall(direction = (Math.random() < 0.5 ? -1 : 1)) {
  ball.x = W / 2;
  ball.y = H / 2;
  ball.speed = 5;
  // Give a slightly randomized angle
  const angle = (Math.random() * Math.PI / 3) - (Math.PI / 6); // -30deg to 30deg
  ball.vx = direction * ball.speed * Math.cos(angle);
  ball.vy = ball.speed * Math.sin(angle);
}

function restartGame() {
  leftScore = 0;
  rightScore = 0;
  updateScoreUI();
  resetBall(Math.random() < 0.5 ? -1 : 1);
  paused = false;
}

// Draw helpers
function drawRect(x, y, w, h, color = 'white') {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color = 'white') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawNet() {
  const segment = 12;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < H; y += segment * 1.8) {
    ctx.fillRect(W / 2 - 1, y, 2, segment);
  }
}

// Collision detection between ball and paddle
function collides(ball, paddle) {
  return (
    ball.x - ball.r < paddle.x + paddle.width &&
    ball.x + ball.r > paddle.x &&
    ball.y - ball.r < paddle.y + paddle.height &&
    ball.y + ball.r > paddle.y
  );
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function update() {
  if (paused) return;

  // Update left paddle from keys
  if (keys.ArrowUp) leftPaddle.y -= paddleSpeed;
  if (keys.ArrowDown) leftPaddle.y += paddleSpeed;

  // Bound paddles
  leftPaddle.y = clamp(leftPaddle.y, 0, H - leftPaddle.height);

  // Simple AI for right paddle
  const centerRight = rightPaddle.y + rightPaddle.height / 2;
  const trackSpeed = 4.0; // AI max speed
  if (centerRight < ball.y - 10) {
    rightPaddle.y += trackSpeed;
  } else if (centerRight > ball.y + 10) {
    rightPaddle.y -= trackSpeed;
  }
  rightPaddle.y = clamp(rightPaddle.y, 0, H - rightPaddle.height);

  // Update ball
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top/bottom collision
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy *= -1;
  } else if (ball.y + ball.r >= H) {
    ball.y = H - ball.r;
    ball.vy *= -1;
  }

  // Paddle collisions
  if (collides(ball, leftPaddle)) {
    // Move ball out of paddle to avoid sticking
    ball.x = leftPaddle.x + leftPaddle.width + ball.r;
    // Calculate hit position relative to paddle center (-1 .. 1)
    const relativeIntersectY = (leftPaddle.y + leftPaddle.height / 2) - ball.y;
    const normalized = relativeIntersectY / (leftPaddle.height / 2);
    const bounceAngle = normalized * (Math.PI / 3); // up to 60deg
    const speedIncrease = 1.05;
    ball.speed *= speedIncrease;
    ball.vx = Math.abs(Math.cos(bounceAngle) * ball.speed);
    ball.vy = -Math.sin(bounceAngle) * ball.speed;
  } else if (collides(ball, rightPaddle)) {
    ball.x = rightPaddle.x - ball.r;
    const relativeIntersectY = (rightPaddle.y + rightPaddle.height / 2) - ball.y;
    const normalized = relativeIntersectY / (rightPaddle.height / 2);
    const bounceAngle = normalized * (Math.PI / 3);
    const speedIncrease = 1.05;
    ball.speed *= speedIncrease;
    ball.vx = -Math.abs(Math.cos(bounceAngle) * ball.speed);
    ball.vy = -Math.sin(bounceAngle) * ball.speed;
  }

  // Scoring
  if (ball.x - ball.r <= 0) {
    // Right player scores
    rightScore += 1;
    updateScoreUI();
    if (rightScore >= winningScore) {
      paused = true;
    }
    // Serve toward left (direction -1 => left? to move from center: serve toward player who conceded)
    resetBall(-1);
  } else if (ball.x + ball.r >= W) {
    // Left player scores
    leftScore += 1;
    updateScoreUI();
    if (leftScore >= winningScore) {
      paused = true;
    }
    resetBall(1);
  }
}

function updateScoreUI() {
  leftScoreEl.textContent = leftScore;
  rightScoreEl.textContent = rightScore;
}

function draw() {
  // Clear
  ctx.clearRect(0, 0, W, H);

  // Net
  drawNet();

  // Paddles
  drawRect(leftPaddle.x, leftPaddle.y, leftPaddle.width, leftPaddle.height, '#cde9ff');
  drawRect(rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height, '#cde9ff');

  // Ball
  drawCircle(ball.x, ball.y, ball.r, '#ffecb3');

  // When paused and someone won, show message
  if (paused && (leftScore >= winningScore || rightScore >= winningScore)) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(W / 2 - 220, H / 2 - 50, 440, 100);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    const winner = leftScore >= winningScore ? 'You are the Winner!' : 'Computer Wins!';
    ctx.fillText(winner, W / 2, H / 2);
    ctx.font = '14px sans-serif';
    ctx.fillText('Press Restart to play again', W / 2, H / 2 + 28);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Mouse controls for left paddle
canvas.addEventListener('mousemove', function (e) {
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const y = (e.clientY - rect.top) * scaleY;
  // center paddle on mouse Y
  leftPaddle.y = clamp(y - leftPaddle.height / 2, 0, H - leftPaddle.height);
});

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    keys[e.key] = true;
    e.preventDefault();
  } else if (e.key === ' ' || e.key === 'Spacebar') {
    // space to toggle pause
    togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    keys[e.key] = false;
    e.preventDefault();
  }
});

function togglePause() {
  paused = !paused;
  document.getElementById('togglePause').textContent = paused ? 'Resume' : 'Pause';
}

// Start the game
resetBall(Math.random() < 0.5 ? -1 : 1);
updateScoreUI();
requestAnimationFrame(loop);