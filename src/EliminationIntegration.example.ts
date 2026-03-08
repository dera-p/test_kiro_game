/**
 * 脱落と勝利判定システムの統合例
 * 
 * このファイルは、EliminationSystemをゲームループに統合する方法を示します。
 * 要件10.1, 10.2, 10.3, 11.1, 11.2, 11.3の実装例です。
 */

import type { Player } from './interfaces/Player';
import type { Board } from './interfaces/Board';
import { PlayerImpl } from './Player';
import { BoardImpl } from './Board';
import { BallImpl } from './Ball';
import {
    checkAllEliminations,
    checkVictory,
    getVictoryMessage,
    isSpectatorMode
} from './EliminationSystem';
import type { PlayerConfig } from './types/core';

/**
 * ゲーム状態を管理するクラス
 */
export class GameWithElimination {
    private board: Board;
    private players: Player[];
    private balls: BallImpl[] = [];
    private winner: Player | null = null;
    private gameOver: boolean = false;

    constructor(playerConfigs: PlayerConfig[]) {
        this.board = new BoardImpl();
        this.players = PlayerImpl.createPlayers(playerConfigs);
        this.board.setPlayers(this.players);
        this.board.initializeCornerAreas();
    }

    /**
     * ゲームループの更新処理
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void {
        // 要件11.3: 勝者が決定したらゲームを停止
        if (this.gameOver) {
            return;
        }

        // プレイヤーの更新
        for (const player of this.players) {
            player.update(deltaTime);

            // 要件10.2: 脱落後は操作無効（canControl()で判定）
            if (!player.canControl()) {
                continue;
            }

            // 自動発射の処理例
            if (player.autoFireActive && player.cannon.canFire()) {
                const ball = player.cannon.fire();
                if (ball) {
                    this.balls.push(ball as BallImpl);
                    player.setBallCount(player.ballCount - 1);
                }
            }
        }

        // 玉の更新
        for (let i = this.balls.length - 1; i >= 0; i--) {
            const ball = this.balls[i];
            ball.update(deltaTime);

            // 壁との衝突判定
            ball.checkWallCollision(this.board);

            // タイルへの着地判定
            const landedTile = ball.checkTileCollision(this.board);
            if (landedTile) {
                // タイルの色を変更
                this.board.setTileColor(landedTile.x, landedTile.y, this.players[ball.playerId].color);
                // 玉を削除
                this.balls.splice(i, 1);
            }
        }

        // 要件10.1: キャノン真下のタイル変更で脱落判定
        const eliminated = checkAllEliminations(this.players, this.board);

        // 脱落したプレイヤーの処理
        for (const player of eliminated) {
            console.log(`Player ${player.id} (${player.color}) has been eliminated!`);
            // 要件10.3: 観戦モードに移行
            console.log(`Player ${player.id} is now in spectator mode: ${isSpectatorMode(player)}`);
        }

        // 要件11.1: 最後の1人での勝利判定
        this.winner = checkVictory(this.players);
        if (this.winner) {
            this.gameOver = true;
            // 要件11.2: 勝利メッセージの表示
            const message = getVictoryMessage(this.winner);
            console.log(message);
        }
    }

    /**
     * プレイヤーが発射コマンドを実行
     * @param playerId プレイヤーID
     */
    playerFire(playerId: number): void {
        const player = this.players[playerId];

        // 要件10.2: 脱落後は操作無効
        if (!player.canControl()) {
            console.log(`Player ${playerId} cannot fire (eliminated or disabled)`);
            return;
        }

        if (player.cannon.canFire()) {
            const ball = player.cannon.fire();
            if (ball) {
                this.balls.push(ball as BallImpl);
                player.setBallCount(player.ballCount - 1);
            }
        }
    }

    /**
     * ゲームの状態を取得
     */
    getGameState() {
        return {
            players: this.players.map(p => ({
                id: p.id,
                color: p.color,
                isEliminated: p.isEliminated,
                isSpectator: isSpectatorMode(p),
                canControl: p.canControl(),
                ballCount: p.ballCount
            })),
            winner: this.winner,
            gameOver: this.gameOver,
            victoryMessage: this.winner ? getVictoryMessage(this.winner) : null
        };
    }

    /**
     * ゲームをリスタート
     * 要件11.4: ゲームの再開オプション
     */
    restart(playerConfigs: PlayerConfig[]): void {
        this.board = new BoardImpl();
        this.players = PlayerImpl.createPlayers(playerConfigs);
        this.board.setPlayers(this.players);
        this.board.initializeCornerAreas();
        this.balls = [];
        this.winner = null;
        this.gameOver = false;
    }
}

// 使用例
export function exampleUsage() {
    const configs: PlayerConfig[] = [
        { color: 'red', isAI: false },
        { color: 'blue', isAI: false },
        { color: 'green', isAI: true, aiDifficulty: 'easy' },
        { color: 'yellow', isAI: true, aiDifficulty: 'hard' }
    ];

    const game = new GameWithElimination(configs);

    // ゲームループのシミュレーション
    const deltaTime = 1 / 60; // 60 FPS

    for (let frame = 0; frame < 1000; frame++) {
        game.update(deltaTime);

        const state = game.getGameState();

        // ゲーム終了チェック
        if (state.gameOver) {
            console.log('Game Over!');
            console.log(`Winner: Player ${state.winner?.id} (${state.winner?.color})`);
            console.log(`Victory Message: ${state.victoryMessage}`);
            break;
        }

        // プレイヤーの状態を表示（100フレームごと）
        if (frame % 100 === 0) {
            console.log(`\nFrame ${frame}:`);
            for (const playerState of state.players) {
                console.log(
                    `Player ${playerState.id} (${playerState.color}): ` +
                    `Eliminated=${playerState.isEliminated}, ` +
                    `Spectator=${playerState.isSpectator}, ` +
                    `CanControl=${playerState.canControl}, ` +
                    `Balls=${playerState.ballCount}`
                );
            }
        }
    }
}

// 実行例（コメントアウト）
// exampleUsage();
