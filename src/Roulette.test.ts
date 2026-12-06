import { describe, it, expect } from 'vitest';
import { Roulette } from './Roulette';
import type { RouletteEffect } from './types/core';

describe('Roulette', () => {
    describe('spin()', () => {
        it('should return one of the ten valid effects', () => {
            const roulette = new Roulette();
            const validEffects: RouletteEffect[] = ["x3", "x4", "barrier", "disabled", "plus50", "plus100", "plus150", "steal", "plus1", "cross"];

            const result = roulette.spin();

            expect(validEffects).toContain(result);
        });

        it('should return different effects over multiple spins (probabilistic)', () => {
            const roulette = new Roulette();
            const results = new Set<RouletteEffect>();

            // Spin 100 times to get a good sample
            for (let i = 0; i < 100; i++) {
                results.add(roulette.spin());
            }

            // With 100 spins, we should get at least 2 different effects
            // (probability of getting only 1 effect is extremely low: (1/4)^100)
            expect(results.size).toBeGreaterThanOrEqual(2);
        });

        it('should return all four effects over many spins (probabilistic)', () => {
            const roulette = new Roulette();
            const results = new Set<RouletteEffect>();

            // Spin 1000 times to ensure we get all effects
            for (let i = 0; i < 1000; i++) {
                results.add(roulette.spin());
            }

            // With 1000 spins, we should get all 10 effects
            expect(results.size).toBe(10);
            expect(results.has("x3")).toBe(true);
            expect(results.has("x4")).toBe(true);
            expect(results.has("barrier")).toBe(true);
            expect(results.has("disabled")).toBe(true);
            expect(results.has("plus50")).toBe(true);
            expect(results.has("plus100")).toBe(true);
            expect(results.has("plus150")).toBe(true);
            expect(results.has("steal")).toBe(true);
            expect(results.has("plus1")).toBe(true);
            expect(results.has("cross")).toBe(true);
        });
    });
});
