import type { RouletteEffect } from '../types/core';

/**
 * スピンエリアで発動するルーレット
 */
export interface Roulette {
    /**
     * ルーレットを回して効果をランダムに選択する
     * @returns 選ばれた効果
     */
    spin(): RouletteEffect;
}
