import type { RouletteEffect } from './types/core';
import type { Player } from './interfaces/Player';

/**
 * ルーレット効果の適用ロジック
 * 
 * 要件8.3, 8.4, 8.5, 8.6に対応:
 * - ✖️3: 装置の✖️2エリアを✖️3に変更
 * - ✖️4: 装置の✖️2エリアを✖️4に変更
 * - バリア: 30秒間のバリアを発動
 * - 30秒間無効化: 30秒間すべての操作を無効化
 * - +1: 玉を1個追加（永続）
 * - +50: 玉を50個追加
 * - +100: 玉を100個追加
 * - +150: 玉を150個追加
 * - 奪う: ランダムな相手から全ての玉を奪う（最低1個は残す、30秒後に返す）
 */

/** バリアの持続時間（秒） */
export const BARRIER_DURATION = 30;

/** 無効化の持続時間（秒） */
export const DISABLED_DURATION = 30;

/** 一時的な玉の持続時間（秒） */
export const TEMPORARY_BALL_DURATION = 30;

/**
 * ルーレット効果をプレイヤーに適用する
 * 
 * @param effect ルーレットで選ばれた効果
 * @param player 効果を適用するプレイヤー
 * @param allPlayers すべてのプレイヤー（奪う効果で使用）
 */
export function applyRouletteEffect(effect: RouletteEffect, player: Player, allPlayers?: Player[]): void {
    switch (effect) {
        case "x3":
            // 要件8.3: 装置の✖️2エリアを✖️3に変更
            player.device.setMultiplierArea("x3");
            break;

        case "x4":
            // 要件8.4: 装置の✖️2エリアを✖️4に変更
            player.device.setMultiplierArea("x4");
            break;

        case "barrier":
            // 要件8.5: 30秒間のバリアを発動
            player.barrierActive = true;
            player.barrierTimeRemaining = BARRIER_DURATION;
            break;

        case "disabled":
            // 要件8.6: ランダムな相手を30秒間無効化
            if (allPlayers) {
                const opponents = allPlayers.filter(p => p.id !== player.id && !p.isEliminated);
                if (opponents.length > 0) {
                    const randomOpponent = opponents[Math.floor(Math.random() * opponents.length)];
                    randomOpponent.disabledTimeRemaining = DISABLED_DURATION;
                    console.log(`Player ${player.id} disabled Player ${randomOpponent.id} for ${DISABLED_DURATION} seconds`);
                }
            }
            break;

        case "plus1":
            // 玉を1個追加（永続）
            player.ballCount += 1;
            break;

        case "plus50":
            // 玉を50個追加（30秒後に削除）
            player.ballCount += 50;
            player.temporaryBallCount += 50;
            player.temporaryBallTimeRemaining = TEMPORARY_BALL_DURATION;
            break;

        case "plus100":
            // 玉を100個追加（30秒後に削除）
            player.ballCount += 100;
            player.temporaryBallCount += 100;
            player.temporaryBallTimeRemaining = TEMPORARY_BALL_DURATION;
            break;

        case "plus150":
            // 玉を150個追加（30秒後に削除）
            player.ballCount += 150;
            player.temporaryBallCount += 150;
            player.temporaryBallTimeRemaining = TEMPORARY_BALL_DURATION;
            break;

        case "steal":
            // ランダムな相手から全ての玉を奪う（30秒後に返す）
            // 相手の玉が1個以下にならないようにする
            if (allPlayers) {
                const opponents = allPlayers.filter(p => p.id !== player.id && !p.isEliminated && p.ballCount > 1);
                if (opponents.length > 0) {
                    const randomOpponent = opponents[Math.floor(Math.random() * opponents.length)];
                    // 相手の全ての玉を奪う（最低1個は残す）
                    const stealAmount = randomOpponent.ballCount - 1;
                    if (stealAmount > 0) {
                        randomOpponent.ballCount -= stealAmount;
                        player.ballCount += stealAmount;
                        player.temporaryBallCount += stealAmount;
                        player.temporaryBallTimeRemaining = TEMPORARY_BALL_DURATION;
                        console.log(`Player ${player.id} stole ${stealAmount} balls from Player ${randomOpponent.id} (all balls!)`);
                    }
                }
            }
            break;
    }
}
