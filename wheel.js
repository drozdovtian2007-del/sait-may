const ALL_NAMES   = ['Никита', 'Тиан', 'Лева', 'Ваня', 'Масон', 'Даня'];
const ALL_WEIGHTS = [1, 1, 1, 1, 1.85, 1];
const PHOTOS = {
    'Никита': 'никита.jpg',
    'Тиан':   'тиан.jpg',
    'Лева':   'лева.jpg',
    'Ваня':   'ваня.jpg',
    'Масон':  'максон.jpg',
    'Даня':   'photo_2026-04-30_02-19-14.jpg',
};
const ALL_COLORS = ['#ff0080', '#ff8c00', '#00ffcc', '#a855f7', '#00ff88', '#ffcc00'];

let activePlayers = [...ALL_NAMES];
const losers = [];
const shotCounts = {};
ALL_NAMES.forEach(n => shotCounts[n] = 0);

function getColors() {
    return activePlayers.map(n => ALL_COLORS[ALL_NAMES.indexOf(n)]);
}

function getWeights() {
    return activePlayers.map(n => ALL_WEIGHTS[ALL_NAMES.indexOf(n)]);
}

// --- ЗВУК ---
let audioCtx = null;
let spinNoiseNode = null;
let spinGainNode = null;

function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
}

function startSpinSound() {
    const ctx = getAudioCtx();
    spinGainNode = ctx.createGain();
    spinGainNode.gain.setValueAtTime(0.0, ctx.currentTime);
    spinGainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.3);
    spinGainNode.connect(ctx.destination);

    // Шум (белый) — ощущение вращения
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    spinNoiseNode = ctx.createBufferSource();
    spinNoiseNode.buffer = buf;
    spinNoiseNode.loop = true;

    // Фильтр — делаем из шума свист колеса
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(400, ctx.currentTime + 5);
    filter.Q.value = 8;

    spinNoiseNode.connect(filter);
    filter.connect(spinGainNode);
    spinNoiseNode.start();
}

function stopSpinSound(duration) {
    if (!spinGainNode) return;
    const ctx = getAudioCtx();
    spinGainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration * 0.8);
    setTimeout(() => { try { spinNoiseNode && spinNoiseNode.stop(); } catch(e){} spinNoiseNode = null; spinGainNode = null; }, duration * 800);
}

function playShotSound() {
    const ctx = getAudioCtx();
    // Барабанный удар + нисходящий свист
    const now = ctx.currentTime;

    // Удар (kick)
    const kick = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(180, now);
    kick.frequency.exponentialRampToValueAtTime(40, now + 0.3);
    kickGain.gain.setValueAtTime(1.2, now);
    kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    kick.connect(kickGain); kickGain.connect(ctx.destination);
    kick.start(now); kick.stop(now + 0.4);

    // Нисходящий свист (slide whistle вниз)
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(1200, now + 0.05);
    whistle.frequency.exponentialRampToValueAtTime(200, now + 0.7);
    wGain.gain.setValueAtTime(0.5, now + 0.05);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    whistle.connect(wGain); wGain.connect(ctx.destination);
    whistle.start(now + 0.05); whistle.stop(now + 0.75);

    // Три коротких акцента "та-да-дам"
    [0.1, 0.22, 0.38].forEach((t, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = [300, 380, 500][i];
        g.gain.setValueAtTime(0.3, now + t);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.1);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + t); o.stop(now + t + 0.1);
    });
}

function playTickSound() {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 800 + Math.random() * 400;
    g.gain.setValueAtTime(0.4, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
}

const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');

let currentAngle = 0;
let isSpinning = false;

let pulsePhase = 0;
let pulseRaf;

function startIdlePulse() {
    function pulse() {
        pulsePhase += 0.04;
        const glow = 20 + Math.sin(pulsePhase) * 15;
        canvas.style.boxShadow = `0 0 ${glow}px rgba(255,0,128,0.5), 0 0 ${glow * 2}px rgba(0,255,200,0.2)`;
        pulseRaf = requestAnimationFrame(pulse);
    }
    pulse();
}

function stopIdlePulse() {
    cancelAnimationFrame(pulseRaf);
    canvas.style.boxShadow = '0 0 60px rgba(255,0,128,0.7), 0 0 120px rgba(0,255,200,0.3)';
}

function drawWheel(angle) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = cx - 12;
    const names = activePlayers;
    const colors = getColors();
    const slice = (2 * Math.PI) / names.length;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < names.length; i++) {
        const start = angle + i * slice;
        const end = start + slice;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, end);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.shadowBlur = 0;
        ctx.fill();

        ctx.strokeStyle = '#0a0a0a';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.font = '42px Bangers, cursive';
        ctx.letterSpacing = '4px';

        ctx.strokeStyle = 'rgba(0,0,0,0.95)';
        ctx.lineWidth = 8;
        ctx.lineJoin = 'round';
        ctx.strokeText(names[i], r - 20, 15);

        ctx.fillStyle = '#fff';
        ctx.fillText(names[i], r - 20, 15);

        ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 22);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, '#888');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 3;
    ctx.stroke();
}

function spinWheel() {
    if (isSpinning) return;
    if (activePlayers.length < 2) return;
    isSpinning = true;
    stopIdlePulse();
    startSpinSound();

    const hint = document.getElementById('wheelHint');
    if (hint) hint.style.opacity = '0';

    const slice = (2 * Math.PI) / activePlayers.length;
    const weights = getWeights();
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalWeight;
    let winnerIdx = 0;
    for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) { winnerIdx = i; break; } }

    const baseAngle = -Math.PI / 2 - (winnerIdx + 0.5) * slice;
    const minTarget = currentAngle + 6 * 2 * Math.PI;
    const n = Math.ceil((minTarget - baseAngle) / (2 * Math.PI));
    const targetAngle = baseAngle + n * 2 * Math.PI;

    const duration = 4500 + Math.random() * 1500;
    const startTime = performance.now();
    const startAngle = currentAngle;
    let lastTickSector = -1;

    canvas.classList.add('wheel-shake');
    setTimeout(() => canvas.classList.remove('wheel-shake'), 400);

    function easeOut(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    function animate(now) {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        currentAngle = startAngle + (targetAngle - startAngle) * easeOut(t);

        const speed = 1 - t;
        canvas.style.boxShadow = `0 0 ${30 + speed * 60}px rgba(255,0,128,${0.4 + speed * 0.5}), 0 0 ${60 + speed * 80}px rgba(0,255,200,${0.2 + speed * 0.3})`;

        drawWheel(currentAngle);

        // Тиканье по секторам
        const sliceAngle = (2 * Math.PI) / activePlayers.length;
        const sector = Math.floor(((-currentAngle + Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) / sliceAngle) % activePlayers.length;
        if (sector !== lastTickSector) { lastTickSector = sector; playTickSound(); }

        if (t < 1) {
            requestAnimationFrame(animate);
        } else {
            stopSpinSound(1.5);
            isSpinning = false;
            showWheelResult(winnerIdx);
            setTimeout(startIdlePulse, 1000);
        }
    }

    requestAnimationFrame(animate);
}

function showWheelResult(idx) {
    const name = activePlayers[idx];
    const photo = PHOTOS[name];

    document.getElementById('modalName').textContent = name.toUpperCase();

    const imgEl = document.getElementById('modalPhoto');
    const placeholderEl = document.getElementById('modalPhotoPlaceholder');

    if (photo) {
        imgEl.src = photo;
        imgEl.classList.remove('hidden');
        placeholderEl.classList.add('hidden');
    } else {
        imgEl.classList.add('hidden');
        placeholderEl.classList.remove('hidden');
    }

    document.getElementById('shotModal').classList.remove('hidden');
    launchConfetti();
    playShotSound();

    const prevOrder = [...prevShotOrder];
    shotCounts[name] = (shotCounts[name] || 0) + 1;
    const newRank = [...ALL_NAMES].filter(n => shotCounts[n] > 0).sort((a, b) => shotCounts[b] - shotCounts[a]).indexOf(name);
    const oldRank = prevOrder.indexOf(name);
    const movedUp = (oldRank === -1 || newRank < oldRank) ? name : null;
    renderShotCounter(movedUp);
}

function closeModal() {
    document.getElementById('shotModal').classList.add('hidden');
}

function removePlayer(name) {
    const idx = activePlayers.indexOf(name);
    if (idx === -1) return;
    activePlayers.splice(idx, 1);
    losers.push(name);
    renderPlayerPanel();
    drawWheel(currentAngle);
}

function readdPlayer(name) {
    if (activePlayers.includes(name)) return;
    const loserIdx = losers.lastIndexOf(name);
    if (loserIdx !== -1) losers.splice(loserIdx, 1);
    const origIdx = ALL_NAMES.indexOf(name);
    let insertAt = activePlayers.length;
    for (let i = 0; i < activePlayers.length; i++) {
        if (ALL_NAMES.indexOf(activePlayers[i]) > origIdx) { insertAt = i; break; }
    }
    activePlayers.splice(insertAt, 0, name);
    renderPlayerPanel();
    drawWheel(currentAngle);
}

function renderPlayerPanel() {
    const panel = document.getElementById('playerPanel');
    if (!panel) return;
    panel.innerHTML = '<div class="players-bottom-label">— ИГРОКИ —</div><div class="players-bottom-list" id="playerBottomList"></div>';
    const list = document.getElementById('playerBottomList');
    ALL_NAMES.forEach(name => {
        const active = activePlayers.includes(name);
        const photo = PHOTOS[name];
        const div = document.createElement('div');
        div.className = 'bottom-card' + (active ? '' : ' bottom-card--out');
        div.title = name;
        const photoHtml = photo
            ? `<img class="bottom-photo" src="${photo}" alt="${name}">`
            : `<div class="bottom-photo bottom-photo--placeholder">👤</div>`;
        const btnHtml = active
            ? `<button class="bottom-remove-btn" onclick="removePlayer('${name}')">✕</button>`
            : `<button class="bottom-readd-btn" onclick="readdPlayer('${name}')">+</button>`;
        div.innerHTML = `<div class="bottom-photo-wrap">${photoHtml}${btnHtml}</div>${active ? '' : '<div class="bottom-out-badge">💀</div>'}`;
        list.appendChild(div);
    });
}

let prevShotOrder = [];

function renderShotCounter(movedUp) {
    const panel = document.getElementById('shotCounter');
    if (!panel) return;
    const hasShots = ALL_NAMES.some(n => shotCounts[n] > 0);
    panel.innerHTML = hasShots ? '<div class="side-label">ШОТЫ</div>' : '';

    // Группируем по кол-ву шотов (убывание)
    const withShots = [...ALL_NAMES].filter(n => shotCounts[n] > 0);
    withShots.sort((a, b) => shotCounts[b] - shotCounts[a]);
    const groups = [];
    withShots.forEach(name => {
        const count = shotCounts[name];
        const last = groups[groups.length - 1];
        if (last && last.count === count) last.names.push(name);
        else groups.push({ count, names: [name] });
    });

    groups.forEach(group => {
        const row = document.createElement('div');
        row.className = 'shot-row';
        group.names.forEach(name => {
            const photo = PHOTOS[name];
            const div = document.createElement('div');
            div.className = 'side-card' + (name === movedUp ? ' shot-jump' : '');
            div.title = name;
            const photoHtml = photo
                ? `<img class="side-photo" src="${photo}" alt="${name}">`
                : `<div class="side-photo side-photo--placeholder">👤</div>`;
            div.innerHTML = `<div class="side-photo-wrap">${photoHtml}<div class="shot-badge">${group.count}</div></div>`;
            row.appendChild(div);
        });
        panel.appendChild(row);
    });

    prevShotOrder = withShots;
}

function renderPlayerList() { renderPlayerPanel(); }

function launchConfetti() {
    const colors = ['#ff0080', '#ff8c00', '#00ffcc', '#ffcc00', '#a855f7', '#00ff88'];
    for (let i = 0; i < 80; i++) {
        setTimeout(() => {
            const el = document.createElement('div');
            el.className = 'confetti-piece';
            el.style.left = Math.random() * 100 + 'vw';
            el.style.background = colors[Math.floor(Math.random() * colors.length)];
            el.style.width = (8 + Math.random() * 12) + 'px';
            el.style.height = (8 + Math.random() * 12) + 'px';
            el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            el.style.animationDuration = (1.5 + Math.random() * 2.5) + 's';
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 5000);
        }, i * 25);
    }
}

canvas.style.cursor = 'pointer';
canvas.addEventListener('click', spinWheel);

drawWheel(0);
startIdlePulse();
renderPlayerPanel();
renderShotCounter();
