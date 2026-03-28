"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gameManager = exports.GameManager = void 0;
class GameManager {
    constructor() {
        this.matches = new Map();
        this.playerToMatch = new Map();
    }
    createMatch(player1, player2) {
        const matchId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const seed = Math.floor(Math.random() * 1000000);
        const match = {
            id: matchId,
            player1,
            player2,
            seed,
            startTime: Date.now(),
            alive: new Set([player1.id, player2.id]),
            scores: new Map([
                [player1.id, 0],
                [player2.id, 0],
            ]),
        };
        this.matches.set(matchId, match);
        this.playerToMatch.set(player1.id, matchId);
        this.playerToMatch.set(player2.id, matchId);
        return match;
    }
    getMatch(matchId) {
        return this.matches.get(matchId);
    }
    getMatchByPlayerId(playerId) {
        const matchId = this.playerToMatch.get(playerId);
        if (!matchId)
            return undefined;
        return this.matches.get(matchId);
    }
    handlePlayerDeath(matchId, playerId, score) {
        const match = this.matches.get(matchId);
        if (!match) {
            return { matchEnded: false };
        }
        match.alive.delete(playerId);
        match.scores.set(playerId, score);
        if (match.alive.size === 0) {
            // Both players dead - winner is the one with higher score
            const player1Score = match.scores.get(match.player1.id) || 0;
            const player2Score = match.scores.get(match.player2.id) || 0;
            let winner;
            let loser;
            let winnerScore;
            let loserScore;
            if (player1Score > player2Score) {
                winner = match.player1;
                loser = match.player2;
                winnerScore = player1Score;
                loserScore = player2Score;
            }
            else if (player2Score > player1Score) {
                winner = match.player2;
                loser = match.player1;
                winnerScore = player2Score;
                loserScore = player1Score;
            }
            else {
                // Tie - player who died last wins (current player)
                const otherPlayerId = match.player1.id === playerId ? match.player2.id : match.player1.id;
                winner = match.player1.id === otherPlayerId ? match.player1 : match.player2;
                loser = match.player1.id === playerId ? match.player1 : match.player2;
                winnerScore = player1Score;
                loserScore = player2Score;
            }
            return {
                matchEnded: true,
                winner,
                loser,
                winnerScore,
                loserScore,
            };
        }
        return { matchEnded: false };
    }
    endMatch(matchId) {
        const match = this.matches.get(matchId);
        if (!match)
            return;
        this.playerToMatch.delete(match.player1.id);
        this.playerToMatch.delete(match.player2.id);
        this.matches.delete(matchId);
    }
    removePlayer(playerId) {
        const matchId = this.playerToMatch.get(playerId);
        if (matchId) {
            this.playerToMatch.delete(playerId);
            // Note: We don't delete the match here, that's handled by the socket disconnect handler
        }
        return matchId;
    }
}
exports.GameManager = GameManager;
exports.gameManager = new GameManager();
