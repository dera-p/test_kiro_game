import type { Device as IDevice, SmallBall as ISmallBall } from './interfaces/Device';
import type { DeviceArea, MultiplierType } from './types/core';
import { SmallBall } from './SmallBall';

/**
 * 装置システム（✖️2、打つ、スピン）の実装
 * 
 * 要件5.1, 5.2, 5.3に対応:
 * - 1つのSmallBallを含む
 * - 3つのエリア（multiplier, auto_fire, spin）を持つ
 * - エリア進入時にSmallBallを上部にリセット
 */
export class Device implements IDevice {
    /** プレイヤーID */
    playerId: number;

    /** 小さい玉 */
    smallBall: ISmallBall;

    /** 倍率エリアのタイプ */
    multiplierArea: MultiplierType;

    /**
     * Deviceを作成する
     * @param playerId プレイヤーID
     * @param fallSpeed SmallBallの落下速度（デフォルト: 0.5 - 速く落ちる）
     */
    constructor(playerId: number, fallSpeed: number = 0.5) {
        this.playerId = playerId;
        this.smallBall = new SmallBall(fallSpeed);
        this.multiplierArea = "x2";
    }

    /**
     * 装置の状態を更新する
     * 要件5.1, 5.3: SmallBallの自動落下とエリア進入検知
     * 
     * @param deltaTime 経過時間（秒）
     * @returns エリアに進入した場合、そのエリア。進入していない場合はnull
     */
    update(deltaTime: number): DeviceArea | null {
        // 更新前の位置を記録
        const previousPosition = this.smallBall.position;

        // SmallBallを更新
        this.smallBall.update(deltaTime);

        // 下部（0.85以上）に到達したかチェック
        if (previousPosition < 0.85 && this.smallBall.position >= 0.85) {
            // 下部に到達したので、エリアを判定
            const currentArea = this.smallBall.getCurrentArea();
            this.processAreaEntry(currentArea);
            return currentArea;
        }

        return null;
    }

    /**
     * エリア進入時の処理を行う
     * 要件5.3: エリア進入時にSmallBallを上部にリセット
     * 
     * @param _area 進入したエリア（現在は使用していないが、将来の拡張のために保持）
     */
    processAreaEntry(_area: DeviceArea): void {
        // SmallBallを上部にリセット
        this.smallBall.resetToTop();

        // 各エリアの効果は、このメソッドを呼び出す側（Playerなど）で処理される
        // ここではSmallBallのリセットのみを行う
    }

    /**
     * 倍率エリアのタイプを変更する
     * 要件8.3, 8.4: ルーレットで✖️3、✖️4に変更（30秒後に元に戻る）
     * 
     * @param multiplier 新しい倍率タイプ
     */
    setMultiplierArea(multiplier: MultiplierType): void {
        this.multiplierArea = multiplier;

        // 30秒後に✖️2に戻す
        if (multiplier === 'x3' || multiplier === 'x4') {
            setTimeout(() => {
                this.multiplierArea = 'x2';
            }, 30000); // 30秒 = 30000ミリ秒
        }
    }
}
