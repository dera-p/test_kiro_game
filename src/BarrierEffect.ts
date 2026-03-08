import type { PlayerColor } from './types/core';
import type { Player } from './interfaces/Player';

/**
 * バリア効果の実装
 * 
 * 要件9.1: バリアが有効な間、プレイヤーの色のタイルは他の色に変更されない
 * 要件9.2: バリアは30秒間有効
 * 要件9.3: 30秒経過後、バリアは解除される
 * 要件9.4: バリアの残り時間を表示する
 */

/**
 * タイルの色変更が許可されているかチェックする
 * 
 * @param currentColor 現在のタイルの色
 * @param newColor 変更しようとしている色
 * @param players すべてのプレイヤー
 * @returns 色変更が許可されている場合true、バリアで防止される場合false
 */
export function canChangeTileColor(
    currentColor: PlayerColor | null,
    newColor: PlayerColor,
    players: Player[]
): boolean {
    // タイルに色がない場合は常に変更可能
    if (currentColor === null) {
        return true;
    }

    // 同じ色に変更する場合は常に許可
    if (currentColor === newColor) {
        return true;
    }

    // 現在の色のプレイヤーを探す
    const currentColorPlayer = players.find(p => p.color === currentColor);

    // プレイヤーが見つからない場合は変更可能
    if (!currentColorPlayer) {
        return true;
    }

    // 要件9.1: バリアが有効な場合は色変更を防止
    if (currentColorPlayer.barrierActive && currentColorPlayer.barrierTimeRemaining > 0) {
        return false;
    }

    // バリアが無効な場合は変更可能
    return true;
}

/**
 * バリアの残り時間を更新する
 * 
 * @param player プレイヤー
 * @param deltaTime 経過時間（秒）
 */
export function updateBarrierTime(player: Player, deltaTime: number): void {
    if (player.barrierTimeRemaining > 0) {
        // 要件9.2, 9.3: 残り時間を減らし、0になったらバリアを解除
        player.barrierTimeRemaining = Math.max(0, player.barrierTimeRemaining - deltaTime);

        if (player.barrierTimeRemaining === 0) {
            player.barrierActive = false;
        }
    }
}
