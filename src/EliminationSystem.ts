import type { Player } from './interfaces/Player';
import type { Board } from './interfaces/Board';

/**
 * プレイヤーの脱落と勝利判定を管理するシステム
 * 要件10.1, 10.2, 10.3, 11.1, 11.2, 11.3
 */

/**
 * キャノンの位置からその真下のタイル座標を取得する
 * @param playerId プレイヤーID（0〜3）
 * @param boardWidth ボードの幅
 * @param boardHeight ボードの高さ
 * @returns タイルの座標
 */
export function getCannonTilePosition(
    playerId: number,
    boardWidth: number = 50,
    boardHeight: number = 50
): { x: number; y: number } {
    // キャノンは4つの角に配置される
    const positions = [
        { x: 0, y: 0 },                           // 左上 - Player 0
        { x: boardWidth - 1, y: 0 },              // 右上 - Player 1
        { x: 0, y: boardHeight - 1 },             // 左下 - Player 2
        { x: boardWidth - 1, y: boardHeight - 1 } // 右下 - Player 3
    ];

    if (playerId < 0 || playerId >= positions.length) {
        throw new Error(`Invalid playerId: ${playerId}. Must be 0-3.`);
    }

    return positions[playerId];
}

/**
 * プレイヤーのキャノン真下のタイルが自分の色でなくなったかチェックし、
 * 脱落判定を行う
 * @param player チェック対象のプレイヤー
 * @param board ゲームボード
 * @returns 脱落した場合true
 * 要件10.1: キャノン真下のタイルが他の色に変わったら脱落
 */
export function checkElimination(player: Player, board: Board): boolean {
    // すでに脱落している場合はスキップ
    if (player.isEliminated) {
        return false;
    }

    const tilePos = getCannonTilePosition(player.id, board.width, board.height);
    const tile = board.getTile(tilePos.x, tilePos.y);

    // キャノン真下のタイルが自分の色でない場合、脱落
    if (tile.color !== player.color) {
        // 要件10.2: 脱落時にすべての操作を無効化
        player.eliminate();
        return true;
    }

    return false;
}

/**
 * すべてのプレイヤーの脱落判定を行う
 * @param players プレイヤーの配列
 * @param board ゲームボード
 * @returns 新たに脱落したプレイヤーの配列
 */
export function checkAllEliminations(players: Player[], board: Board): Player[] {
    const eliminated: Player[] = [];

    for (const player of players) {
        if (checkElimination(player, board)) {
            eliminated.push(player);
        }
    }

    return eliminated;
}

/**
 * 勝者を判定する
 * @param players プレイヤーの配列
 * @returns 勝者のプレイヤー、または勝者がいない場合はnull
 * 要件11.1: 最後の1人が勝者
 */
export function checkVictory(players: Player[]): Player | null {
    const activePlayers = players.filter(p => !p.isEliminated);

    // 要件11.1: 脱落していないプレイヤーが1人だけの場合、そのプレイヤーが勝者
    if (activePlayers.length === 1) {
        return activePlayers[0];
    }

    return null;
}

/**
 * 勝利メッセージを生成する
 * @param winner 勝者のプレイヤー
 * @returns 勝利メッセージ
 * 要件11.2: 勝利メッセージの表示
 */
export function getVictoryMessage(winner: Player): string {
    return `プレイヤー ${winner.id + 1} (${winner.color}) の勝利！`;
}

/**
 * 観戦モードかどうかを判定する
 * @param player プレイヤー
 * @returns 観戦モードの場合true
 * 要件10.3: 脱落後は観戦モード
 */
export function isSpectatorMode(player: Player): boolean {
    return player.isEliminated;
}
