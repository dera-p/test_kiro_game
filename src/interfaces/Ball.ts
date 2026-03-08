import type { Position, Vector2 } from '../types/core';
import type { Board, Tile } from './Board';

/**
 * 発射された玉の物理挙動を管理
 */
export interface Ball {
    /** 玉の位置 */
    position: Position;

    /** 玉の速度ベクトル */
    velocity: Vector2;

    /** プレイヤーID */
    playerId: number;

    /**
     * 玉の状態を更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void;

    /**
     * 壁との衝突をチェックし、反射処理を行う
     * @param board ゲームボード
     */
    checkWallCollision(board: Board): void;

    /**
     * タイルとの衝突をチェックする
     * @param board ゲームボード
     * @returns 衝突したタイル、または衝突していない場合はnull
     */
    checkTileCollision(board: Board): Tile | null;
}
