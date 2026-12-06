import type { Roulette as IRoulette } from './interfaces/Roulette';
import type { RouletteEffect } from './types/core';

/**
 * スピンエリアで発動するルーレットの実装
 * 
 * 要件8.1, 8.2に対応:
 * - スピンエリアで発動
 * - 10の効果（✖️3、✖️4、バリア、30秒間無効化、+50、+100、+150、奪う、+1、クロス）をランダムに選択
 * - +1は他の効果より高確率で出現
 */
export class Roulette implements IRoulette {
    /** 利用可能な効果のリストと重み */
    private readonly weightedEffects: { effect: RouletteEffect; weight: number }[] = [
        { effect: "x3", weight: 1 },
        { effect: "x4", weight: 1 },
        { effect: "barrier", weight: 1 },
        { effect: "disabled", weight: 1 },
        { effect: "plus50", weight: 1 },
        { effect: "plus100", weight: 1 },
        { effect: "plus150", weight: 1 },
        { effect: "steal", weight: 1 },
        { effect: "cross", weight: 1 },
        { effect: "plus1", weight: 3 }  // +1は3倍の確率（低く）
    ];

    /**
     * ルーレットを回して効果をランダムに選択する
     * 重み付けされた確率で効果を選択
     * 
     * @returns 選ばれた効果
     */
    spin(): RouletteEffect {
        // 全ての重みの合計を計算
        const totalWeight = this.weightedEffects.reduce((sum, item) => sum + item.weight, 0);

        // ランダムな値を生成（0 から totalWeight の間）
        const random = Math.random() * totalWeight;

        // 重みに基づいて効果を選択
        let currentWeight = 0;
        for (const item of this.weightedEffects) {
            currentWeight += item.weight;
            if (random < currentWeight) {
                return item.effect;
            }
        }

        // フォールバック（通常は到達しない）
        return "plus1";
    }
}
