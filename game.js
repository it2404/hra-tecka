const socket = io();
const targetEl = document.getElementById('target');
const playersListEl = document.getElementById('players-list');
const emptyListEl = document.getElementById('empty-list');
const fxLayer = document.getElementById('fx-layer');
const statusEl = document.getElementById('status');
const canvas = document.getElementById('gameCanvas');
const joinOverlay = document.getElementById('join-overlay');
const joinBtn = document.getElementById('join-btn');
const leaveBtn = document.getElementById('leave-btn');

// hraju / jen prohlížím lobby?
let playing = false;

// ---------- stav připojení ----------
function setStatus(state, text) {
    statusEl.className = `status status-${state}`;
    statusEl.textContent = '';
    statusEl.appendChild(Object.assign(document.createElement('i'), {}));
    statusEl.append(text);
    statusEl.title = text;
}

setStatus('connecting', 'Pripojuji…');
socket.on('connect', () => setStatus(playing ? 'online' : 'lobby', playing ? 'Online' : 'Ve lobby'));
socket.on('disconnect', () => setStatus('offline', 'Offline'));

// ---------- tlačítka připojení / odchodu ----------
joinBtn.addEventListener('click', () => {
    joinBtn.disabled = true; // ať se nedouble-klikne
    socket.emit('join');
});

leaveBtn.addEventListener('click', () => {
    socket.emit('leave');
});

// tlačítko pro přibraní dalšího hráče – otevře další okno téže hry
const addWindowBtn = document.getElementById('add-window-btn');
addWindowBtn.addEventListener('click', () => {
    window.open(location.href, '_blank', 'popup,width=920,height=720');
});

// ---------- klik na tečku + efekty ----------
targetEl.addEventListener('click', () => {
    if (!playing) return; // zatím jen divák v lobby
    spawnHitEffect();
    socket.emit('score-point');
});

// Rozsyp jiskry + shockwave + "+1" na attuali pozici tečky
function spawnHitEffect() {
    const x = targetEl.offsetLeft + targetEl.offsetWidth / 2;
    const y = targetEl.offsetTop + targetEl.offsetHeight / 2;

    // rázová vlna
    const shock = document.createElement('span');
    shock.className = 'shockwave';
    shock.style.left = x - 30 + 'px';
    shock.style.top = y - 30 + 'px';
    shock.style.width = shock.style.height = '60px';
    fxLayer.appendChild(shock);
    setTimeout(() => shock.remove(), 500);

    // jiskry
    for (let i = 0; i < 12; i++) {
        const s = document.createElement('span');
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
        const dist = 50 + Math.random() * 60;
        s.className = 'spark';
        s.style.left = x + 'px';
        s.style.top = y + 'px';
        s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
        s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
        s.style.animationDelay = (i % 3) * 20 + 'ms';
        fxLayer.appendChild(s);
        setTimeout(() => s.remove(), 700);
    }

    // +1
    const pop = document.createElement('span');
    pop.className = 'points-pop';
    pop.textContent = '+1';
    pop.style.left = x - 12 + 'px';
    pop.style.top = y - 26 + 'px';
    fxLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 800);
}

// ---------- žebříček ----------
function renderLeaderboard(players) {
    const list = Object.entries(players)
        .map(([id, p]) => ({ id, ...p }))
        .sort((a, b) => b.score - a.score);

    playersListEl.innerHTML = '';
    emptyListEl.style.display = list.length ? 'none' : 'block';

    const medals = ['1.', '2.', '3.'];

    list.forEach((player, i) => {
        const li = document.createElement('li');
        if (i < 3) li.classList.add(`top-${i + 1}`);
        if (player.id === socket.id) li.classList.add('me');

        const rank = document.createElement('span');
        rank.className = 'rank';
        rank.textContent = medals[i] ?? `${i + 1}.`;

        const name = document.createElement('span');
        name.className = 'name';
        if (player.id === socket.id) {
            const you = document.createElement('span');
            you.className = 'you';
            you.textContent = player.name;
            name.append(you, ' (ty)');
        } else {
            name.textContent = player.name;
        }

        const pts = document.createElement('span');
        pts.className = 'pts';
        pts.append(String(player.score));
        const unit = document.createElement('small');
        unit.textContent = player.score === 1 ? 'bod' : player.score >= 2 && player.score <= 4 ? 'body' : 'bodů';
        pts.appendChild(unit);

        li.append(rank, name, pts);
        playersListEl.appendChild(li);
    });
}

// ---------- aktualizace ze serveru ----------
socket.on('update-game', (data) => {
    // tečka na novou pozici (mez pojištění proti vyletění z plochy)
    const maxX = canvas.clientWidth - targetEl.offsetWidth;
    const maxY = canvas.clientHeight - targetEl.offsetHeight;
    targetEl.style.left = Math.min(data.target.x, maxX) + 'px';
    targetEl.style.top = Math.min(data.target.y, maxY) + 'px';

    renderLeaderboard(data.players);

    // jsem v žebříčku => hraju; jinak mi necháme lobby s tlačítkem
    playing = Boolean(data.players[socket.id]);
    joinOverlay.classList.toggle('hidden', playing);
    joinBtn.disabled = false;
    leaveBtn.hidden = !playing;
    if (socket.connected) {
        setStatus(playing ? 'online' : 'lobby', playing ? 'Online' : 'Ve lobby');
    }
});

// při změně velikosti okna zkontrolujeme, že tečka zůstává v ploše
window.addEventListener('resize', () => {
    const maxX = canvas.clientWidth - targetEl.offsetWidth;
    const maxY = canvas.clientHeight - targetEl.offsetHeight;
    targetEl.style.left = Math.min(parseFloat(targetEl.style.left) || 0, maxX) + 'px';
    targetEl.style.top = Math.min(parseFloat(targetEl.style.top) || 0, maxY) + 'px';
});
