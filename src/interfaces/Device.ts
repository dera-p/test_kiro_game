import type { DeviceArea, MultiplierType } from '../types/core';

/**
 * 装置内を落下する小さい玉
 */
export interface SmallBall {
    /** 正規化された位置（0〜1） */
    position: number;

    /** 落下速度 */
    fallSpeed: number;

    /**
     * 小さい玉の状態を更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void;

    /**
     * 現在いるエリアを取得する
     * @returns 現在のエリア
     */
    getCurrentArea(): DeviceArea;

    /**
     * 位置を上部にリセットする
     */
    resetToTop(): void;
}

/**
 * 装置システム（✖️2、打つ、スピン）を管理
 */
export interface Device {
    /** プレイヤーID */
    playerId: number;

    /** 小さい玉 */
    smallBall: SmallBall;

    /** 倍率エリアのタイプ */
    multiplierArea: MultiplierType;

    /**
     * 装置の状態を更新する
     * @param deltaTime 経過時間（秒）
     * @returns エリアに進入した場合、そのエリア。進入していない場合はnull
     */
    update(deltaTime: number): DeviceArea | null;

    /**
     * エリア進入時の処理を行う
     * @param area 進入したエリア
     */
    processAreaEntry(area: DeviceArea): void;

    /**
     * 倍率エリアのタイプを変更する
     * @param multiplier 新しい倍率タイプ
     */
    setMultiplierArea(multiplier: MultiplierType): void;
}
