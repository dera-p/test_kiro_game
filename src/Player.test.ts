import { describe, it, expect, beforeEach } from 'vitest';
import { PlayerImpl } from './Player';
import type { PlayerConfig } from './types/core';

describe('Player', () => {
    describe('constructor', () => {
        it('should create a player with correct initial state', () => {
            const config: PlayerConfig = {
                isAI: false,
                color: 'red'
            };

            const player = new PlayerImpl(0, config);

            expect(player.id).toBe(0);
            expect(player.color).toBe('red');
            expect(player.ballCount).toBe(10); // 初期玉数は10に変更済み
            expect(player.isEliminated).toBe(false);
            expect(player.isAI).toBe(false);
            expect(player.barrierActive).toBe(false);
            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.disabledTimeRemaining).toBe(0);
            expect(player.autoFireActive).toBe(false);
            expect(player.cannon).toBeDefined();
            expect(player.device).toBeDefined();
        });

        it('should create an AI player with difficulty', () => {
            const config: PlayerConfig = {
                isAI: true,
                aiDifficulty: 'hard',
                color: 'blue'
            };

            const player = new PlayerImpl(1, config);

            expect(player.isAI).toBe(true);
            expect(player.aiDifficulty).toBe('hard');
        });

        it('should throw error for invalid player id', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };

            expect(() => new PlayerImpl(-1, config)).toThrow('Invalid player id');
            expect(() => new PlayerImpl(4, config)).toThrow('Invalid player id');
        });
    });

    describe('update', () => {
        let player: PlayerImpl;

        beforeEach(() => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            player = new PlayerImpl(0, config);
        });

        it('should update barrier time remaining', () => {
            player.activateBarrier(5);
            expect(player.barrierActive).toBe(true);
            expect(player.barrierTimeRemaining).toBe(5);

            player.update(2);
            expect(player.barrierTimeRemaining).toBe(3);
            expect(player.barrierActive).toBe(true);

            player.update(3);
            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.barrierActive).toBe(false);
        });

        it('should update disabled time remaining', () => {
            player.disable(5);
            expect(player.disabledTimeRemaining).toBe(5);

            player.update(2);
            expect(player.disabledTimeRemaining).toBe(3);

            player.update(3);
            expect(player.disabledTimeRemaining).toBe(0);
        });

        it('should rotate cannon even when eliminated', () => {
            const initialAngle = player.cannon.angle;
            player.eliminate();

            player.update(1);

            expect(player.cannon.angle).not.toBe(initialAngle);
        });
    });

    describe('canControl', () => {
        let player: PlayerImpl;

        beforeEach(() => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            player = new PlayerImpl(0, config);
        });

        it('should return true for active player', () => {
            expect(player.canControl()).toBe(true);
        });

        it('should return false when eliminated', () => {
            player.eliminate();
            expect(player.canControl()).toBe(false);
        });

        it('should return false when disabled', () => {
            player.disable(30);
            expect(player.canControl()).toBe(false);
        });

        it('should return true after disabled time expires', () => {
            player.disable(1);
            player.update(1.5);
            expect(player.canControl()).toBe(true);
        });
    });

    describe('eliminate', () => {
        it('should set isEliminated to true', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            const player = new PlayerImpl(0, config);

            expect(player.isEliminated).toBe(false);
            player.eliminate();
            expect(player.isEliminated).toBe(true);
        });
    });

    describe('activateBarrier', () => {
        it('should activate barrier with default duration', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            const player = new PlayerImpl(0, config);

            player.activateBarrier();

            expect(player.barrierActive).toBe(true);
            expect(player.barrierTimeRemaining).toBe(30);
        });

        it('should activate barrier with custom duration', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            const player = new PlayerImpl(0, config);

            player.activateBarrier(10);

            expect(player.barrierActive).toBe(true);
            expect(player.barrierTimeRemaining).toBe(10);
        });
    });

    describe('disable', () => {
        it('should disable player with default duration', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            const player = new PlayerImpl(0, config);

            player.disable();

            expect(player.disabledTimeRemaining).toBe(30);
        });

        it('should disable player with custom duration', () => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            const player = new PlayerImpl(0, config);

            player.disable(15);

            expect(player.disabledTimeRemaining).toBe(15);
        });
    });

    describe('multiplyBalls', () => {
        let player: PlayerImpl;

        beforeEach(() => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            player = new PlayerImpl(0, config);
        });

        it('should multiply ball count by 2', () => {
            player.setBallCount(10);
            player.multiplyBalls(2);
            expect(player.ballCount).toBe(20);
        });

        it('should multiply ball count by 3', () => {
            player.setBallCount(10);
            player.multiplyBalls(3);
            expect(player.ballCount).toBe(30);
        });

        it('should multiply ball count by 4', () => {
            player.setBallCount(10);
            player.multiplyBalls(4);
            expect(player.ballCount).toBe(40);
        });

        it('should cap at 1 trillion', () => {
            player.setBallCount(600_000_000_000);
            player.multiplyBalls(2);
            expect(player.ballCount).toBe(1_000_000_000_000);
        });
    });

    describe('setBallCount', () => {
        let player: PlayerImpl;

        beforeEach(() => {
            const config: PlayerConfig = { isAI: false, color: 'red' };
            player = new PlayerImpl(0, config);
        });

        it('should set ball count', () => {
            player.setBallCount(100);
            expect(player.ballCount).toBe(100);
        });

        it('should not allow negative ball count', () => {
            player.setBallCount(-10);
            expect(player.ballCount).toBe(0);
        });

        it('should cap at 1 trillion', () => {
            player.setBallCount(2_000_000_000_000);
            expect(player.ballCount).toBe(1_000_000_000_000);
        });
    });

    describe('createPlayers', () => {
        it('should create multiple players', () => {
            const configs: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: true, aiDifficulty: 'easy', color: 'blue' }
            ];

            const players = PlayerImpl.createPlayers(configs);

            expect(players).toHaveLength(2);
            expect(players[0].id).toBe(0);
            expect(players[0].color).toBe('red');
            expect(players[1].id).toBe(1);
            expect(players[1].color).toBe('blue');
        });

        it('should support 1 to 4 players', () => {
            const onePlayer = PlayerImpl.createPlayers([
                { isAI: false, color: 'red' }
            ]);
            expect(onePlayer).toHaveLength(1);

            const fourPlayers = PlayerImpl.createPlayers([
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' },
                { isAI: false, color: 'green' },
                { isAI: false, color: 'yellow' }
            ]);
            expect(fourPlayers).toHaveLength(4);
        });

        it('should throw error for 0 players', () => {
            expect(() => PlayerImpl.createPlayers([])).toThrow('Invalid number of players');
        });

        it('should throw error for more than 4 players', () => {
            const configs: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' },
                { isAI: false, color: 'green' },
                { isAI: false, color: 'yellow' },
                { isAI: false, color: 'red' } // 5th player
            ];

            expect(() => PlayerImpl.createPlayers(configs)).toThrow('Invalid number of players');
        });

        it('should throw error for duplicate colors', () => {
            const configs: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'red' } // duplicate
            ];

            expect(() => PlayerImpl.createPlayers(configs)).toThrow('unique color');
        });
    });
});
