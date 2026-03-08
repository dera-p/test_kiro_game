import type { Position } from '../types/core';
import type { Ball } from './Ball';

/**
 * 自動回転し、玉を発射するキャノン
 */
export interface Cannon {
    /** キャノンの位置 */
    position: Position;

    /** 現在の回転角度（ラジアン） */
    angle: number;

    /** 回転速度（ラジアン/秒） */
    rotationSpeed: number;

    /** プレイヤーID */
    playerId: number;

    /**
     * キャノンを回転させる
     * @param deltaTime 経過時間（秒）
     */
    rotate(deltaTime: number): void;

    /**
     * 玉を発射する
     * @returns 発射された玉、または発射できない場合はnull
     */
    fire(): Ball | null;

    /**
     * 発射可能かどうかを判定する
     * @returns 発射可能な場合true
     */
    canFire(): boolean;

    /**
     * 玉数を取得する
     * @returns 現在の玉数
     */
    getBallCount(): number;

    /**
     * 玉数を設定する
     * @param count 新しい玉数
     */
    setBallCount(count: number): void;
}
