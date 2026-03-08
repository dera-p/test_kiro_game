import { describe, it, expect } from 'vitest';
import { applyMultiplierEffect, MAX_BALL_COUNT } from './DeviceEffects';

describe('DeviceEffects', () => {
    describe('applyMultiplierEffect - 要件6.1, 6.2, 6.3: ✖️2エリアの効果', () => {
        describe('✖️2倍率', () => {
            it('玉数が1の場合、2倍になる', () => {
                const result = applyMultiplierEffect(1, 'x2');
                expect(result).toBe(2);
            });

            it('玉数が5の場合、10になる', () => {
                const result = applyMultiplierEffect(5, 'x2');
                expect(result).toBe(10);
            });

            it('玉数が100の場合、200になる', () => {
                const result = applyMultiplierEffect(100, 'x2');
                expect(result).toBe(200);
            });

            it('玉数が0の場合、0のまま', () => {
                const result = applyMultiplierEffect(0, 'x2');
                expect(result).toBe(0);
            });
        });

        describe('✖️3倍率（ルーレット効果）', () => {
            it('玉数が1の場合、3倍になる', () => {
                const result = applyMultiplierEffect(1, 'x3');
                expect(result).toBe(3);
            });

            it('玉数が10の場合、30になる', () => {
                const result = applyMultiplierEffect(10, 'x3');
                expect(result).toBe(30);
            });
        });

        describe('✖️4倍率（ルーレット効果）', () => {
            it('玉数が1の場合、4倍になる', () => {
                const result = applyMultiplierEffect(1, 'x4');
                expect(result).toBe(4);
            });

            it('玉数が10の場合、40になる', () => {
                const result = applyMultiplierEffect(10, 'x4');
                expect(result).toBe(40);
            });
        });

        describe('上限1兆の制限 - 要件6.2, 6.3', () => {
            it('5000億を2倍すると1兆になる（上限に達する）', () => {
                const result = applyMultiplierEffect(500_000_000_000, 'x2');
                expect(result).toBe(MAX_BALL_COUNT);
            });

            it('6000億を2倍すると1兆に制限される（上限を超える）', () => {
                const result = applyMultiplierEffect(600_000_000_000, 'x2');
                expect(result).toBe(MAX_BALL_COUNT);
            });

            it('1兆を2倍しても1兆のまま', () => {
                const result = applyMultiplierEffect(MAX_BALL_COUNT, 'x2');
                expect(result).toBe(MAX_BALL_COUNT);
            });

            it('4000億を3倍すると1兆に制限される', () => {
                const result = applyMultiplierEffect(400_000_000_000, 'x3');
                expect(result).toBe(MAX_BALL_COUNT);
            });

            it('3000億を4倍すると1兆に制限される', () => {
                const result = applyMultiplierEffect(300_000_000_000, 'x4');
                expect(result).toBe(MAX_BALL_COUNT);
            });

            it('上限ギリギリの値（5×10^11）を2倍すると1兆になる', () => {
                const result = applyMultiplierEffect(5e11, 'x2');
                expect(result).toBe(MAX_BALL_COUNT);
            });
        });

        describe('エッジケース', () => {
            it('非常に小さい値でも正しく倍増する', () => {
                const result = applyMultiplierEffect(0.5, 'x2');
                expect(result).toBe(1);
            });

            it('大きな値でも上限を超えない', () => {
                const result = applyMultiplierEffect(999_999_999_999, 'x2');
                expect(result).toBe(MAX_BALL_COUNT);
            });
        });
    });

    describe('MAX_BALL_COUNT定数', () => {
        it('1兆（1,000,000,000,000）である', () => {
            expect(MAX_BALL_COUNT).toBe(1_000_000_000_000);
        });
    });
});
