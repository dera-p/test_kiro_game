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
     * キャノンを回転させる（90度の範囲内で往復）
     * @param deltaTime 経過時間（秒）
     */
    rotate(deltaTime: number): void {
        this.angle += this.rotationSpeed * deltaTime;

        // 各コーナーごとの回転範囲（盤面の内側に向けて90度）
        // 左上(0): 0°〜90°、右上(1): 90°〜180°
        // 左下(2): 270°〜360°、右下(3): 180°〜270°
        const ranges: Array<[number, number]> = [
            [0,             Math.PI / 2],      // 左上: 0〜90度
            [Math.PI / 2,   Math.PI],          // 右上: 90〜180度
            [Math.PI * 3/2, Math.PI * 2],      // 左下: 270〜360度
            [Math.PI,       Math.PI * 3/2],    // 右下: 180〜270度
        ];

        const posId = this.playerId < 4 ? this.playerId : 0;
        const [minAngle, maxAngle] = ranges[posId];

        // 範囲を超えたら折り返す（往復）
        if (this.angle > maxAngle) {
            this.angle = maxAngle - (this.angle - maxAngle);
            this.rotationSpeed = -Math.abs(this.rotationSpeed);
        } else if (this.angle < minAngle) {
            this.angle = minAngle + (minAngle - this.angle);
            this.rotationSpeed = Math.abs(this.rotationSpeed);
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

        // 各コーナーの初期角度（範囲の真ん中から開始）
        const initialAngles: number[] = [
            Math.PI / 4,       // 左上: 45度（0〜90の真ん中）
            Math.PI * 3 / 4,   // 右上: 135度（90〜180の真ん中）
            Math.PI * 7 / 4,   // 左下: 315度（270〜360の真ん中）
            Math.PI * 5 / 4,   // 右下: 225度（180〜270の真ん中）
        ];

        if (playerId < 0 || playerId >= positions.length) {
            throw new Error(`Invalid playerId: ${playerId}. Must be 0-3.`);
        }

        return new CannonImpl(positions[playerId], playerId, Math.PI / 2, initialAngles[playerId]);
    }
}
