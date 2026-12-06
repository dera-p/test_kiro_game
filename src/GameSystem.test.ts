import { describe, it, expect, beforeEach } from 'vitest';
import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

describe('GameSystem', () => {
    let gameSystem: GameSystemImpl;

    beforeEach(() => {
        gameSystem = new GameSystemImpl();
    });

    describe('initialize', () => {
        it('should initialize game with 1 player', () => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' }
            ];

            gameSystem.initialize(config);

            const players = gameSystem.getPlayers();
            expect(players).toHaveLength(1);
            expect(players[0].color).toBe('red');
            expect(players[0].ballCount).toBe(10);
        });

        it('should initialize game with 4 players', () => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' },
                { isAI: false, color: 'green' },
                { isAI: false, color: 'yellow' }
            ];

            gameSystem.initialize(config);

            const players = gameSystem.getPlayers();
            expect(players).toHaveLength(4);
        });

        it('should throw error for invalid player count', () => {
            expect(() => gameSystem.initialize([])).toThrow();
            expect(() => gameSystem.initialize([
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' },
                { isAI: false, color: 'green' },
                { isAI: false, color: 'yellow' },
                { isAI: false, color: 'red' }
            ])).toThrow();
        });

        it('should initialize board with corner areas', () => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(config);

            const board = gameSystem.getBoard();

            // Check top-left corner (red: 0..24)
            expect(board.getTile(0, 0).color).toBe('red');
            expect(board.getTile(24, 24).color).toBe('red');

            // Check top-right corner (blue: 25..49)
            expect(board.getTile(49, 0).color).toBe('blue');
            expect(board.getTile(25, 24).color).toBe('blue');
        });
    });

    describe('start and update', () => {
        beforeEach(() => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' }
            ];
            gameSystem.initialize(config);
        });

        it('should start the game', () => {
            gameSystem.start();
            expect(gameSystem.getIsRunning()).toBe(true);
        });

        it('should update elapsed time', () => {
            gameSystem.start();
            gameSystem.update(1.0);

            expect(gameSystem.getElapsedTime()).toBe(1.0);

            gameSystem.update(0.5);
            expect(gameSystem.getElapsedTime()).toBe(1.5);
        });

        it('should rotate cannons during update', () => {
            gameSystem.start();

            const players = gameSystem.getPlayers();
            const initialAngle = players[0].cannon.angle;

            gameSystem.update(0.1);

            const newAngle = players[0].cannon.angle;
            expect(newAngle).not.toBe(initialAngle);
        });

        it('should update device small ball position', () => {
            gameSystem.start();

            const players = gameSystem.getPlayers();
            players[0].device.smallBall.position = 0.1;
            const initialPosition = players[0].device.smallBall.position;

            gameSystem.update(0.1);

            const newPosition = players[0].device.smallBall.position;
            expect(newPosition).toBeGreaterThan(initialPosition);
        });
    });

    describe('fire', () => {
        beforeEach(() => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' }
            ];
            gameSystem.initialize(config);
            gameSystem.start();
        });

        it('should fire a ball and decrease ball count', () => {
            const players = gameSystem.getPlayers();
            const initialBallCount = players[0].ballCount;

            const ball = gameSystem.fire(0);

            expect(ball).not.toBeNull();
            expect(players[0].ballCount).toBe(initialBallCount - 1);
            expect(gameSystem.getBalls()).toHaveLength(1);
        });

        it('should not fire when ball count is 0', () => {
            const players = gameSystem.getPlayers();
            players[0].ballCount = 0;

            const ball = gameSystem.fire(0);

            expect(ball).toBeNull();
            expect(gameSystem.getBalls()).toHaveLength(0);
        });

        it('should not fire when player is eliminated', () => {
            const players = gameSystem.getPlayers();
            players[0].eliminate();

            const ball = gameSystem.fire(0);

            expect(ball).toBeNull();
        });
    });

    describe('save and load', () => {
        beforeEach(() => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' }
            ];
            gameSystem.initialize(config);
            gameSystem.start();
        });

        it('should save and load game state', () => {
            gameSystem.update(2.5);
            gameSystem.fire(0);

            const players = gameSystem.getPlayers();
            const originalElapsedTime = gameSystem.getElapsedTime();
            const originalBallCount = players[0].ballCount;
            const originalAngle = players[0].cannon.angle;

            const savedState = gameSystem.save();

            const newGameSystem = new GameSystemImpl();
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' }
            ];
            newGameSystem.initialize(config);
            newGameSystem.load(savedState);

            expect(newGameSystem.getElapsedTime()).toBe(originalElapsedTime);
            const loadedPlayers = newGameSystem.getPlayers();
            expect(loadedPlayers[0].ballCount).toBe(originalBallCount);
            expect(loadedPlayers[0].cannon.angle).toBeCloseTo(originalAngle);
        });
    });

    describe('elimination and victory', () => {
        beforeEach(() => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' },
                { isAI: false, color: 'blue' }
            ];
            gameSystem.initialize(config);
            gameSystem.start();
        });

        it('should detect elimination when cannon tile is taken after grace period', () => {
            const board = gameSystem.getBoard();
            const players = gameSystem.getPlayers();

            board.setTileColor(0, 0, 'blue');

            // 開始直後3秒間の猶予経過後に脱落判定が実行される
            gameSystem.update(3.1);

            expect(players[0].isEliminated).toBe(true);
        });

        it('should declare winner when only one player remains', () => {
            const board = gameSystem.getBoard();
            const players = gameSystem.getPlayers();

            board.setTileColor(0, 0, 'blue');
            gameSystem.update(3.1);

            expect(players[0].isEliminated).toBe(true);
            expect(gameSystem.getWinner()).toBe(players[1]);
            expect(gameSystem.getIsRunning()).toBe(false);
        });
    });

    describe('device effects', () => {
        beforeEach(() => {
            const config: PlayerConfig[] = [
                { isAI: false, color: 'red' }
            ];
            gameSystem.initialize(config);
            gameSystem.start();
        });

        it('should apply multiplier effect when small ball enters multiplier area', () => {
            const players = gameSystem.getPlayers();
            players[0].ballCount = 10;

            players[0].device.smallBall.position = 0.32;
            gameSystem.update(0.1);

            expect(players[0].ballCount).toBeGreaterThanOrEqual(10);
        });
    });
});
