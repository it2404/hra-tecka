const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname))); // HTML/CSS/JS leží přímo v kořeni projektu

let target = { x: 200, y: 200 };
let players = {}; // Zde budeme ukládat hráče a jejich skóre: { socketId: { score: 0, name: 'Hráč X' } }
let playerCounter = 0;

function spawnTarget() {
    target.x = Math.floor(Math.random() * 600) + 50;
    target.y = Math.floor(Math.random() * 400) + 50;
}

io.on('connection', (socket) => {
    // Hráč je jen připojený — do hry se zaregistruje až na kliknutí na tlačítko "Přidat se"
    console.log('[PRIPOJENI] Novy klient ve lobby.');

    // Hráč klikl na tlačítko "Přidat se"
    socket.on('join', () => {
        if (players[socket.id]) return; // už ve hře je

        playerCounter++;
        players[socket.id] = {
            id: socket.id,
            name: `Hráč ${playerCounter}`,
            score: 0
        };

        console.log(`[PRIPOJENI] ${players[socket.id].name} se pripojil do hry.`);
        updateAll(); // rozšleme nový stav všem
    });

    // Hráč klikl na tlačítko "Opustit hru" (zůstáma připojený, jen končí)
    socket.on('leave', () => {
        if (players[socket.id]) {
            console.log(`[ODPOJENI] ${players[socket.id].name} opustil hru.`);
            delete players[socket.id];
            updateAll();
        }
    });

    // Kliknutí na tečku
    socket.on('score-point', () => {
        if (players[socket.id]) {
            players[socket.id].score++; // Zvedneme skóre konkrétnímu hráči
            spawnTarget();             // Přesuneme tečku jinam
            console.log(`[BOD] ${players[socket.id].name} trefil tecku!`);
            updateAll();               // Rozšleme nový stav všem
        }
    });

    // Odpojení hráče
    socket.on('disconnect', () => {
        if (players[socket.id]) {
            console.log(`[ODPOJENI] ${players[socket.id].name} odesel.`);
            delete players[socket.id];
            updateAll();
        }
    });
});

// Pomocná funkce pro odeslání dat všem hráčům
function updateAll() {
    io.emit('update-game', {
        target: target,
        players: players
    });
}

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server bezi na http://localhost:${PORT}`);
});