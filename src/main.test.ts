import { describe, it, expect, beforeEach } from 'vitest';
import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

/**
 * main.tsの統合テスト
 * UIロジックとGameSystemの連携を検証
 */
describe('Main Integration', () => {
    let gameSystem: GameSystemImpl;

    beforeEach(() => {
        gameSystem = new GameSystemImpl();
    });

    describe('Game Initialization', () => {
        it('should initialize game with 2 players', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: true, aiDifficulty: 'easy' }
            ];

            gameSystem.initialize(playerConfigs);
            const players = gameSystem.getPlayers();

            expect(players).toHaveLength(2);
            expect(players[0].color).toBe('red');
            expect(players[0].isAI).toBe(false);
            expect(players[1].color).toBe('blue');
            expect(players[1].isAI).toBe(true);
            expect(players[1].aiDifficulty).toBe('easy');
        });

        it('should initialize game with 4 players with mixed AI settings', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: true, aiDifficulty: 'easy' },
                { color: 'green', isAI: true, aiDifficulty: 'hard' },
                { color: 'yellow', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            const players = gameSystem.getPlayers();

            expect(players).toHaveLength(4);
            expect(players[0].isAI).toBe(false);
            expect(players[1].isAI).toBe(true);
            expect(players[1].aiDifficulty).toBe('easy');
            expect(players[2].isAI).toBe(true);
            expect(players[2].aiDifficulty).toBe('hard');
            expect(players[3].isAI).toBe(false);
        });
    });

    describe('Game Loop', () => {
        it('should update game state over time', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const initialTime = gameSystem.getElapsedTime();
            gameSystem.update(0.1); // 100ms
            const updatedTime = gameSystem.getElapsedTime();

            expect(updatedTime).toBeGreaterThan(initialTime);
        });

        it('should rotate cannons during update', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const players = gameSystem.getPlayers();
            const initialAngle = players[0].cannon.angle;

            gameSystem.update(0.1);

            const updatedAngle = players[0].cannon.angle;
            expect(updatedAngle).not.toBe(initialAngle);
        });
    });

    describe('Player Actions', () => {
        it('should fire ball when player has balls', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const players = gameSystem.getPlayers();
            const initialBallCount = players[0].ballCount;

            const ball = gameSystem.fire(players[0].id);

            expect(ball).not.toBeNull();
            expect(players[0].ballCount).toBe(initialBallCount - 1);
        });

        it('should not fire when player has no balls', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const players = gameSystem.getPlayers();
            players[0].setBallCount(0);

            const ball = gameSystem.fire(players[0].id);

            expect(ball).toBeNull();
        });
    });

    describe('Save and Load', () => {
        it('should save and restore game state', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: true, aiDifficulty: 'hard' }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();
            gameSystem.update(1.0);

            const savedState = gameSystem.save();

            // Create new game system, initialize, then load
            const newGameSystem = new GameSystemImpl();
            newGameSystem.initialize(playerConfigs);
            newGameSystem.load(savedState);

            expect(newGameSystem.getElapsedTime()).toBe(gameSystem.getElapsedTime());
            expect(newGameSystem.getPlayers()).toHaveLength(2);
            expect(newGameSystem.getPlayers()[0].color).toBe('red');
            expect(newGameSystem.getPlayers()[1].color).toBe('blue');
        });

        it('should preserve player states in save/load', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const players = gameSystem.getPlayers();
            players[0].setBallCount(100);
            players[0].activateBarrier(30);

            const savedState = gameSystem.save();
            const newGameSystem = new GameSystemImpl();
            newGameSystem.initialize(playerConfigs);
            newGameSystem.load(savedState);

            const loadedPlayers = newGameSystem.getPlayers();
            expect(loadedPlayers[0].ballCount).toBe(100);
            expect(loadedPlayers[0].barrierActive).toBe(true);
        });
    });

    describe('Rendering Data', () => {
        it('should provide board data for rendering', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            const board = gameSystem.getBoard();

            expect(board).toBeDefined();
            expect(board.getTile(0, 0)).toBeDefined();
        });

        it('should provide player data for rendering', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            const players = gameSystem.getPlayers();

            expect(players).toHaveLength(2);
            expect(players[0].cannon).toBeDefined();
            expect(players[0].cannon.angle).toBeDefined();
            expect(players[0].cannon.position).toBeDefined();
        });

        it('should provide ball data for rendering', () => {
            const playerConfigs: PlayerConfig[] = [
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false }
            ];

            gameSystem.initialize(playerConfigs);
            gameSystem.start();

            const players = gameSystem.getPlayers();
            gameSystem.fire(players[0].id);

            const balls = gameSystem.getBalls();
            expect(balls.length).toBeGreaterThan(0);
            expect(balls[0].position).toBeDefined();
            expect(balls[0].playerId).toBe(players[0].id);
        });
    });
});
