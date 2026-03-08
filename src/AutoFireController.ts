import type { Cannon } from './interfaces/Cannon';
import type { Ball } from './interfaces/Ball';

/**
 * 自動発射を管理するコントローラー
 * 
 * 要件7.1, 7.2, 7.4, 7.5, 7.6に対応:
 * - 自動発射フラグの管理
 * - 回転ごとの自動発射ロジック
 * - 玉数0での停止処理
 */
export class AutoFireController {
    /** 自動発射が有効かどうか */
    private active: boolean = false;

    /** 前回の角度（回転検知用） */
    private previousAngle: number = 0;

    /** 回転完了を検知するための閾値（ラジアン） */
    private readonly rotationThreshold: number = Math.PI / 72; // 2.5度（連射スピードをさらに速く）

    /**
     * 自動発射を開始する
     * 要件7.1: 打つエリアに入ったときに自動発射を開始
     * 
     * @param cannon 対象のキャノン
     */
    start(cannon: Cannon): void {
        this.active = true;
        this.previousAngle = cannon.angle;
    }

    /**
     * 自動発射を停止する
     * 要件7.5: 玉数が0になったときに自動発射を停止
     */
    stop(): void {
        this.active = false;
    }

    /**
     * 自動発射が有効かどうかを取得する
     * 
     * @returns 自動発射が有効な場合true
     */
    isActive(): boolean {
        return this.active;
    }

    /**
     * 自動発射の更新処理を行う
     * 要件7.2: 回転ごとに1つの玉を発射
     * 要件7.4: 発射ごとに玉数を減らす
     * 要件7.5: 玉数が0になったら停止
     * 
     * @param cannon 対象のキャノン
     * @returns 発射された玉の配列（発射されなかった場合は空配列）
     */
    update(cannon: Cannon): Ball[] {
        if (!this.active) {
            return [];
        }

        // 要件7.5: 玉数が0の場合は停止
        if (!cannon.canFire()) {
            this.stop();
            return [];
        }

        // 回転を検知（角度が閾値以上変化したら1回転とみなす）
        const angleDiff = this.calculateAngleDifference(this.previousAngle, cannon.angle);

        if (angleDiff >= this.rotationThreshold) {
            // 要件7.2: 回転ごとに1つの玉を発射
            const ball = cannon.fire();
            this.previousAngle = cannon.angle;

            if (ball) {
                // 要件7.5: 発射後に玉数が0になったら停止
                if (!cannon.canFire()) {
                    this.stop();
                }
                return [ball];
            }
        }

        return [];
    }

    /**
     * 2つの角度の差を計算する（0〜2πの範囲で正規化）
     * 
     * @param angle1 角度1（ラジアン）
     * @param angle2 角度2（ラジアン）
     * @returns 角度の差（ラジアン、常に正の値）
     */
    private calculateAngleDifference(angle1: number, angle2: number): number {
        let diff = angle2 - angle1;

        // 角度を0〜2πの範囲に正規化
        while (diff < 0) {
            diff += 2 * Math.PI;
        }
        while (diff >= 2 * Math.PI) {
            diff -= 2 * Math.PI;
        }

        return diff;
    }
}
