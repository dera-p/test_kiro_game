import type { SmallBall as ISmallBall } from './interfaces/Device';
import type { DeviceArea } from './types/core';

/**
 * 装置内を落下する小さい玉の実装
 * 
 * 要件5.1, 5.3, 5.4に対応:
 * - 自動で下方向に落下
 * - 一定速度で落下
 * - エリア進入時に上部にリセット
 * - ピンに当たって左右に振り分けられる
 */
export class SmallBall implements ISmallBall {
    /** 正規化された縦位置（0〜1、0が上、1が下） */
    position: number;

    /** 正規化された横位置（0〜1、0が左、1が右） */
    horizontalPosition: number;

    /** 落下速度（単位/秒） */
    fallSpeed: number;

    /** ピンの位置（パチンコ風） */
    private static readonly pins: Array<{ row: number, positions: number[] }> = [
        { row: 0.15, positions: [0.2, 0.4, 0.6, 0.8] },
        { row: 0.30, positions: [0.3, 0.5, 0.7] },
        { row: 0.45, positions: [0.2, 0.4, 0.6, 0.8] },
        { row: 0.60, positions: [0.3, 0.5, 0.7] }
    ];

    /** 最後にピンに当たった行 */
    private lastPinRow: number = -1;

    /**
     * SmallBallを作成する
     * @param fallSpeed 落下速度（デフォルト: 0.5単位/秒 - 速く落ちる）
     */
    constructor(fallSpeed: number = 0.5) {
        // 初期位置をランダムにして、ゲーム開始直後にエリアに入らないようにする
        this.position = 0;
        this.horizontalPosition = 0.5; // 中央から開始
        this.fallSpeed = fallSpeed;
    }

    /**
     * 小さい玉の状態を更新する
     * 要件5.4: 一定速度で落下
     * 
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void {
        this.position += this.fallSpeed * deltaTime;

        // ピンとの衝突判定
        for (const pinRow of SmallBall.pins) {
            // このピンの行を通過したか確認
            if (this.position >= pinRow.row && this.lastPinRow < pinRow.row) {
                // 最も近いピンを見つける
                let closestPin = pinRow.positions[0];
                let minDistance = Math.abs(this.horizontalPosition - closestPin);

                for (const pinPos of pinRow.positions) {
                    const distance = Math.abs(this.horizontalPosition - pinPos);
                    if (distance < minDistance) {
                        minDistance = distance;
                        closestPin = pinPos;
                    }
                }

                // ピンに近い場合（0.1以内）、左右にランダムに振り分ける
                if (minDistance < 0.15) {
                    const direction = Math.random() < 0.5 ? -1 : 1;
                    this.horizontalPosition += direction * 0.15;

                    // 横位置を0-1の範囲に制限
                    this.horizontalPosition = Math.max(0.1, Math.min(0.9, this.horizontalPosition));

                    this.lastPinRow = pinRow.row;
                }
            }
        }

        // 位置を0-1の範囲に制限
        if (this.position > 1) {
            this.position = 1;
        }
    }

    /**
     * 現在いるエリアを取得する
     * 要件5.2: 3つのエリア（✖️2、打つ、スピン）
     * 
     * 横位置に基づいてエリアを判定:
     * - 0.0 - 0.33: multiplier (✖️2)
     * - 0.33 - 0.66: auto_fire (打つ)
     * - 0.66 - 1.0: spin (スピン)
     * 
     * @returns 現在のエリア
     */
    getCurrentArea(): DeviceArea {
        // 下部に到達した場合のみ、横位置でエリアを判定
        if (this.position >= 0.85) {
            if (this.horizontalPosition < 0.33) {
                return "multiplier";
            } else if (this.horizontalPosition < 0.66) {
                return "auto_fire";
            } else {
                return "spin";
            }
        }

        // まだ落下中の場合はnullを返す（エリア未確定）
        return "multiplier"; // デフォルト
    }

    /**
     * 位置を上部にリセットする
     * 要件5.3: エリア進入時に上部に戻る
     */
    resetToTop(): void {
        this.position = 0;
        this.horizontalPosition = 0.5; // 中央に戻す
        this.lastPinRow = -1;
    }
}
