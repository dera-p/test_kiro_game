/**
 * AutoFireController統合例
 * 
 * このファイルは、AutoFireControllerをDeviceとCannonと統合する方法を示す例です。
 * 実際のゲームシステムでは、PlayerクラスやGameSystemクラスでこのような統合を行います。
 */

import { Device } from './Device';
import { CannonImpl } from './Cannon';
import { AutoFireController } from './AutoFireController';
import { applyMultiplierEffect } from './DeviceEffects';
import type { Ball } from './interfaces/Ball';
import type { DeviceArea } from './types/core';

/**
 * プレイヤーの状態を管理するクラス（例）
 */
class PlayerManager {
    private device: Device;
    private cannon: CannonImpl;
    private autoFireController: AutoFireController;
    private playerId: number;

    constructor(playerId: number) {
        this.playerId = playerId;
        this.device = new Device(playerId);
        this.cannon = CannonImpl.createAtCorner(playerId);
        this.autoFireController = new AutoFireController();

        // 初期玉数を設定
        this.cannon.setBallCount(10);
    }

    /**
     * プレイヤーの状態を更新する
     * 
     * @param deltaTime 経過時間（秒）
     * @returns 発射された玉の配列
     */
    update(deltaTime: number): Ball[] {
        const firedBalls: Ball[] = [];

        // キャノンを常に回転させる（要件3.1）
        this.cannon.rotate(deltaTime);

        // 自動発射中かどうかで処理を分岐
        if (this.autoFireController.isActive()) {
            // 要件7.2: 自動発射中は回転ごとに発射
            const balls = this.autoFireController.update(this.cannon);
            firedBalls.push(...balls);

            // 要件7.3: 自動発射中は装置を無効化
            // （device.update()を呼ばない）

            // 要件7.5, 7.6: 玉数が0になったら自動発射停止、装置再開
            if (!this.autoFireController.isActive()) {
                console.log(`Player ${this.playerId}: 自動発射が停止しました`);
            }
        } else {
            // 通常時は装置を更新
            const enteredArea = this.device.update(deltaTime);

            if (enteredArea) {
                this.handleDeviceAreaEntry(enteredArea);
            }
        }

        return firedBalls;
    }

    /**
     * 装置のエリア進入時の処理
     * 
     * @param area 進入したエリア
     */
    private handleDeviceAreaEntry(area: DeviceArea): void {
        switch (area) {
            case 'multiplier':
                // 要件6.1: 倍率エリアの効果
                this.applyMultiplierEffect();
                break;

            case 'auto_fire':
                // 要件7.1: 打つエリアで自動発射開始
                this.startAutoFire();
                break;

            case 'spin':
                // 要件8.1: スピンエリアでルーレット発動
                this.activateRoulette();
                break;
        }
    }

    /**
     * 倍率エリアの効果を適用する
     */
    private applyMultiplierEffect(): void {
        const currentBallCount = this.cannon.getBallCount();
        const newBallCount = applyMultiplierEffect(
            currentBallCount,
            this.device.multiplierArea
        );
        this.cannon.setBallCount(newBallCount);

        console.log(
            `Player ${this.playerId}: 玉数が ${currentBallCount} から ${newBallCount} に増えました`
        );
    }

    /**
     * 自動発射を開始する
     */
    private startAutoFire(): void {
        console.log(`Player ${this.playerId}: 自動発射を開始します`);
        this.autoFireController.start(this.cannon);
    }

    /**
     * ルーレットを発動する（実装例）
     */
    private activateRoulette(): void {
        console.log(`Player ${this.playerId}: ルーレットを発動します`);
        // ルーレットの実装は別タスクで行う
    }

    /**
     * 手動で玉を発射する
     * 
     * @returns 発射された玉、または発射できない場合はnull
     */
    fireBall(): Ball | null {
        // 自動発射中は手動発射を無効化
        if (this.autoFireController.isActive()) {
            return null;
        }

        return this.cannon.fire();
    }

    /**
     * 現在の玉数を取得する
     */
    getBallCount(): number {
        return this.cannon.getBallCount();
    }

    /**
     * 自動発射中かどうかを取得する
     */
    isAutoFiring(): boolean {
        return this.autoFireController.isActive();
    }
}

/**
 * 使用例
 */
export function example() {
    // プレイヤーを作成
    const player = new PlayerManager(0);

    // ゲームループのシミュレーション
    console.log('=== ゲーム開始 ===');
    console.log(`初期玉数: ${player.getBallCount()}`);

    // 通常の更新（装置が動作）
    for (let i = 0; i < 5; i++) {
        const balls = player.update(0.1); // 0.1秒ごとに更新
        if (balls.length > 0) {
            console.log(`${balls.length}個の玉が発射されました`);
        }
    }

    // 手動発射
    console.log('\n=== 手動発射 ===');
    const ball = player.fireBall();
    if (ball) {
        console.log('玉を発射しました');
        console.log(`残り玉数: ${player.getBallCount()}`);
    }

    // 自動発射のシミュレーション
    // （実際には装置のSmallBallが打つエリアに入ったときに発動）
    console.log('\n=== 自動発射開始 ===');
    // player.startAutoFire(); // privateメソッドなので直接呼べない
    // 代わりに、装置が打つエリアに入るまで更新を続ける

    console.log('\n=== ゲーム終了 ===');
}

// 実行例（コメントアウト）
// example();

export { PlayerManager };
