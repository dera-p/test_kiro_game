import { describe, it, expect } from 'vitest';
import {
    ROULETTE_WHEEL_SLICES,
    calculateWheelTargetRotation,
    getCardVisualMeta,
    getEffectDescriptionBanner,
    getColorHex,
} from './CardAndRouletteMeta';

describe('CardAndRouletteMeta UI Module', () => {
    it('should define all 10 roulette wheel slices', () => {
        expect(ROULETTE_WHEEL_SLICES).toHaveLength(10);
        const effects = ROULETTE_WHEEL_SLICES.map(s => s.effect);
        expect(effects).toEqual([
            'plus1',
            'plus50',
            'x3',
            'barrier',
            'plus100',
            'disabled',
            'x4',
            'steal',
            'plus150',
            'cross'
        ]);
    });

    it('should calculate exact stopping angle so each slice stops at top pointer', () => {
        let currentDeg = 0;
        const sliceDeg = 360 / ROULETTE_WHEEL_SLICES.length;
        ROULETTE_WHEEL_SLICES.forEach((slice, index) => {
            const nextDeg = calculateWheelTargetRotation(currentDeg, slice.effect, 4);
            // 少なくとも4回転(1440度)以上進んでいること
            expect(nextDeg - currentDeg).toBeGreaterThan(1440);
            // 停止後の角度 mod 360 が (-index * 36) mod 360 と一致すること
            const expectedMod = ((-index * sliceDeg) % 360 + 360) % 360;
            const actualMod = ((nextDeg % 360) + 360) % 360;
            expect(actualMod).toBeCloseTo(expectedMod, 5);
            currentDeg = nextDeg;
        });
    });

    it('should return distinct visual metadata for all 10 card types', () => {
        for (const slice of ROULETTE_WHEEL_SLICES) {
            const meta = getCardVisualMeta(slice.effect);
            expect(meta.topLabel.length).toBeGreaterThan(0);
            expect(meta.mainIcon.length).toBeGreaterThan(0);
            expect(meta.bottomLabel.length).toBeGreaterThan(0);
            expect(meta.gradient).toContain('linear-gradient');
            expect(meta.border).toMatch(/^#/);
        }
    });

    it('should return banner HTML for each roulette effect', () => {
        expect(getEffectDescriptionBanner('plus50')).toContain('+50');
        expect(getEffectDescriptionBanner('barrier')).toContain('SHIELD');
        expect(getEffectDescriptionBanner('disabled')).toContain('STUN');
        expect(getEffectDescriptionBanner('steal')).toContain('STEAL');
        expect(getEffectDescriptionBanner('cross')).toContain('CROSS SPEAR');
    });

    it('should darken hex color when barrier is active', () => {
        expect(getColorHex('#22c55e', false)).toBe('#22c55e');
        const darkened = getColorHex('#22c55e', true);
        expect(darkened).not.toBe('#22c55e');
        expect(darkened).toMatch(/^#[0-9a-f]{6}$/);
    });
});
