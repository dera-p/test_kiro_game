import type { Cannon } from './interfaces/Cannon';
import type { Ball } from './interfaces/Ball';
import type { Position } from './types/core';
import { BallImpl } from './Ball';

/**
 * 自動回転し、玉を発射するキャノンの実装
 */
export class CannonImpl implements Cannon {
    position: Position;
    angle: number;
    rotationSpeed: number;
    playerId: number;
    private ballCount: number;

    /**
     * キャノンを作成する
     * @param position キャノンの位置
     * @param playerId プレイヤーID
     * @param rotationSpeed 回転速度（ラジアン/秒）デフォルトは π/2 (90度/秒)
     * @param initialAngle 初期角度（ラジアン）デフォルトは0
     */
    constructor(
        position: Position,
        playerId: number,
        rotationSpeed: number = Math.PI / 2,
        initialAngle: number = 0
    ) {
        this.position = position;
        this.playerId = playerId;
        this.rotationSpeed = rotationSpeed;
        this.angle = initialAngle;
        this.ballCount = 1; // 要件1.4: 初期玉数は1
    }

    /**
     * キャノンを回転させる
     * @param deltaTime 経過時間（秒）
     */
    rotate(deltaTime: number): void {
        // 要件3.1: 一定速度で連続回転
        this.angle += this.rotationSpeed * deltaTime;

        // 角度を0〜2πの範囲に正規化
        this.angle = this.angle % (2 * Math.PI);
        if (this.angle < 0) {
            this.angle += 2 * Math.PI;
        }
    }

    /**
     * 玉を発射する
     * @returns 発射された玉、または発射できない場合はnull
     */
    fire(): Ball | null {
        // 要件4.3: 玉数が0の場合は発射できない
        if (!this.canFire()) {
            return null;
        }

        // 要件4.2: 発射時に玉数を1減らす
        this.ballCount--;

        // 要件4.1: 現在の回転角度で玉を発射
        // 速度ベクトルを角度から計算
        const speed = 50; // タイル/秒（より速く）
        const velocity = {
            x: Math.cos(this.angle) * speed,
            y: Math.sin(this.angle) * speed
        };

        return new BallImpl(
            { ...this.position },
            velocity,
            this.playerId
        );
    }

    /**
     * 発射可能かどうかを判定する
     * @returns 発射可能な場合true
     */
    canFire(): boolean {
        // 要件4.3: 玉数が0より大きい場合のみ発射可能
        return this.ballCount > 0;
    }

    /**
     * 玉数を取得する
     * @returns 現在の玉数
     */
    getBallCount(): number {
        return this.ballCount;
    }

    /**
     * 玉数を設定する
     * @param count 新しい玉数
     */
    setBallCount(count: number): void {
        this.ballCount = Math.max(0, count);
    }

    /**
     * 4つの角にキャノンを配置するための静的ファクトリメソッド
     * @param playerId プレイヤーID（0〜3）
     * @param boardWidth ボードの幅
     * @param boardHeight ボードの高さ
     * @returns 指定された角に配置されたキャノン
     */
    static createAtCorner(
        playerId: number,
        boardWidth: number = 50,
        boardHeight: number = 50
    ): CannonImpl {
        // 要件1.2: 4つの角にキャノンを配置
        const positions: Position[] = [
            { x: 0, y: 0 },                           // 左上 - Player 0
            { x: boardWidth - 1, y: 0 },              // 右上 - Player 1
            { x: 0, y: boardHeight - 1 },             // 左下 - Player 2
            { x: boardWidth - 1, y: boardHeight - 1 } // 右下 - Player 3
        ];

        if (playerId < 0 || playerId >= positions.length) {
            throw new Error(`Invalid playerId: ${playerId}. Must be 0-3.`);
        }

        return new CannonImpl(positions[playerId], playerId);
    }
}
