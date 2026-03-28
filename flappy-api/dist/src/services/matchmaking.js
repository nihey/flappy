"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchmakingService = exports.MatchmakingService = void 0;
class MatchmakingService {
    constructor() {
        this.queue = [];
        this.playerSocketMap = new Map();
    }
    addToQueue(socketId, playerName) {
        const playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const player = {
            id: playerId,
            socketId,
            name: playerName,
            joinedAt: Date.now(),
        };
        this.queue.push(player);
        this.playerSocketMap.set(socketId, playerId);
        return player;
    }
    removeFromQueue(socketId) {
        const playerId = this.playerSocketMap.get(socketId);
        if (!playerId)
            return false;
        const index = this.queue.findIndex(p => p.id === playerId);
        if (index !== -1) {
            this.queue.splice(index, 1);
            this.playerSocketMap.delete(socketId);
            return true;
        }
        return false;
    }
    findMatch() {
        if (this.queue.length < 2)
            return null;
        const player1 = this.queue.shift();
        const player2 = this.queue.shift();
        this.playerSocketMap.delete(player1.socketId);
        this.playerSocketMap.delete(player2.socketId);
        return {
            player1: {
                id: player1.id,
                socketId: player1.socketId,
                name: player1.name,
            },
            player2: {
                id: player2.id,
                socketId: player2.socketId,
                name: player2.name,
            },
        };
    }
    getQueueSize() {
        return this.queue.length;
    }
    isInQueue(socketId) {
        return this.playerSocketMap.has(socketId);
    }
    getPlayerBySocketId(socketId) {
        const playerId = this.playerSocketMap.get(socketId);
        if (!playerId)
            return undefined;
        return this.queue.find(p => p.id === playerId);
    }
}
exports.MatchmakingService = MatchmakingService;
exports.matchmakingService = new MatchmakingService();
