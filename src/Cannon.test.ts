import { describe, it, expect, beforeEach } from 'vitest';
import { CannonImpl } from './Cannon';
import type { Position } from './types/core';

describe('Cannon', () => {
    describe('基本機能', () => {
        let cannon: CannonImpl;
        const position: Position = { x: 10, y: 10 };
        const playerId = 0;

        beforeEach(() => {
            cannon = new CannonImpl(position, playerId);
        });

        it('初期化時に正しい値が設定される', () => {
            expect(cannon.position).toEqual(position);
            expect(cannon.playerId).toBe(playerId);
            expect(cannon.angle).toBe(0);
            expect(cannon.rotationSpeed).toBe(Math.PI / 2);
            expect(cannon.getBallCount()).toBe(1);
        });

        it('カスタム回転速度と初期角度で初期化できる', () => {
            const customCannon = new CannonImpl(
                position,
                playerId,
                Math.PI,
                Math.PI / 4
            );
            expect(customCannon.rotationSpeed).toBe(Math.PI);
            expect(customCannon.angle).toBe(Math.PI / 4);
        });
    });

    describe('rotate() - 自動回転（90度範囲内の往復）', () => {
        it('一定速度で回転する（要件3.1）', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0, Math.PI / 2);
            const initialAngle = cannon.angle;
            const deltaTime = 1.0;

            cannon.rotate(deltaTime);

            expect(cannon.angle).toBeCloseTo(initialAngle + Math.PI / 2);
        });

        it('複数回の更新で連続的に回転し、上限(90度)で折り返す', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0, Math.PI / 2);

            cannon.rotate(0.5); // 0 -> π/4
            expect(cannon.angle).toBeCloseTo(Math.PI / 4);

            cannon.rotate(0.5); // π/4 -> π/2
            expect(cannon.angle).toBeCloseTo(Math.PI / 2);

            cannon.rotate(0.5); // π/2 を超えて π/4 に折り返す
            expect(cannon.angle).toBeCloseTo(Math.PI / 4);
            expect(cannon.rotationSpeed).toBeLessThan(0);
        });

        it('角度が上限を超えると90度範囲内に折り返される', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0, Math.PI / 2);

            cannon.rotate(1.5); // 3π/4 -> π/2 から π/4 折り返して π/4

            expect(cannon.angle).toBeCloseTo(Math.PI / 4);
            expect(cannon.rotationSpeed).toBeCloseTo(-Math.PI / 2);
        });

        it('角度が下限を下回ると正方向に折り返される', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0, -Math.PI / 2, Math.PI / 4);

            cannon.rotate(1.0); // π/4 - π/2 = -π/4 -> 0 から +π/4 に折り返す

            expect(cannon.angle).toBeCloseTo(Math.PI / 4);
            expect(cannon.rotationSpeed).toBeCloseTo(Math.PI / 2);
        });
    });

    describe('fire() - 玉の発射', () => {
        it('玉数が1以上の場合、玉を発射できる（要件4.1）', () => {
            const cannon = new CannonImpl({ x: 10, y: 10 }, 0);
            cannon.setBallCount(1);

            const ball = cannon.fire();

            expect(ball).not.toBeNull();
            expect(ball?.playerId).toBe(0);
            expect(ball?.position).toEqual({ x: 10, y: 10 });
        });

        it('発射時に玉数が1減る（要件4.2）', () => {
            const cannon = new CannonImpl({ x: 10, y: 10 }, 0);
            cannon.setBallCount(5);

            cannon.fire();

            expect(cannon.getBallCount()).toBe(4);
        });

        it('玉数が0の場合、発射できない（要件4.3）', () => {
            const cannon = new CannonImpl({ x: 10, y: 10 }, 0);
            cannon.setBallCount(0);

            const ball = cannon.fire();

            expect(ball).toBeNull();
            expect(cannon.getBallCount()).toBe(0);
        });

        it('発射された玉は現在の角度方向に速度を持つ（要件4.1）', () => {
            const cannon = new CannonImpl({ x: 10, y: 10 }, 0);
            cannon.angle = 0;

            const ball = cannon.fire();

            expect(ball).not.toBeNull();
            expect(ball!.velocity.x).toBeGreaterThan(0);
            expect(ball!.velocity.y).toBeCloseTo(0, 1);
        });

        it('異なる角度で発射すると異なる速度ベクトルを持つ', () => {
            const cannon = new CannonImpl({ x: 10, y: 10 }, 0);
            cannon.setBallCount(2);

            cannon.angle = 0;
            const ball1 = cannon.fire();

            cannon.angle = Math.PI / 2;
            const ball2 = cannon.fire();

            expect(ball1!.velocity.x).toBeGreaterThan(0);
            expect(ball1!.velocity.y).toBeCloseTo(0, 1);

            expect(ball2!.velocity.x).toBeCloseTo(0, 1);
            expect(ball2!.velocity.y).toBeGreaterThan(0);
        });
    });

    describe('canFire() - 発射可能判定', () => {
        it('玉数が1以上の場合、trueを返す', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);
            cannon.setBallCount(1);

            expect(cannon.canFire()).toBe(true);
        });

        it('玉数が0の場合、falseを返す', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);
            cannon.setBallCount(0);

            expect(cannon.canFire()).toBe(false);
        });

        it('玉数が複数ある場合、trueを返す', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);
            cannon.setBallCount(100);

            expect(cannon.canFire()).toBe(true);
        });
    });

    describe('createAtCorner() - 4つの角への配置', () => {
        it('プレイヤー0は左上に配置される（要件1.2）', () => {
            const cannon = CannonImpl.createAtCorner(0);

            expect(cannon.position).toEqual({ x: 0, y: 0 });
            expect(cannon.playerId).toBe(0);
        });

        it('プレイヤー1は右上に配置される（要件1.2）', () => {
            const cannon = CannonImpl.createAtCorner(1);

            expect(cannon.position).toEqual({ x: 49, y: 0 });
            expect(cannon.playerId).toBe(1);
        });

        it('プレイヤー2は左下に配置される（要件1.2）', () => {
            const cannon = CannonImpl.createAtCorner(2);

            expect(cannon.position).toEqual({ x: 0, y: 49 });
            expect(cannon.playerId).toBe(2);
        });

        it('プレイヤー3は右下に配置される（要件1.2）', () => {
            const cannon = CannonImpl.createAtCorner(3);

            expect(cannon.position).toEqual({ x: 49, y: 49 });
            expect(cannon.playerId).toBe(3);
        });

        it('無効なプレイヤーIDでエラーをスローする', () => {
            expect(() => CannonImpl.createAtCorner(-1)).toThrow();
            expect(() => CannonImpl.createAtCorner(4)).toThrow();
        });

        it('カスタムボードサイズに対応する', () => {
            const cannon = CannonImpl.createAtCorner(1, 35, 35);

            expect(cannon.position).toEqual({ x: 34, y: 0 });
        });
    });

    describe('getBallCount() / setBallCount()', () => {
        it('玉数を取得できる', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);

            expect(cannon.getBallCount()).toBe(1);
        });

        it('玉数を設定できる', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);

            cannon.setBallCount(10);

            expect(cannon.getBallCount()).toBe(10);
        });

        it('負の玉数を設定すると0になる', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0);

            cannon.setBallCount(-5);

            expect(cannon.getBallCount()).toBe(0);
        });
    });
});
