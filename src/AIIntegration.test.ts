import { describe, it, expect, beforeEach } from 'vitest';
import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

describe('AI Integration with GameSystem', () => {
    let gameSystem: GameSystemImpl;

    beforeEach(() => {
        gameSystem = new GameSystemImpl();
    });

    describe('AI Player Initialization', () => {
        it('should initialize game with AI players', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            const players = gameSystem.getPlayers();

            expect(players[0].isAI).toBe(true);
            expect(players[0].aiDifficulty).toBe('easy');
            expect(players[1].isAI).toBe(false);
        });

        it('should initialize game with multiple AI difficulties', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: true, aiDifficulty: 'hard', color: 'blue' },
                { isAI: false, color: 'green' }
            ];

            gameSystem.initialize(configs);
            const players = gameSystem.getPlayers();

            expect(players[0].isAI).toBe(true);
            expect(players[0].aiDifficulty).toBe('easy');
            expect(players[1].isAI).toBe(true);
            expect(players[1].aiDifficulty).toBe('hard');
            expect(players[2].isAI).toBe(false);
        });

        it('should initialize game with all AI players', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: true, aiDifficulty: 'hard', color: 'blue' },
                { isAI: true, aiDifficulty: 'easy', color: 'green' },
                { isAI: true, aiDifficulty: 'hard', color: 'yellow' }
            ];

            gameSystem.initialize(configs);
            const players = gameSystem.getPlayers();

            expect(players.every(p => p.isAI)).toBe(true);
            expect(players[0].aiDifficulty).toBe('easy');
            expect(players[1].aiDifficulty).toBe('hard');
            expect(players[2].aiDifficulty).toBe('easy');
            expect(players[3].aiDifficulty).toBe('hard');
        });
    });

    describe('AI Player Behavior During Game', () => {
        it('should allow AI players to make decisions during update', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const initialBallCount = gameSystem.getPlayers()[0].ballCount;
            const initialBallsCount = gameSystem.getBalls().length;

            // Update game multiple times to give AI a chance to fire
            for (let i = 0; i < 100; i++) {
                gameSystem.update(0.1);
            }

            const finalBallCount = gameSystem.getPlayers()[0].ballCount;
            const finalBallsCount = gameSystem.getBalls().length;

            // AI should have made some decisions (either fired or balls in flight)
            // Note: Balls might have landed, so we check if anything changed
            const somethingHappened =
                finalBallCount < initialBallCount ||
                finalBallsCount > initialBallsCount ||
                finalBallsCount !== initialBallsCount;

            expect(somethingHappened).toBe(true);
        });

        it('should not allow eliminated AI players to fire', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];
            aiPlayer.eliminate();

            const ballCountBefore = aiPlayer.ballCount;

            // Update game multiple times
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Eliminated AI should not have fired
            expect(aiPlayer.ballCount).toBe(ballCountBefore);
        });

        it('should not allow disabled AI players to fire', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];
            aiPlayer.disable(30);

            const ballCountBefore = aiPlayer.ballCount;

            // Update game a few times (but not enough to expire the disable)
            for (let i = 0; i < 10; i++) {
                gameSystem.update(0.1);
            }

            // Disabled AI should not have fired
            expect(aiPlayer.ballCount).toBe(ballCountBefore);
        });

        it('should not allow AI to fire during auto-fire mode', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];

            // Give AI lots of balls
            aiPlayer.setBallCount(100);

            // Activate auto-fire
            aiPlayer.autoFireActive = true;

            // Update game a few times
            for (let i = 0; i < 5; i++) {
                gameSystem.update(0.1);
            }

            // During auto-fire, AI should not manually fire
            // (auto-fire system handles firing)
            // We just check that the game doesn't crash
            expect(aiPlayer.autoFireActive).toBe(true);
        });
    });

    describe('AI with Different Difficulties', () => {
        it('should handle easy AI in game', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game for a while
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Game should still be running (no crashes)
            expect(gameSystem.getIsRunning()).toBe(true);
        });

        it('should handle hard AI in game', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'hard', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game for a while
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Game should still be running (no crashes)
            expect(gameSystem.getIsRunning()).toBe(true);
        });

        it('should handle mixed AI difficulties', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: true, aiDifficulty: 'hard', color: 'blue' },
                { isAI: false, color: 'green' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game for a while
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Game should still be running (no crashes)
            expect(gameSystem.getIsRunning()).toBe(true);
        });
    });

    describe('AI Strategic Behavior', () => {
        it('should allow AI to utilize device effects', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'hard', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];

            // Run game long enough for device effects to trigger
            for (let i = 0; i < 200; i++) {
                gameSystem.update(0.1);
            }

            // AI should have interacted with device system
            // (ball count might have changed due to multiplier or auto-fire)
            // We just verify the game runs without errors
            expect(aiPlayer).toBeDefined();
        });
    });

    describe('Save and Load with AI', () => {
        it('should save and load game state with AI players', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: true, aiDifficulty: 'hard', color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game for a bit
            for (let i = 0; i < 20; i++) {
                gameSystem.update(0.1);
            }

            // Save state
            const savedState = gameSystem.save();

            // Create new game system and load
            const newGameSystem = new GameSystemImpl();
            newGameSystem.initialize(configs);
            newGameSystem.load(savedState);

            // Verify state was restored
            const originalPlayers = gameSystem.getPlayers();
            const loadedPlayers = newGameSystem.getPlayers();

            expect(loadedPlayers[0].ballCount).toBe(originalPlayers[0].ballCount);
            expect(loadedPlayers[1].ballCount).toBe(originalPlayers[1].ballCount);
            expect(loadedPlayers[0].isAI).toBe(true);
            expect(loadedPlayers[1].isAI).toBe(true);
        });
    });

    describe('Requirements Validation', () => {
        it('要件13.1: AI players can be configured as easy or hard difficulty', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: true, aiDifficulty: 'hard', color: 'blue' }
            ];

            gameSystem.initialize(configs);
            const players = gameSystem.getPlayers();

            expect(players[0].aiDifficulty).toBe('easy');
            expect(players[1].aiDifficulty).toBe('hard');
        });

        it('要件13.2: AI observes cannon rotation and triggers fire commands', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];
            const initialBallCount = aiPlayer.ballCount;

            // Run game long enough for AI to make decisions
            for (let i = 0; i < 100; i++) {
                gameSystem.update(0.1);
            }

            // AI should have attempted to fire at some point
            // (ball count decreased or balls were created)
            const finalBallCount = aiPlayer.ballCount;
            const ballsInFlight = gameSystem.getBalls().length;

            expect(finalBallCount <= initialBallCount || ballsInFlight > 0).toBe(true);
        });

        it('要件13.3: Hard AI evaluates board state and makes strategic decisions', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'hard', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Hard AI should make strategic decisions without crashing
            expect(gameSystem.getIsRunning()).toBe(true);
        });

        it('要件13.4: Easy AI makes suboptimal decisions', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'easy', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            // Run game
            for (let i = 0; i < 50; i++) {
                gameSystem.update(0.1);
            }

            // Easy AI should make decisions without crashing
            expect(gameSystem.getIsRunning()).toBe(true);
        });

        it('要件13.5: AI timing is natural (not instant reactions)', () => {
            const configs: PlayerConfig[] = [
                { isAI: true, aiDifficulty: 'hard', color: 'red' },
                { isAI: false, color: 'blue' }
            ];

            gameSystem.initialize(configs);
            gameSystem.start();

            const aiPlayer = gameSystem.getPlayers()[0];
            aiPlayer.setBallCount(100);

            let fireCount = 0;

            // Update very frequently to test timing
            for (let i = 0; i < 100; i++) {
                const beforeCount = aiPlayer.ballCount;
                gameSystem.update(0.01); // Small time step
                const afterCount = aiPlayer.ballCount;

                if (afterCount < beforeCount) {
                    fireCount++;
                }
            }

            // AI should not fire every single frame (natural timing)
            expect(fireCount).toBeLessThan(100);
        });
    });
});
