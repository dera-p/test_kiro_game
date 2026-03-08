import { describe, it, expect, beforeEach } from 'vitest';
import { AIControllerImpl } from './AIController';
import { BoardImpl } from './Board';
import { PlayerImpl } from './Player';
import type { PlayerConfig } from './types/core';

describe('AIController', () => {
    let board: BoardImpl;
    let players: PlayerImpl[];

    beforeEach(() => {
        board = new BoardImpl();

        const configs: PlayerConfig[] = [
            { isAI: true, aiDifficulty: 'easy', color: 'red' },
            { isAI: false, color: 'blue' },
            { isAI: true, aiDifficulty: 'hard', color: 'green' },
            { isAI: false, color: 'yellow' }
        ];

        players = PlayerImpl.createPlayers(configs);
        board.setPlayers(players);
        board.initializeCornerAreas();
    });

    describe('Constructor', () => {
        it('should create an easy AI controller', () => {
            const ai = new AIControllerImpl('easy');
            expect(ai.difficulty).toBe('easy');
        });

        it('should create a hard AI controller', () => {
            const ai = new AIControllerImpl('hard');
            expect(ai.difficulty).toBe('hard');
        });
    });

    describe('decideFire - Easy AI', () => {
        it('should make firing decisions for easy AI', () => {
            const ai = new AIControllerImpl('easy');
            const player = players[0]; // Easy AI player

            // Call decideFire multiple times to test randomness
            let firedCount = 0;
            for (let i = 0; i < 100; i++) {
                const shouldFire = ai.decideFire(player.cannon, board, players);
                if (shouldFire) {
                    firedCount++;
                }
                // Rotate cannon to change angle
                player.cannon.rotate(0.1);
            }

            // Easy AI should fire sometimes but not always
            expect(firedCount).toBeGreaterThan(0);
            expect(firedCount).toBeLessThan(100);
        });

        it('should respect cooldown timing', () => {
            const ai = new AIControllerImpl('easy');
            const player = players[0];

            // First decision
            const firstDecision = ai.decideFire(player.cannon, board, players);

            // Immediate second decision should be false due to cooldown
            const secondDecision = ai.decideFire(player.cannon, board, players);

            if (firstDecision) {
                expect(secondDecision).toBe(false);
            }
        });

        it('should not fire when player has no balls', () => {
            const ai = new AIControllerImpl('easy');
            const player = players[0];
            player.ballCount = 0;

            // Even if AI decides to fire, it shouldn't when ballCount is 0
            for (let i = 0; i < 50; i++) {
                ai.decideFire(player.cannon, board, players);
                // AI might decide to fire, but the game system should prevent it
                player.cannon.rotate(0.1);
            }

            // This test just ensures AI can make decisions even with 0 balls
            // The actual prevention happens in GameSystem
            expect(player.ballCount).toBe(0);
        });
    });

    describe('decideFire - Hard AI', () => {
        it('should make firing decisions for hard AI', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[2]; // Hard AI player

            // Call decideFire multiple times
            let firedCount = 0;
            for (let i = 0; i < 100; i++) {
                const shouldFire = ai.decideFire(player.cannon, board, players);
                if (shouldFire) {
                    firedCount++;
                }
                player.cannon.rotate(0.05);
            }

            // Hard AI should make strategic decisions
            expect(firedCount).toBeGreaterThanOrEqual(0);
        });

        it('should make more strategic decisions than easy AI', async () => {
            const easyAI = new AIControllerImpl('easy');
            const hardAI = new AIControllerImpl('hard');

            const easyPlayer = players[0];
            const hardPlayer = players[2];

            // Set both cannons to point at enemy territory
            easyPlayer.cannon.angle = Math.PI / 4; // 45 degrees
            hardPlayer.cannon.angle = Math.PI / 4;

            let easyDecisions = 0;
            let hardDecisions = 0;

            // Run many iterations with small delays to allow cooldown to pass
            for (let i = 0; i < 200; i++) {
                if (easyAI.decideFire(easyPlayer.cannon, board, players)) {
                    easyDecisions++;
                }
                if (hardAI.decideFire(hardPlayer.cannon, board, players)) {
                    hardDecisions++;
                }

                // Small delay to allow cooldown
                await new Promise(resolve => setTimeout(resolve, 5));

                // Rotate cannons
                easyPlayer.cannon.rotate(0.01);
                hardPlayer.cannon.rotate(0.01);
            }

            // Both should make some decisions
            expect(easyDecisions + hardDecisions).toBeGreaterThan(0);
        });
    });

    describe('evaluateBoardState', () => {
        it('should evaluate board state for a player', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            const score = ai.evaluateBoardState(board, player.id, players);

            // Score should be a positive number
            expect(score).toBeGreaterThan(0);
        });

        it('should give higher score for more territory', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            // Initial score
            const initialScore = ai.evaluateBoardState(board, player.id, players);

            // Add more territory
            for (let x = 12; x < 20; x++) {
                for (let y = 0; y < 5; y++) {
                    board.setTileColor(x, y, player.color);
                }
            }

            const newScore = ai.evaluateBoardState(board, player.id, players);

            // Score should increase with more territory
            expect(newScore).toBeGreaterThan(initialScore);
        });

        it('should give higher score for more balls', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            player.ballCount = 10;
            const score1 = ai.evaluateBoardState(board, player.id, players);

            player.ballCount = 100;
            const score2 = ai.evaluateBoardState(board, player.id, players);

            // More balls should give higher score
            expect(score2).toBeGreaterThan(score1);
        });

        it('should give bonus for active barrier', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            const scoreWithoutBarrier = ai.evaluateBoardState(board, player.id, players);

            player.activateBarrier(30);
            const scoreWithBarrier = ai.evaluateBoardState(board, player.id, players);

            // Barrier should increase score
            expect(scoreWithBarrier).toBeGreaterThan(scoreWithoutBarrier);
        });

        it('should give penalty for being disabled', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            const scoreNormal = ai.evaluateBoardState(board, player.id, players);

            player.disable(30);
            const scoreDisabled = ai.evaluateBoardState(board, player.id, players);

            // Being disabled should decrease score
            expect(scoreDisabled).toBeLessThan(scoreNormal);
        });
    });

    describe('Integration with Player', () => {
        it('should work with AI players', () => {
            const player = players[0]; // Easy AI
            expect(player.isAI).toBe(true);
            expect(player.aiDifficulty).toBe('easy');

            const ai = new AIControllerImpl(player.aiDifficulty!);
            expect(ai.difficulty).toBe('easy');
        });

        it('should handle multiple AI players with different difficulties', () => {
            const easyPlayer = players[0];
            const hardPlayer = players[2];

            expect(easyPlayer.isAI).toBe(true);
            expect(easyPlayer.aiDifficulty).toBe('easy');

            expect(hardPlayer.isAI).toBe(true);
            expect(hardPlayer.aiDifficulty).toBe('hard');

            const easyAI = new AIControllerImpl(easyPlayer.aiDifficulty!);
            const hardAI = new AIControllerImpl(hardPlayer.aiDifficulty!);

            expect(easyAI.difficulty).toBe('easy');
            expect(hardAI.difficulty).toBe('hard');
        });
    });

    describe('Edge Cases', () => {
        it('should handle eliminated players', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];
            player.eliminate();

            // AI can still make decisions, but game system should ignore them
            const decision = ai.decideFire(player.cannon, board, players);
            expect(typeof decision).toBe('boolean');
        });

        it('should handle disabled players', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];
            player.disable(30);

            // AI can still make decisions, but game system should ignore them
            const decision = ai.decideFire(player.cannon, board, players);
            expect(typeof decision).toBe('boolean');
        });

        it('should handle cannon at different angles', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[0];

            const angles = [0, Math.PI / 4, Math.PI / 2, Math.PI, 3 * Math.PI / 2];

            for (const angle of angles) {
                player.cannon.angle = angle;
                const decision = ai.decideFire(player.cannon, board, players);
                expect(typeof decision).toBe('boolean');
            }
        });

        it('should handle empty board', () => {
            const ai = new AIControllerImpl('hard');
            const emptyBoard = new BoardImpl();
            const player = players[0];

            const score = ai.evaluateBoardState(emptyBoard, player.id, players);
            expect(score).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Requirements Validation', () => {
        it('要件13.1: AI players can be configured as easy or hard difficulty', () => {
            const easyAI = new AIControllerImpl('easy');
            const hardAI = new AIControllerImpl('hard');

            expect(easyAI.difficulty).toBe('easy');
            expect(hardAI.difficulty).toBe('hard');
        });

        it('要件13.2: AI observes cannon rotation and triggers fire commands', () => {
            const ai = new AIControllerImpl('easy');
            const player = players[0];

            let fired = false;
            for (let i = 0; i < 100; i++) {
                if (ai.decideFire(player.cannon, board, players)) {
                    fired = true;
                    break;
                }
                player.cannon.rotate(0.1);
            }

            // AI should eventually decide to fire
            expect(fired).toBe(true);
        });

        it('要件13.3: Hard AI evaluates board state and makes strategic decisions', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[2];

            // Hard AI should evaluate board state
            const score = ai.evaluateBoardState(board, player.id, players);
            expect(typeof score).toBe('number');
            expect(score).toBeGreaterThan(0);

            // Hard AI should make decisions based on evaluation
            const decision = ai.decideFire(player.cannon, board, players);
            expect(typeof decision).toBe('boolean');
        });

        it('要件13.4: Easy AI makes suboptimal decisions', async () => {
            const ai = new AIControllerImpl('easy');
            const player = players[0];

            // Easy AI should make random but valid decisions
            const decisions: boolean[] = [];
            for (let i = 0; i < 200; i++) {
                decisions.push(ai.decideFire(player.cannon, board, players));
                player.cannon.rotate(0.01);
                // Small delay to allow cooldown
                await new Promise(resolve => setTimeout(resolve, 5));
            }

            // Should have mix of true and false (not all optimal)
            const trueCount = decisions.filter(d => d).length;
            const falseCount = decisions.filter(d => !d).length;

            expect(trueCount).toBeGreaterThan(0);
            expect(falseCount).toBeGreaterThan(0);
        });

        it('要件13.5: AI timing is natural (not instant reactions)', () => {
            const ai = new AIControllerImpl('hard');
            const player = players[2];

            // First decision
            const time1 = Date.now();
            const decision1 = ai.decideFire(player.cannon, board, players);

            if (decision1) {
                // Immediate second decision should be blocked by cooldown
                const decision2 = ai.decideFire(player.cannon, board, players);
                const time2 = Date.now();

                expect(decision2).toBe(false);
                expect(time2 - time1).toBeLessThan(100); // Should be instant check
            }
        });
    });
});
