import { describe, it, expect, beforeEach } from 'vitest';
import { Device } from './Device';

describe('Device', () => {
    let device: Device;

    beforeEach(() => {
        device = new Device(1, 1.0); // playerId=1, fallSpeed=1.0（テストを高速化）
    });

    describe('初期化', () => {
        it('プレイヤーIDが設定される', () => {
            expect(device.playerId).toBe(1);
        });

        it('SmallBallが作成される', () => {
            expect(device.smallBall).toBeDefined();
            expect(device.smallBall.position).toBeGreaterThanOrEqual(0);
            expect(device.smallBall.position).toBeLessThanOrEqual(0.3);
        });

        it('初期倍率エリアはx2である', () => {
            expect(device.multiplierArea).toBe('x2');
        });
    });

    describe('update - 要件5.1: SmallBallの自動落下', () => {
        it('SmallBallの位置が更新される', () => {
            // 初期位置を0に設定してテストを安定させる
            device.smallBall.position = 0;
            const area = device.update(0.2); // 0.2秒経過
            expect(device.smallBall.position).toBeCloseTo(0.2, 10);
            expect(area).toBeNull(); // 同じエリア内なのでnull
        });

        it('複数回のupdateでSmallBallが落下し続ける', () => {
            // 初期位置を0に設定してテストを安定させる
            device.smallBall.position = 0;
            device.update(0.1);
            const area = device.update(0.1);
            expect(device.smallBall.position).toBeCloseTo(0.2, 10);
            expect(area).toBeNull(); // 同じエリア内なのでnull
        });
    });

    describe('processAreaEntry - 要件5.3: エリア進入時にリセット', () => {
        it('multiplierエリア進入時にSmallBallがリセットされる', () => {
            device.smallBall.position = 0.5;
            device.processAreaEntry('multiplier');
            expect(device.smallBall.position).toBe(0);
        });

        it('auto_fireエリア進入時にSmallBallがリセットされる', () => {
            device.smallBall.position = 0.5;
            device.processAreaEntry('auto_fire');
            expect(device.smallBall.position).toBe(0);
        });

        it('spinエリア進入時にSmallBallがリセットされる', () => {
            device.smallBall.position = 0.8;
            device.processAreaEntry('spin');
            expect(device.smallBall.position).toBe(0);
        });
    });

    describe('エリア進入の自動検知', () => {
        it('下部に到達したときエリアが判定される', () => {
            // 玉を下部近くまで移動してからhorizontalPositionを設定
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.5; // 中央
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化
            const area = device.update(0.01); // 下部に到達
            expect(area).toBe('auto_fire'); // 中央なのでauto_fireエリア
        });

        it('横位置によってエリアが変わる', () => {
            // 左側
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.2;
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化
            let area = device.update(0.01);
            expect(area).toBe('multiplier');

            // リセット
            device.smallBall.resetToTop();

            // 右側
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.8;
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化
            area = device.update(0.01);
            expect(area).toBe('spin');
        });

        it('エリア進入時にSmallBallがリセットされる', () => {
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.5;
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化
            device.update(0.01); // エリアに進入
            expect(device.smallBall.position).toBe(0); // リセットされている
        });

        it('同じエリア内では複数回リセットされない', () => {
            // 最初のupdateでエリアに進入してリセット
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.5;
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化
            const area1 = device.update(0.01);
            expect(device.smallBall.position).toBe(0);
            expect(area1).not.toBeNull();

            // 2回目のupdateでは同じエリア内なのでリセットされない
            const area2 = device.update(0.1);
            expect(device.smallBall.position).toBeCloseTo(0.1, 10);
            expect(area2).toBeNull(); // エリア進入なし
        });
    });

    describe('setMultiplierArea - 要件8.3, 8.4: 倍率変更', () => {
        it('倍率エリアをx3に変更できる', () => {
            device.setMultiplierArea('x3');
            expect(device.multiplierArea).toBe('x3');
        });

        it('倍率エリアをx4に変更できる', () => {
            device.setMultiplierArea('x4');
            expect(device.multiplierArea).toBe('x4');
        });

        it('倍率エリアをx2に戻せる', () => {
            device.setMultiplierArea('x3');
            device.setMultiplierArea('x2');
            expect(device.multiplierArea).toBe('x2');
        });
    });

    describe('✖️2エリア効果の統合 - 要件6.1, 6.2, 6.3', () => {
        it('multiplierエリアに進入したとき、エリアタイプを返す', () => {
            // SmallBallを左側に配置して下部まで移動
            device.smallBall.position = 0.84;
            (device.smallBall as any).horizontalPosition = 0.2; // 左側（multiplierエリア）
            (device.smallBall as any).lastPinRow = 1.0; // ピン衝突を無効化

            // 下部に到達してmultiplierエリアに進入
            const area = device.update(0.01);

            // multiplierエリアに進入したことを確認
            expect(area).toBe('multiplier');
        });

        it('multiplierエリアのタイプに応じて適切な倍率が設定される', () => {
            // デフォルトはx2
            expect(device.multiplierArea).toBe('x2');

            // x3に変更
            device.setMultiplierArea('x3');
            expect(device.multiplierArea).toBe('x3');

            // x4に変更
            device.setMultiplierArea('x4');
            expect(device.multiplierArea).toBe('x4');
        });
    });
});
