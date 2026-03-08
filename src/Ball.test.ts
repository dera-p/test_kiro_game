import { describe, it, expect } from 'vitest';
import { BallImpl } from './Ball';
import { BoardImpl } from './Board';

describe('Ball', () => {
    describe('initialization', () => {
        it('should create a ball with correct properties', () => {
            const ball = new BallImpl(
                { x: 10, y: 10 },
                { x: 5, y: 3 },
                1
            );

            expect(ball.position.x).toBe(10);
            expect(ball.position.y).toBe(10);
            expect(ball.velocity.x).toBe(5);
            expect(ball.velocity.y).toBe(3);
            expect(ball.playerId).toBe(1);
        });
    });

    describe('update - 要件4.4: 直線移動', () => {
        it('should move in a straight line based on velocity', () => {
            const ball = new BallImpl(
                { x: 10, y: 10 },
                { x: 5, y: 3 },
                1
            );

            ball.update(1); // 1秒経過

            expect(ball.position.x).toBe(15);
            expect(ball.position.y).toBe(13);
        });

        it('should move correctly with fractional deltaTime', () => {
            const ball = new BallImpl(
                { x: 0, y: 0 },
                { x: 10, y: 20 },
                1
            );

            ball.update(0.5); // 0.5秒経過

            expect(ball.position.x).toBe(5);
            expect(ball.position.y).toBe(10);
        });

        it('should handle negative velocity', () => {
            const ball = new BallImpl(
                { x: 20, y: 20 },
                { x: -5, y: -3 },
                1
            );

            ball.update(1);

            expect(ball.position.x).toBe(15);
            expect(ball.position.y).toBe(17);
        });

        it('should handle zero velocity', () => {
            const ball = new BallImpl(
                { x: 10, y: 10 },
                { x: 0, y: 0 },
                1
            );

            ball.update(1);

            expect(ball.position.x).toBe(10);
            expect(ball.position.y).toBe(10);
        });
    });

    describe('checkWallCollision - 要件4.5: 壁との衝突と反射', () => {
        const board = new BoardImpl();

        it('should reflect off left wall', () => {
            const ball = new BallImpl(
                { x: -1, y: 10 },
                { x: -5, y: 3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.x).toBe(0.5); // マージン分調整
            expect(ball.velocity.x).toBeGreaterThan(0); // 右向きに反射
            expect(ball.velocity.y).toBe(3); // Y方向は変わらない
        });

        it('should reflect off right wall', () => {
            const ball = new BallImpl(
                { x: 36, y: 10 },
                { x: 5, y: 3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.x).toBe(34.5); // width(35) - margin(0.5)
            expect(ball.velocity.x).toBeLessThan(0); // 左向きに反射
            expect(ball.velocity.y).toBe(3);
        });

        it('should reflect off top wall', () => {
            const ball = new BallImpl(
                { x: 10, y: -1 },
                { x: 5, y: -3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.y).toBe(0.5);
            expect(ball.velocity.x).toBe(5);
            expect(ball.velocity.y).toBeGreaterThan(0); // 下向きに反射
        });

        it('should reflect off bottom wall', () => {
            const ball = new BallImpl(
                { x: 10, y: 36 },
                { x: 5, y: 3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.y).toBe(34.5);
            expect(ball.velocity.x).toBe(5);
            expect(ball.velocity.y).toBeLessThan(0); // 上向きに反射
        });

        it('should handle corner collision (left-top)', () => {
            const ball = new BallImpl(
                { x: -1, y: -1 },
                { x: -5, y: -3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.x).toBe(0.5);
            expect(ball.position.y).toBe(0.5);
            expect(ball.velocity.x).toBeGreaterThan(0);
            expect(ball.velocity.y).toBeGreaterThan(0);
        });

        it('should not modify velocity when not colliding', () => {
            const ball = new BallImpl(
                { x: 17.5, y: 17.5 },
                { x: 5, y: 3 },
                1
            );

            ball.checkWallCollision(board);

            expect(ball.position.x).toBe(17.5);
            expect(ball.position.y).toBe(17.5);
            expect(ball.velocity.x).toBe(5);
            expect(ball.velocity.y).toBe(3);
        });

        it('should preserve speed magnitude after reflection', () => {
            const ball = new BallImpl(
                { x: -1, y: 10 },
                { x: -5, y: 3 },
                1
            );

            const speedBefore = Math.sqrt(ball.velocity.x ** 2 + ball.velocity.y ** 2);
            ball.checkWallCollision(board);
            const speedAfter = Math.sqrt(ball.velocity.x ** 2 + ball.velocity.y ** 2);

            expect(speedAfter).toBeCloseTo(speedBefore, 5);
        });
    });

    describe('checkTileCollision - 要件4.6, 4.7: タイルへの着地判定', () => {
        it('should detect collision with tile at ball position', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: 10.5, y: 15.7 },
                { x: 5, y: 3 },
                1
            );

            const tile = ball.checkTileCollision(board);

            expect(tile).not.toBeNull();
            expect(tile?.x).toBe(10);
            expect(tile?.y).toBe(15);
        });

        it('should return null when ball is outside board (negative x)', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: -1, y: 10 },
                { x: 5, y: 3 },
                1
            );

            const tile = ball.checkTileCollision(board);

            expect(tile).toBeNull();
        });

        it('should return null when ball is outside board (negative y)', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: 10, y: -1 },
                { x: 5, y: 3 },
                1
            );

            const tile = ball.checkTileCollision(board);

            expect(tile).toBeNull();
        });

        it('should return null when ball is outside board (x >= width)', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: 35, y: 10 },
                { x: 5, y: 3 },
                1
            );

            const tile = ball.checkTileCollision(board);

            expect(tile).toBeNull();
        });

        it('should return null when ball is outside board (y >= height)', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: 10, y: 35 },
                { x: 5, y: 3 },
                1
            );

            const tile = ball.checkTileCollision(board);

            expect(tile).toBeNull();
        });

        it('should detect collision at board edges', () => {
            const board = new BoardImpl();

            // 左上角
            const ball1 = new BallImpl({ x: 0.5, y: 0.5 }, { x: 1, y: 1 }, 1);
            const tile1 = ball1.checkTileCollision(board);
            expect(tile1).not.toBeNull();
            expect(tile1?.x).toBe(0);
            expect(tile1?.y).toBe(0);

            // 右下角
            const ball2 = new BallImpl({ x: 34.9, y: 34.9 }, { x: 1, y: 1 }, 1);
            const tile2 = ball2.checkTileCollision(board);
            expect(tile2).not.toBeNull();
            expect(tile2?.x).toBe(34);
            expect(tile2?.y).toBe(34);
        });

        it('should correctly floor fractional positions', () => {
            const board = new BoardImpl();

            // 10.1 -> tile 10
            const ball1 = new BallImpl({ x: 10.1, y: 15.1 }, { x: 1, y: 1 }, 1);
            const tile1 = ball1.checkTileCollision(board);
            expect(tile1?.x).toBe(10);
            expect(tile1?.y).toBe(15);

            // 10.9 -> tile 10
            const ball2 = new BallImpl({ x: 10.9, y: 15.9 }, { x: 1, y: 1 }, 1);
            const tile2 = ball2.checkTileCollision(board);
            expect(tile2?.x).toBe(10);
            expect(tile2?.y).toBe(15);
        });
    });

    describe('integration - ball movement and collision', () => {
        it('should move and bounce off walls correctly', () => {
            const board = new BoardImpl();
            const ball = new BallImpl(
                { x: 1, y: 10 },
                { x: -5, y: 0 },
                1
            );

            // 移動して壁に当たる
            ball.update(0.5);
            expect(ball.position.x).toBe(-1.5);

            ball.checkWallCollision(board);
            expect(ball.position.x).toBe(0.5);
            expect(ball.velocity.x).toBeGreaterThan(0);

            // 反射後の移動
            ball.update(0.5);
            expect(ball.position.x).toBeGreaterThan(0.5);
        });

        it('should detect tile collision after movement', () => {
            const board = new BoardImpl();
            board.setTileColor(15, 15, 'red');

            const ball = new BallImpl(
                { x: 14.5, y: 14.5 },
                { x: 1, y: 1 },
                1
            );

            ball.update(0.6); // 移動後: (15.1, 15.1)

            const tile = ball.checkTileCollision(board);
            expect(tile).not.toBeNull();
            expect(tile?.x).toBe(15);
            expect(tile?.y).toBe(15);
            expect(tile?.color).toBe('red');
        });
    });
});
