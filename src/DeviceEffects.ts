import type { MultiplierType } from './types/core';

/**
 * 玉数の最大値（1兆）
 * 要件6.2: 上限1兆の制限
 */
export const MAX_BALL_COUNT = 1_000_000_000_000;

/**
 * 倍率エリアの効果を適用する
 * 要件6.1: 玉数を倍増させる
 * 要件6.2, 6.3: 上限1兆を超えないように制限
 * 
 * @param currentBallCount 現在の玉数
 * @param multiplier 倍率タイプ
 * @returns 倍率適用後の玉数（上限1兆）
 */
export function applyMultiplierEffect(
    currentBallCount: number,
    multiplier: MultiplierType
): number {
    // 倍率を数値に変換
    const multiplierValue = getMultiplierValue(multiplier);

    // 玉数を倍増
    const newBallCount = currentBallCount * multiplierValue;

    // 要件6.3: 上限1兆を超える場合は1兆に制限
    return Math.min(newBallCount, MAX_BALL_COUNT);
}

/**
 * 倍率タイプから数値を取得する
 * 
 * @param multiplier 倍率タイプ
 * @returns 倍率の数値
 */
function getMultiplierValue(multiplier: MultiplierType): number {
    switch (multiplier) {
        case 'x2':
            return 2;
        case 'x3':
            return 3;
        case 'x4':
            return 4;
    }
}
