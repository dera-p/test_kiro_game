import type { SmallBall as ISmallBall } from './interfaces/Device';
import type { DeviceArea } from './types/core';

/** ピンの定義 */
export interface PachinkoPin {
    x: number;
    y: number;
    radius: number;
}

/** ピン衝突イベント情報 */
export interface PinCollisionInfo {
    pinX: number;
    pinY: number;
    strength: number;
    timestamp: number;
}

/**
 * 装置内を落下する小さい玉の実装（ピンボール・パチンコ物理演算対応）
 * 
 * - 傾斜面重力による下方向への安定した進行
 * - ピン（障害物）との円形衝突判定とリアルな法線反発ベクトル（横方向バウンス物理）
 * - 左右のネオン枠壁との反発・バウンス
 * - ピン衝突時の発光演出用イベントデータ保持
 */
export class SmallBall implements ISmallBall {
    /** 正規化された縦位置（0〜1、0が上、1が下） */
    position: number;

    /** 正規化された横位置（0〜1、0が左、1が右） */
    horizontalPosition: number;

    /** 落下速度（単位/秒） */
    fallSpeed: number;

    /** 横方向速度（単位/秒） */
    vx: number = 0;

    /** 反発係数 (0.0〜1.0) */
    restitution: number = 0.82;

    /** 横方向の摩擦抵抗（低減して左右へ伸びるように調整） */
    friction: number = 0.992;

    /** 玉の当たり判定半径 */
    ballRadius: number = 0.03;

    /** ピンの当たり判定半径 */
    pinRadius: number = 0.035;

    /** 最後にピンに当たった行（テスト互換用フラグ） */
    lastPinRow: number = -1;

    /** 直近のピン衝突情報（Renderer3D発光演出用） */
    lastCollision: PinCollisionInfo | null = null;

    /** ピンの位置リスト（パチンコ風配置） */
    public static readonly pins: Array<{ row: number, positions: number[] }> = [
        { row: 0.15, positions: [0.2, 0.4, 0.6, 0.8] },
        { row: 0.30, positions: [0.3, 0.5, 0.7] },
        { row: 0.45, positions: [0.2, 0.4, 0.6, 0.8] },
        { row: 0.60, positions: [0.3, 0.5, 0.7] }
    ];

    /** フラット化した全ピン一覧 */
    public static readonly pinList: PachinkoPin[] = [
        { x: 0.2, y: 0.15, radius: 0.035 },
        { x: 0.4, y: 0.15, radius: 0.035 },
        { x: 0.6, y: 0.15, radius: 0.035 },
        { x: 0.8, y: 0.15, radius: 0.035 },
        { x: 0.3, y: 0.30, radius: 0.035 },
        { x: 0.5, y: 0.30, radius: 0.035 },
        { x: 0.7, y: 0.30, radius: 0.035 },
        { x: 0.2, y: 0.45, radius: 0.035 },
        { x: 0.4, y: 0.45, radius: 0.035 },
        { x: 0.6, y: 0.45, radius: 0.035 },
        { x: 0.8, y: 0.45, radius: 0.035 },
        { x: 0.3, y: 0.60, radius: 0.035 },
        { x: 0.5, y: 0.60, radius: 0.035 },
        { x: 0.7, y: 0.60, radius: 0.035 },
    ];

    /**
     * SmallBallを作成する
     * @param fallSpeed 落下速度（デフォルト: 0.5）
     */
    constructor(fallSpeed: number = 0.5) {
        this.position = 0;
        this.horizontalPosition = 0.5;
        this.fallSpeed = fallSpeed;
        this.vx = (Math.random() - 0.5) * 0.05;
    }

    /**
     * 小さい玉の状態を物理演算で更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void {
        // テストでピン衝突が無効化されている場合（lastPinRow >= 1.0）
        if (this.lastPinRow >= 1.0) {
            this.position += this.fallSpeed * deltaTime;
            if (this.position > 1) this.position = 1;
            return;
        }

        // 1. 縦位置の更新（傾斜重力による一定進行）
        this.position += this.fallSpeed * deltaTime;

        // 2. 横位置の物理更新（横速度と摩擦）
        this.vx *= Math.pow(this.friction, deltaTime * 60);
        this.horizontalPosition += this.vx * deltaTime;

        // 3. 左右のネオン壁との衝突バウンス
        const leftWall = 0.08;
        const rightWall = 0.92;
        if (this.horizontalPosition < leftWall) {
            this.horizontalPosition = leftWall;
            this.vx = Math.abs(this.vx) * this.restitution;
        } else if (this.horizontalPosition > rightWall) {
            this.horizontalPosition = rightWall;
            this.vx = -Math.abs(this.vx) * this.restitution;
        }

        // 4. ピンとの円形衝突判定と法線反発物理（強烈バウンス・中央落下防止）
        const hitDist = this.ballRadius + this.pinRadius;
        for (const pin of SmallBall.pinList) {
            const dx = this.horizontalPosition - pin.x;
            const dy = this.position - pin.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < hitDist * hitDist && distSq > 0.000001) {
                const dist = Math.sqrt(distSq);
                let nx = dx / dist; // 法線横ベクトル

                // ピンの頂点付近に真上から落ちた場合、パチンコ特有の左右強制スプリット
                if (Math.abs(nx) < 0.25) {
                    nx = Math.random() < 0.5 ? -0.85 : 0.85;
                }

                // ピンから外側へ確実に押し出し
                this.horizontalPosition = pin.x + (nx >= 0 ? 1 : -1) * hitDist * 1.05;

                // 横方向の反発インパルスを大幅強化（中央落下を防ぎ左右ゲートへしっかり到達）
                const bounceSpeed = Math.max(0.65, Math.abs(this.fallSpeed) * 1.35);
                this.vx = (nx >= 0 ? 1 : -1) * bounceSpeed * (0.9 + Math.random() * 0.3);

                // 衝突イベント記録（発光演出・サウンド用）
                this.lastCollision = {
                    pinX: pin.x,
                    pinY: pin.y,
                    strength: 1.2,
                    timestamp: performance.now()
                };
            }
        }

        // 横位置の範囲制限
        this.horizontalPosition = Math.max(leftWall, Math.min(rightWall, this.horizontalPosition));

        // 縦位置の上限制限
        if (this.position > 1) {
            this.position = 1;
        }
    }

    /**
     * 現在いるエリアを取得する
     * 横位置に基づいてエリアを判定:
     * - 0.0 - 0.33: multiplier (✖️2)
     * - 0.33 - 0.66: auto_fire (打つ)
     * - 0.66 - 1.0: spin (スピン)
     */
    getCurrentArea(): DeviceArea {
        if (this.position >= 0.85) {
            if (this.horizontalPosition < 0.33) {
                return "multiplier";
            } else if (this.horizontalPosition < 0.66) {
                return "auto_fire";
            } else {
                return "spin";
            }
        }
        return "multiplier";
    }

    /**
     * 位置を上部にリセットする（ランダム投入で左右への偏りを均等化）
     */
    resetToTop(): void {
        this.position = 0;
        // 中央固定ではなく、0.35〜0.65の範囲でランダム投入
        this.horizontalPosition = 0.35 + Math.random() * 0.3;
        this.vx = (Math.random() - 0.5) * 0.25;
        this.lastPinRow = -1;
        this.lastCollision = null;
    }
}
