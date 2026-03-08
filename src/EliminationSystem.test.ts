import { describe, it, expect, beforeEach } from 'vitest';
import {
    getCannonTilePosition,
    checkElimination,
    checkAllEliminations,
    checkVictory,
    getVictoryMessage,
    isSpectatorMode
} from './EliminationSystem';
import { PlayerImpl } from './Player';
import { BoardImpl } from './Board';
import type { PlayerConfig } from './types/core';

describe('EliminationSystem', () => {
    describe('getCannonTilePosition', () => {
        it('should return correct position for player 0 (top-left)', () => {
            const pos = getCannonTilePosition(0);
            expect(pos).toEqual({ x: 0, y: 0 });
        });

        it('should return correct position for player 1 (top-right)', () => {
            const pos = getCannonTilePosition(1);
            expect(pos).toEqual({ x: 34, y: 0 });
        });

        it('should return correct position for player 2 (bottom-left)', () => {
            const pos = getCannonTilePosition(2);
            expect(pos).toEqual({ x: 0, y: 34 });
        });

        it('should return correct position for player 3 (bottom-right)', () => {
            const pos = getCannonTilePosition(3);
            expect(pos).toEqual({ x: 34, y: 34 });
        });

        it('should throw error for invalid player id', () => {
            expect(() => getCannonTilePosition(-1)).toThrow();
            expect(() => getCannonTilePosition(4)).toThrow();
        });
    });

    describe('checkElimination', () => {
        let board: BoardImpl;
        let player: PlayerImpl;

        beforeEach(() => {
            board = new BoardImpl();
            const config: PlayerConfig = { color: 'red', isAI: false };
            player = new PlayerImpl(0, config);
            board.setPlayers([player]);
        });

        it('should eliminate player when cannon tile changes to different color', () => {
            // 要件10.1: キャノン真下のタイルが他の色に変わったら脱落
            board.setTileColor(0, 0, 'red'); // 初期状態
            expect(player.isEliminated).toBe(false);

            board.setTileColor(0, 0, 'blue'); // 他の色に変更
            const eliminated = checkElimination(player, board);

            expect(eliminated).toBe(true);
            expect(player.isEliminated).toBe(true);
        });

        it('should not eliminate player when cannon tile is their color', () => {
            board.setTileColor(0, 0, 'red');
            const eliminated = checkElimination(player, board);

            expect(eliminated).toBe(false);
            expect(player.isEliminated).toBe(false);
        });

        it('should not check already eliminated player', () => {
            player.eliminate();
            board.setTileColor(0, 0, 'blue');

            const eliminated = checkElimination(player, board);
            expect(eliminated).toBe(false);
        });
    });

    describe('checkAllEliminations', () => {
        let board: BoardImpl;
        let players: PlayerImpl[];

        beforeEach(() => {
            board = new BoardImpl();
            const configs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
                { color: 'green', isAI: false },
                { color: 'yellow', isAI: false }
            ];
            players = PlayerImpl.createPlayers(configs);
            board.setPlayers(players);
            board.initializeCornerAreas();
        });

        it('should eliminate multiple players when their tiles change', () => {
            // Player 0と1のタイルを変更
            board.setTileColor(0, 0, 'blue');
            board.setTileColor(34, 0, 'red');

            const eliminated = checkAllEliminations(players, board);

            expect(eliminated).toHaveLength(2);
            expect(players[0].isEliminated).toBe(true);
            expect(players[1].isEliminated).toBe(true);
            expect(players[2].isEliminated).toBe(false);
            expect(players[3].isEliminated).toBe(false);
        });

        it('should return empty array when no eliminations occur', () => {
            const eliminated = checkAllEliminations(players, board);
            expect(eliminated).toHaveLength(0);
        });
    });

    describe('checkVictory', () => {
        let players: PlayerImpl[];

        beforeEach(() => {
            const configs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
                { color: 'green', isAI: false },
                { color: 'yellow', isAI: false }
            ];
            players = PlayerImpl.createPlayers(configs);
        });

        it('should return winner when only one player remains', () => {
            // 要件11.1: 最後の1人が勝者
            players[1].eliminate();
            players[2].eliminate();
            players[3].eliminate();

            const winner = checkVictory(players);

            expect(winner).toBe(players[0]);
        });

        it('should return null when multiple players remain', () => {
            players[2].eliminate();
            players[3].eliminate();

            const winner = checkVictory(players);

            expect(winner).toBeNull();
        });

        it('should return null when all players are active', () => {
            const winner = checkVictory(players);
            expect(winner).toBeNull();
        });

        it('should return null when all players are eliminated', () => {
            players.forEach(p => p.eliminate());
            const winner = checkVictory(players);
            expect(winner).toBeNull();
        });
    });

    describe('getVictoryMessage', () => {
        it('should return correct message for red player', () => {
            // 要件11.2: 勝利メッセージの表示
            const config: PlayerConfig = { color: 'red', isAI: false };
            const player = new PlayerImpl(0, config);

            const message = getVictoryMessage(player);
            expect(message).toBe('赤プレイヤーの勝利！');
        });

        it('should return correct message for blue player', () => {
            const config: PlayerConfig = { color: 'blue', isAI: false };
            const player = new PlayerImpl(1, config);

            const message = getVictoryMessage(player);
            expect(message).toBe('青プレイヤーの勝利！');
        });

        it('should return correct message for green player', () => {
            const config: PlayerConfig = { color: 'green', isAI: false };
            const player = new PlayerImpl(2, config);

            const message = getVictoryMessage(player);
            expect(message).toBe('緑プレイヤーの勝利！');
        });

        it('should return correct message for yellow player', () => {
            const config: PlayerConfig = { color: 'yellow', isAI: false };
            const player = new PlayerImpl(3, config);

            const message = getVictoryMessage(player);
            expect(message).toBe('黄プレイヤーの勝利！');
        });
    });

    describe('isSpectatorMode', () => {
        it('should return true for eliminated player', () => {
            // 要件10.3: 脱落後は観戦モード
            const config: PlayerConfig = { color: 'red', isAI: false };
            const player = new PlayerImpl(0, config);

            player.eliminate();

            expect(isSpectatorMode(player)).toBe(true);
        });

        it('should return false for active player', () => {
            const config: PlayerConfig = { color: 'red', isAI: false };
            const player = new PlayerImpl(0, config);

            expect(isSpectatorMode(player)).toBe(false);
        });
    });

    describe('Integration: Elimination and Victory Flow', () => {
        let board: BoardImpl;
        let players: PlayerImpl[];

        beforeEach(() => {
            board = new BoardImpl();
            const configs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];
            players = PlayerImpl.createPlayers(configs);
            board.setPlayers(players);
            board.initializeCornerAreas();
        });

        it('should handle complete elimination to victory flow', () => {
            // 初期状態: 勝者なし
            expect(checkVictory(players)).toBeNull();

            // Player 1のキャノン真下を奪う
            board.setTileColor(34, 0, 'red');
            checkAllEliminations(players, board);

            // Player 1が脱落
            expect(players[1].isEliminated).toBe(true);
            expect(isSpectatorMode(players[1])).toBe(true);

            // 要件10.2: 脱落後は操作不可
            expect(players[1].canControl()).toBe(false);

            // Player 0が勝者
            const winner = checkVictory(players);
            expect(winner).toBe(players[0]);

            // 要件11.2: 勝利メッセージ
            const message = getVictoryMessage(winner!);
            expect(message).toBe('赤プレイヤーの勝利！');
        });
    });
});
