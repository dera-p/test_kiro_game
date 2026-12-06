import { describe, it, expect } from 'vitest';
import { SmallBall } from './SmallBall';

describe('SmallBall', () => {
    describe('初期化', () => {
        it('初期位置は0〜0.3の範囲である', () => {
            const smallBall = new SmallBall();
            expect(smallBall.position).toBeGreaterThanOrEqual(0);
            expect(smallBall.position).toBeLessThanOrEqual(0.3);
        });

        it('デフォルトの落下速度は0.5である', () => {
            const smallBall = new SmallBall();
            expect(smallBall.fallSpeed).toBe(0.5);
        });

        it('カスタム落下速度を設定できる', () => {
            const smallBall = new SmallBall(1.0);
            expect(smallBall.fallSpeed).toBe(1.0);
        });
    });

    describe('update - 要件5.4: 一定速度で落下', () => {
        it('時間経過に応じて位置が増加する', () => {
            const smallBall = new SmallBall(0.5);
            const initialPos = smallBall.position;
            smallBall.update(1.0); // 1秒経過
            expect(smallBall.position).toBeCloseTo(initialPos + 0.5, 10);
        });

        it('複数回のupdateで位置が累積する', () => {
            const smallBall = new SmallBall(0.5);
            const initialPos = smallBall.position;
            smallBall.update(0.5); // 0.5秒経過
            smallBall.update(0.5); // さらに0.5秒経過
            expect(smallBall.position).toBeCloseTo(initialPos + 0.5, 10);
        });

        it('位置が1を超えない', () => {
            const smallBall = new SmallBall(0.5);
            smallBall.update(3.0); // 3秒経過（0.5 * 3 = 1.5）
            expect(smallBall.position).toBe(1);
        });
    });

    describe('getCurrentArea - 要件5.2: 3つのエリア', () => {
        it('位置0.0-0.33はmultiplierエリア', () => {
            const smallBall = new SmallBall();
            smallBall.position = 0.0;
            expect(smallBall.getCurrentArea()).toBe('multiplier');

            smallBall.position = 0.2;
            expect(smallBall.getCurrentArea()).toBe('multiplier');

            smallBall.position = 0.32;
            expect(smallBall.getCurrentArea()).toBe('multiplier');
        });

        it('位置0.33-0.66はauto_fireエリア', () => {
            const smallBall = new SmallBall();
            smallBall.position = 0.85; // 下部に到達
            (smallBall as any).horizontalPosition = 0.5; // 中央（auto_fireエリア）
            expect(smallBall.getCurrentArea()).toBe('auto_fire');
        });

        it('位置0.66-1.0はspinエリア', () => {
            const smallBall = new SmallBall();
            smallBall.position = 0.85; // 下部に到達
            (smallBall as any).horizontalPosition = 0.8; // 右側（spinエリア）
            expect(smallBall.getCurrentArea()).toBe('spin');
        });
    });

    describe('resetToTop - 要件5.3: エリア進入時に上部にリセット', () => {
        it('位置を0にリセットする', () => {
            const smallBall = new SmallBall();
            smallBall.position = 0.8;
            smallBall.resetToTop();
            expect(smallBall.position).toBe(0);
        });
    });

    describe('物理演算（ピン反射 & 壁バウンス）', () => {
        it('ピンに衝突したとき横方向に跳ね返り、衝突イベントが記録される', () => {
            const smallBall = new SmallBall(0.5);
            // 1段目のピン (x=0.4, y=0.15) の近傍
            smallBall.position = 0.14;
            smallBall.horizontalPosition = 0.41;
            smallBall.vx = -0.1;

            smallBall.update(0.02);

            expect(smallBall.lastCollision).not.toBeNull();
            expect(smallBall.lastCollision?.pinX).toBe(0.4);
            expect(smallBall.lastCollision?.pinY).toBe(0.15);
            expect(smallBall.vx).toBeGreaterThan(0);
        });

        it('左右のネオン壁に接触したとき跳ね返る', () => {
            const smallBall = new SmallBall(0.5);
            smallBall.position = 0.5;
            smallBall.horizontalPosition = 0.05;
            smallBall.vx = -0.5;

            smallBall.update(0.01);

            expect(smallBall.horizontalPosition).toBeGreaterThanOrEqual(0.08);
            expect(smallBall.vx).toBeGreaterThan(0);
        });
    });
});
