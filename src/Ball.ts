import type { Ball } from './interfaces/Ball';
import type { Board, Tile } from './interfaces/Board';
import type { Position, Vector2 } from './types/core';

/**
 * 発射された玉の物理挙動を管理する実装
 */
export class BallImpl implements Ball {
    position: Position;
    velocity: Vector2;
    playerId: number;

    /**
     * 玉を作成する
     * @param position 初期位置
     * @param velocity 速度ベクトル
     * @param playerId プレイヤーID
     */
    constructor(position: Position, velocity: Vector2, playerId: number) {
        this.position = position;
        this.velocity = velocity;
        this.playerId = playerId;
    }

    /**
     * 玉の状態を更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void {
        // 要件4.4: 直線移動
        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;
    }

    /**
     * 壁との衝突をチェックし、反射処理を行う
     * @param board ゲームボード
     */
    checkWallCollision(board: Board): void {
        // 要件4.5: 壁との衝突で反射
        const margin = 0.5; // 壁との衝突判定のマージン

        // 左右の壁
        if (this.position.x < margin) {
            this.position.x = margin;
            this.velocity.x = Math.abs(this.velocity.x); // 右向きに反射
        } else if (this.position.x >= board.width - margin) {
            this.position.x = board.width - margin;
            this.velocity.x = -Math.abs(this.velocity.x); // 左向きに反射
        }

        // 上下の壁
        if (this.position.y < margin) {
            this.position.y = margin;
            this.velocity.y = Math.abs(this.velocity.y); // 下向きに反射
        } else if (this.position.y >= board.height - margin) {
            this.position.y = board.height - margin;
            this.velocity.y = -Math.abs(this.velocity.y); // 上向きに反射
        }
    }

    /**
     * タイルとの衝突をチェックする
     * @param board ゲームボード
     * @returns 衝突したタイル、または衝突していない場合はnull
     */
    checkTileCollision(board: Board): Tile | null {
        // 玉の位置をタイル座標に変換
        const tileX = Math.floor(this.position.x);
        const tileY = Math.floor(this.position.y);

        // ボード範囲内かチェック
        if (tileX >= 0 && tileX < board.width && tileY >= 0 && tileY < board.height) {
            // 要件4.6, 4.7: タイルに着地したら色を変更し、玉を削除
            return board.getTile(tileX, tileY);
        }

        return null;
    }
}
