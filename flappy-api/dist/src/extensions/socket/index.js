"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSocketIO = exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const matchmaking_1 = require("../../services/matchmaking");
const game_manager_1 = require("../../lib/game-manager");
let io = null;
function initializeSocket(httpServer) {
    io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: ['http://localhost:3000'],
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });
    io.on('connection', (socket) => {
        console.log(`[Socket.IO] Client connected: ${socket.id}`);
        // Join matchmaking queue
        socket.on('join-queue', (data) => {
            const { playerName } = data;
            if (!playerName || playerName.trim().length === 0) {
                socket.emit('error', { message: 'Player name is required' });
                return;
            }
            if (matchmaking_1.matchmakingService.isInQueue(socket.id)) {
                socket.emit('error', { message: 'Already in queue' });
                return;
            }
            const player = matchmaking_1.matchmakingService.addToQueue(socket.id, playerName.trim());
            socket.emit('queue-joined', { playerId: player.id });
            console.log(`[Matchmaking] ${playerName} joined queue (${matchmaking_1.matchmakingService.getQueueSize()} players)`);
            // Try to find a match
            const match = matchmaking_1.matchmakingService.findMatch();
            if (match) {
                const gameMatch = game_manager_1.gameManager.createMatch(match.player1, match.player2);
                // Notify both players
                io === null || io === void 0 ? void 0 : io.to(match.player1.socketId).emit('match-found', {
                    matchId: gameMatch.id,
                    playerId: match.player1.id,
                    playerName: match.player1.name,
                    opponentId: match.player2.id,
                    opponentName: match.player2.name,
                    seed: gameMatch.seed,
                    startTime: gameMatch.startTime,
                });
                io === null || io === void 0 ? void 0 : io.to(match.player2.socketId).emit('match-found', {
                    matchId: gameMatch.id,
                    playerId: match.player2.id,
                    playerName: match.player2.name,
                    opponentId: match.player1.id,
                    opponentName: match.player1.name,
                    seed: gameMatch.seed,
                    startTime: gameMatch.startTime,
                });
                console.log(`[Matchmaking] Match created: ${match.player1.name} vs ${match.player2.name}`);
            }
        });
        // Leave matchmaking queue
        socket.on('leave-queue', () => {
            const removed = matchmaking_1.matchmakingService.removeFromQueue(socket.id);
            if (removed) {
                socket.emit('queue-left');
                console.log(`[Matchmaking] Player left queue (${matchmaking_1.matchmakingService.getQueueSize()} players)`);
            }
        });
        // Player flap event
        socket.on('player-flap', (data) => {
            const { matchId, playerId } = data;
            const match = game_manager_1.gameManager.getMatch(matchId);
            if (!match) {
                socket.emit('error', { message: 'Match not found' });
                return;
            }
            // Broadcast to opponent
            const opponentSocketId = match.player1.id === playerId ? match.player2.socketId : match.player1.socketId;
            io === null || io === void 0 ? void 0 : io.to(opponentSocketId).emit('opponent-flap', {
                playerId,
                timestamp: Date.now(),
            });
        });
        // Player death event
        socket.on('player-death', (data) => {
            const { matchId, playerId, score } = data;
            const match = game_manager_1.gameManager.getMatch(matchId);
            if (!match) {
                socket.emit('error', { message: 'Match not found' });
                return;
            }
            // Notify opponent
            const opponentSocketId = match.player1.id === playerId ? match.player2.socketId : match.player1.socketId;
            io === null || io === void 0 ? void 0 : io.to(opponentSocketId).emit('opponent-death', {
                playerId,
                score,
            });
            console.log(`[Match ${matchId}] Player ${playerId} died with score ${score}`);
            // Check if match ended
            const result = game_manager_1.gameManager.handlePlayerDeath(matchId, playerId, score);
            if (result.matchEnded && result.winner && result.loser) {
                // Send match result to both players
                io === null || io === void 0 ? void 0 : io.to(match.player1.socketId).emit('match-result', {
                    winnerId: result.winner.id,
                    winnerName: result.winner.name,
                    winnerScore: result.winnerScore,
                    loserId: result.loser.id,
                    loserName: result.loser.name,
                    loserScore: result.loserScore,
                });
                io === null || io === void 0 ? void 0 : io.to(match.player2.socketId).emit('match-result', {
                    winnerId: result.winner.id,
                    winnerName: result.winner.name,
                    winnerScore: result.winnerScore,
                    loserId: result.loser.id,
                    loserName: result.loser.name,
                    loserScore: result.loserScore,
                });
                console.log(`[Match ${matchId}] Winner: ${result.winner.name} (${result.winnerScore}) vs ${result.loser.name} (${result.loserScore})`);
                // Clean up match
                game_manager_1.gameManager.endMatch(matchId);
            }
        });
        // Handle disconnection
        socket.on('disconnect', () => {
            console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
            // Remove from queue if present
            matchmaking_1.matchmakingService.removeFromQueue(socket.id);
            // Handle match disconnection
            const match = game_manager_1.gameManager.getMatchByPlayerId(socket.id);
            if (match) {
                // Notify opponent about disconnection
                const opponentSocketId = match.player1.socketId === socket.id ? match.player2.socketId : match.player1.socketId;
                const disconnectedPlayer = match.player1.socketId === socket.id ? match.player1 : match.player2;
                const opponent = match.player1.socketId === socket.id ? match.player2 : match.player1;
                io === null || io === void 0 ? void 0 : io.to(opponentSocketId).emit('opponent-disconnected', {
                    playerId: disconnectedPlayer.id,
                    playerName: disconnectedPlayer.name,
                });
                // Award win to opponent
                io === null || io === void 0 ? void 0 : io.to(opponentSocketId).emit('match-result', {
                    winnerId: opponent.id,
                    winnerName: opponent.name,
                    winnerScore: match.scores.get(opponent.id) || 0,
                    loserId: disconnectedPlayer.id,
                    loserName: disconnectedPlayer.name,
                    loserScore: match.scores.get(disconnectedPlayer.id) || 0,
                    reason: 'disconnect',
                });
                console.log(`[Match ${match.id}] Player disconnected, opponent wins by default`);
                // Clean up match
                game_manager_1.gameManager.endMatch(match.id);
            }
        });
    });
    return io;
}
exports.initializeSocket = initializeSocket;
function getSocketIO() {
    return io;
}
exports.getSocketIO = getSocketIO;
