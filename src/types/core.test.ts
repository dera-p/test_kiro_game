import { describe, it, expect } from 'vitest';
import type {
    Position,
    Vector2,
    PlayerColor,
    MultiplierType,
    DeviceArea,
    RouletteEffect,
    PlayerConfig,
} from './core';

describe('Core Types', () => {
    it('should define Position type correctly', () => {
        const position: Position = { x: 10, y: 20 };
        expect(position.x).toBe(10);
        expect(position.y).toBe(20);
    });

    it('should define Vector2 type correctly', () => {
        const vector: Vector2 = { x: 1.5, y: -2.3 };
        expect(vector.x).toBe(1.5);
        expect(vector.y).toBe(-2.3);
    });

    it('should define PlayerColor type correctly', () => {
        const colors: PlayerColor[] = ['red', 'blue', 'green', 'yellow'];
        expect(colors).toHaveLength(4);
    });

    it('should define MultiplierType type correctly', () => {
        const multipliers: MultiplierType[] = ['x2', 'x3', 'x4'];
        expect(multipliers).toHaveLength(3);
    });

    it('should define DeviceArea type correctly', () => {
        const areas: DeviceArea[] = ['multiplier', 'auto_fire', 'spin'];
        expect(areas).toHaveLength(3);
    });

    it('should define RouletteEffect type correctly', () => {
        const effects: RouletteEffect[] = ['x3', 'x4', 'barrier', 'disabled'];
        expect(effects).toHaveLength(4);
    });

    it('should define PlayerConfig type correctly', () => {
        const humanConfig: PlayerConfig = {
            isAI: false,
            color: 'red',
        };
        expect(humanConfig.isAI).toBe(false);
        expect(humanConfig.color).toBe('red');

        const aiConfig: PlayerConfig = {
            isAI: true,
            aiDifficulty: 'hard',
            color: 'blue',
        };
        expect(aiConfig.isAI).toBe(true);
        expect(aiConfig.aiDifficulty).toBe('hard');
    });
});
