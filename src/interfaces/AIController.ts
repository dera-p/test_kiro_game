import type { Cannon } from './Cannon';
import type { Board } from './Board';
import type { Player } from './Player';

/**
 * AI プレイヤーの判断ロジック
 * 要件13.1-13.5
 */
export interface AIController {
    /** AI難易度 */
    difficulty: "easy" | "hard" | "baby";

    /**
     * 発射するかどうかを判断する
     * @param cannon 自分のキャノン
     * @param board ゲームボード
     * @param allPlayers すべてのプレイヤー（自分を含む）
     * @returns 発射する場合true
     */
    decideFire(cannon: Cannon, board: Board, allPlayers: Player[]): boolean;

    /**
     * カードを使うかどうかを判断する
     * @param player 自分のプレイヤー
     * @param allPlayers すべてのプレイヤー
     * @returns 使うカードのインデックス、使わない場合は-1
     */
    decideUseCard(player: Player, allPlayers: Player[]): number;

    /**
     * ボード状態を評価する（hard AIで使用）
     * @param board ゲームボード
     * @param playerId 評価するプレイヤーのID
     * @param allPlayers すべてのプレイヤー
     * @returns 評価スコア（高いほど良い状態）
     */
    evaluateBoardState(board: Board, playerId: number, allPlayers: Player[]): number;
}
