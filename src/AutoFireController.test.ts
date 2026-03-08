import { describe, it, expect, beforeEach } from 'vitest';
import { AutoFireController } from './AutoFireController';
import { CannonImpl } from './Cannon';

describe('AutoFireController - 要件7.1, 7.2, 7.4, 7.5, 7.6: 打つエリアの自動発射', () => {
    let controller: AutoFireController;
    let cannon: CannonImpl;

    beforeEach(() => {
        controller = new AutoFireController();
        cannon = new CannonImpl({ x: 0, y: 0 }, 0, Math.PI / 2); // 90度/秒で回転
        cannon.setBallCount(10); // 初期玉数を10に設定
    });

    describe('自動発射の開始と停止', () => {
        it('要件7.1: start()を呼ぶと自動発射が有効になる', () => {
            expect(controller.isActive()).toBe(false);

            controller.start(cannon);

            expect(controller.isActive()).toBe(true);
        });

        it('要件7.5: stop()を呼ぶと自動発射が無効になる', () => {
            controller.start(cannon);
            expect(controller.isActive()).toBe(true);

            controller.stop();

            expect(controller.isActive()).toBe(false);
        });

        it('初期状態では自動発射は無効', () => {
            expect(controller.isActive()).toBe(false);
        });
    });

    describe('回転ごとの自動発射', () => {
        it('要件7.2: キャノンが回転すると玉が発射される', () => {
            controller.start(cannon);

            // キャノンを45度以上回転させる
            cannon.rotate(0.5); // 0.5秒 × π/2 = π/4 (45度)

            const balls = controller.update(cannon);

            expect(balls.length).toBe(1);
            expect(balls[0]).toBeDefined();
            expect(balls[0]?.playerId).toBe(0);
        });

        it('要件7.4: 発射ごとに玉数が減る', () => {
            controller.start(cannon);
            const initialBallCount = cannon.getBallCount();

            // キャノンを回転させて発射
            cannon.rotate(0.5);
            controller.update(cannon);

            expect(cannon.getBallCount()).toBe(initialBallCount - 1);
        });

        it('回転が不十分な場合は発射されない', () => {
            controller.start(cannon);

            // キャノンを少しだけ回転させる（2.5度未満）
            cannon.rotate(0.01); // 0.01秒 × π/2 = π/200 (0.9度)

            const balls = controller.update(cannon);

            expect(balls.length).toBe(0);
        });

        it('複数回の回転で複数回発射される', () => {
            controller.start(cannon);

            // 1回目の発射
            cannon.rotate(0.5);
            let balls = controller.update(cannon);
            expect(balls.length).toBe(1);

            // 2回目の発射
            cannon.rotate(0.5);
            balls = controller.update(cannon);
            expect(balls.length).toBe(1);

            // 3回目の発射
            cannon.rotate(0.5);
            balls = controller.update(cannon);
            expect(balls.length).toBe(1);

            // 合計3発発射されたので、玉数は7になる
            expect(cannon.getBallCount()).toBe(7);
        });
    });

    describe('玉数0での停止処理', () => {
        it('要件7.5: 玉数が0になると自動発射が停止する', () => {
            cannon.setBallCount(1); // 玉数を1に設定
            controller.start(cannon);

            // 最後の玉を発射
            cannon.rotate(0.5);
            controller.update(cannon);

            // 自動発射が停止していることを確認
            expect(controller.isActive()).toBe(false);
            expect(cannon.getBallCount()).toBe(0);
        });

        it('要件7.5: 玉数が0の状態でupdate()を呼んでも発射されない', () => {
            cannon.setBallCount(0);
            controller.start(cannon);

            cannon.rotate(0.5);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(0);
            expect(controller.isActive()).toBe(false);
        });

        it('玉数が0になるまで連続発射される', () => {
            cannon.setBallCount(3);
            controller.start(cannon);

            // 1発目
            cannon.rotate(0.5);
            let balls = controller.update(cannon);
            expect(balls.length).toBe(1);
            expect(controller.isActive()).toBe(true);

            // 2発目
            cannon.rotate(0.5);
            balls = controller.update(cannon);
            expect(balls.length).toBe(1);
            expect(controller.isActive()).toBe(true);

            // 3発目（最後）
            cannon.rotate(0.5);
            balls = controller.update(cannon);
            expect(balls.length).toBe(1);
            expect(controller.isActive()).toBe(false); // 停止

            // 玉数が0になっている
            expect(cannon.getBallCount()).toBe(0);
        });
    });

    describe('自動発射が無効な場合の動作', () => {
        it('自動発射が無効な場合、update()は空配列を返す', () => {
            // 自動発射を開始しない
            cannon.rotate(0.5);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(0);
        });

        it('停止後にupdate()を呼んでも発射されない', () => {
            controller.start(cannon);
            controller.stop();

            cannon.rotate(0.5);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(0);
        });
    });

    describe('角度の正規化', () => {
        it('角度が2πを超えても正しく動作する', () => {
            controller.start(cannon);

            // 角度を2π以上回転させる
            cannon.rotate(5); // 5秒 × π/2 = 5π/2 (450度)

            const balls = controller.update(cannon);

            expect(balls.length).toBe(1);
        });

        it('複数回転しても各回転で発射される', () => {
            controller.start(cannon);
            let totalBalls = 0;

            // 10回回転させる
            for (let i = 0; i < 10; i++) {
                cannon.rotate(0.5);
                const balls = controller.update(cannon);
                totalBalls += balls.length;
            }

            // 10発発射されている
            expect(totalBalls).toBe(10);
            expect(cannon.getBallCount()).toBe(0);
        });
    });

    describe('エッジケース', () => {
        it('玉数が1の状態で開始すると、1発だけ発射される', () => {
            cannon.setBallCount(1);
            controller.start(cannon);

            cannon.rotate(0.5);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(1);
            expect(controller.isActive()).toBe(false);
        });

        it('非常に小さい回転では発射されない', () => {
            controller.start(cannon);

            // 1度だけ回転
            cannon.rotate(0.01);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(0);
        });

        it('start()を複数回呼んでも問題ない', () => {
            controller.start(cannon);
            controller.start(cannon);
            controller.start(cannon);

            expect(controller.isActive()).toBe(true);

            cannon.rotate(0.5);
            const balls = controller.update(cannon);

            expect(balls.length).toBe(1);
        });

        it('stop()を複数回呼んでも問題ない', () => {
            controller.start(cannon);
            controller.stop();
            controller.stop();
            controller.stop();

            expect(controller.isActive()).toBe(false);
        });
    });
});
