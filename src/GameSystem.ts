import type { GameSystem } from './interfaces/GameSystem';
import type { PlayerConfig, GameState, BallState, PlayerState, TileState, RouletteEffect } from './types/core';
import type { Ball } from './interfaces/Ball';
import { BoardImpl } from './Board';
import { PlayerImpl } from './Player';
import { BallImpl } from './Ball';
import { AutoFireController } from './AutoFireController';
import { checkAllEliminations, checkVictory } from './EliminationSystem';
import { applyMultiplierEffect } from './DeviceEffects';
import { Roulette } from './Roulette';
import { applyRouletteEffect } from './RouletteEffects';
import { AIControllerImpl } from './AIController';

/**
 * ゲーム全体を統括するメインコントローラーの実装
 * 要件1.1-1.5, 3.3, 12.1, 12.2, 12.4
 */
export class GameSystemImpl implements GameSystem {
    private board: BoardImpl;
    private players: PlayerImpl[] = [];
    private balls: Ball[] = [];
    private autoFireControllers: Map<number, AutoFireController> = new Map();
    private aiControllers: Map<number, AIControllerImpl> = new Map();
    private roulette: Roulette = new Roulette();
    private elapsedTime: number = 0;
    private timeLimit: number = 0; // 制限時間（秒、0は無制限）
    private isTimeUpState: boolean = false;
    private winner: PlayerImpl | null = null;
    private isRunning: boolean = false;

    constructor() {
        this.board = new BoardImpl();
    }

    /**
     * ゲームを初期化する
     * 要件1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.4
     * @param playerConfig プレイヤー設定の配列（1〜4人）
     */
    initialize(playerConfig: PlayerConfig[]): void {
        // 要件2.1: 1〜4人のプレイヤーをサポート
        if (playerConfig.length < 1 || playerConfig.length > 4) {
            throw new Error(`Invalid number of players: ${playerConfig.length}. Must be 1-4.`);
        }

        // プレイヤーを作成
        this.players = PlayerImpl.createPlayers(playerConfig);

        // ボードにプレイヤーを設定（バリア効果のため）
        this.board.setPlayers(this.players);

        // 要件1.3: 4つの角に12×12の初期エリアを設定
        this.board.initializeCornerAreas();

        // デバッグ: 初期化後のキャノン下のタイルの色を確認
        console.log('=== 初期化後のキャノン下のタイルの色 ===');
        for (const player of this.players) {
            const cannonPos = player.cannon.position;
            const tileX = Math.floor(cannonPos.x);
            const tileY = Math.floor(cannonPos.y);
            const tile = this.board.getTile(tileX, tileY);
            console.log(`プレイヤー${player.id + 1} (${player.color}): キャノン位置=(${tileX}, ${tileY}), タイルの色=${tile.color}`);
        }

        // 各プレイヤーに自動発射コントローラーを作成
        for (const player of this.players) {
            this.autoFireControllers.set(player.id, new AutoFireController());

            // 要件13.1: AIプレイヤーにAIコントローラーを作成
            if (player.isAI && player.aiDifficulty) {
                this.aiControllers.set(player.id, new AIControllerImpl(player.aiDifficulty));
            }
        }

        // 初期化
        this.balls = [];
        this.elapsedTime = 0;
        this.winner = null;
        this.isRunning = false;
    }

    /**
     * ゲームを開始する
     */
    start(): void {
        this.isRunning = true;
    }

    /**
     * ゲーム状態を更新する
     * 要件3.3: 30fps以上のゲームループ
     * 要件12.1, 12.2: ストップウォッチ機能
     * @param deltaTime 前回の更新からの経過時間（秒）
     */
    update(deltaTime: number): void {
        if (!this.isRunning || this.winner !== null) {
            return;
        }

        // 要件12.1, 12.2: 経過時間を更新
        this.elapsedTime += deltaTime;

        // プレイヤーの更新
        for (const player of this.players) {
            this.updatePlayer(player, deltaTime);
        }

        // 玉の更新
        this.updateBalls(deltaTime);

        // 脱落判定（最初の3秒はスキップ）
        // ゲームが始まったばかりの時は、脱落チェックをしないよ！
        if (this.elapsedTime >= 3.0) {
            checkAllEliminations(this.players, this.board);
        }

        // 勝利判定
        const victor = checkVictory(this.players);
        if (victor) {
            this.winner = victor as PlayerImpl;
            this.isRunning = false; // 要件11.3: ゲームを停止
            return;
        }

        // 制限時間（タイムアップ）による陣地勝敗判定
        if (this.timeLimit > 0 && this.elapsedTime >= this.timeLimit) {
            this.isTimeUpState = true;
            this.resolveTimeUpVictory();
            this.isRunning = false;
        }
    }

    /**
     * 自動発射を更新する（回転ごとに発射）
     * @param player プレイヤー
     * @param controller 自動発射コントローラー
     */
    private updateAutoFire(player: PlayerImpl, controller: AutoFireController): void {
        // 玉数が0の場合は停止して玉数を1に戻す
        if (player.ballCount <= 0) {
            console.log(`Auto-fire stopped for player ${player.id} - no balls left, resetting to 1`);
            controller.stop();
            player.autoFireActive = false; // 自動発射フラグをオフ
            player.ballCount = 1; // 自動発射終了後に玉数を1に戻す
            return;
        }

        // AutoFireControllerを使って回転検知と発射を行う
        // ただし、Cannonの内部ballCountではなくPlayerのballCountを使用
        // 一時的にCannonのballCountを設定
        player.cannon.setBallCount(player.ballCount);

        const firedBalls = controller.update(player.cannon);

        if (firedBalls.length > 0) {
            console.log(`Auto-fire: Player ${player.id} fired ${firedBalls.length} balls, ballCount: ${player.ballCount} -> ${player.cannon.getBallCount()}`);
        }

        // Cannonから発射された玉をゲームに追加
        this.balls.push(...firedBalls);

        // 打った玉の数をカウント
        player.firedBallCount += firedBalls.length;

        // Playerの玉数を同期
        player.ballCount = player.cannon.getBallCount();

        // 玉数が0になったら自動発射を停止して1に戻す
        if (player.ballCount <= 0) {
            console.log(`Auto-fire stopped for player ${player.id} - no balls left after firing, resetting to 1`);
            controller.stop();
            player.autoFireActive = false;
            player.ballCount = 1;
        }

        // Cannonの元のballCountを復元（実際にはPlayerのballCountを使うので不要だが念のため）
        player.cannon.setBallCount(player.ballCount);
    }

    /**
     * プレイヤーの状態を更新する
     * @param player プレイヤー
     * @param deltaTime 経過時間（秒）
     */
    private updatePlayer(player: PlayerImpl, deltaTime: number): void {
        // バリアと無効化の時間管理
        if (player.barrierActive && player.barrierTimeRemaining > 0) {
            player.barrierTimeRemaining -= deltaTime;
            if (player.barrierTimeRemaining <= 0) {
                player.barrierActive = false;
                player.barrierTimeRemaining = 0;
            }
        }

        if (player.disabledTimeRemaining > 0) {
            player.disabledTimeRemaining -= deltaTime;
            if (player.disabledTimeRemaining <= 0) {
                player.disabledTimeRemaining = 0;
                // 無効化が切れたら玉数を1にリセット
                player.ballCount = 1;
                player.cannon.setBallCount(1);
            }
        }

        // スピンの効果表示時間管理
        if (player.rouletteEffectDisplayTime > 0) {
            player.rouletteEffectDisplayTime -= deltaTime;
            if (player.rouletteEffectDisplayTime <= 0) {
                player.rouletteEffectDisplayTime = 0;
                player.lastRouletteEffect = null;
            }
        }

        // キャノンの回転
        player.cannon.rotate(deltaTime);

        // 要件13.2, 13.3, 13.4: AIプレイヤーの発射判断
        if (player.isAI && !player.isEliminated && player.canControl() && !player.autoFireActive) {
            const aiController = this.aiControllers.get(player.id);
            if (aiController) {
                // カードを使うかどうかを判断
                if (player.savedRouletteEffects.length > 0) {
                    const cardIndex = aiController.decideUseCard(player, this.players);
                    if (cardIndex >= 0) {
                        console.log(`AI Player ${player.id} using card at index ${cardIndex}`);
                        this.useSavedEffect(player.id, cardIndex);
                    }
                }

                // 発射するかどうかを判断
                if (player.ballCount > 0) {
                    const shouldFire = aiController.decideFire(player.cannon, this.board, this.players);
                    if (shouldFire) {
                        this.fire(player.id);
                    }
                }
            }
        }

        // 装置のエリア進入チェック
        const enteredArea = player.device.update(deltaTime);

        if (enteredArea && !player.isEliminated) {
            console.log(`Player ${player.id} (${player.color}) entered area: ${enteredArea}, ballCount before: ${player.ballCount}`);

            // 要件7.3: 自動発射中は装置エリア進入を無視
            const autoFireController = this.autoFireControllers.get(player.id);
            if (autoFireController?.isActive()) {
                return;
            }

            // エリアごとの効果を適用
            switch (enteredArea) {
                case 'multiplier':
                    // 要件6.1, 6.2, 6.3: 倍率エリアで玉数を倍増
                    const newBallCount = applyMultiplierEffect(
                        player.ballCount,
                        player.device.multiplierArea
                    );
                    player.setBallCount(newBallCount);
                    console.log(`Multiplier effect: ${player.ballCount} -> ${newBallCount}`);
                    break;

                case 'auto_fire':
                    // 要件7.1: 自動発射を開始（baby AIは自動発射しない）
                    if (player.canControl() && player.ballCount > 0 && player.aiDifficulty !== 'baby') {
                        console.log(`Auto-fire started for player ${player.id}`);
                        player.autoFireActive = true;
                        autoFireController?.start(player.cannon);
                    }
                    break;

                case 'spin':
                    // 要件8.1, 8.2: ルーレットを発動
                    if (player.canControl()) {
                        const effect = this.roulette.spin();
                        console.log(`Roulette effect: ${effect}`);

                        // クロス（スピア）に止まったときはその場でフィールド中央を十字に塗る
                        if (effect === 'cross') {
                            applyRouletteEffect('cross', player, this.players, this.board);
                        }



                        // 効果を保存リストに追加（カードとして保存）
                        if (player.savedRouletteEffects.length < 3) {
                            player.savedRouletteEffects.push(effect);
                            player.lastRouletteEffect = effect;
                        } else {
                            // 手札が満杯でもクロスが止まった場合は演出用の効果を表示
                            player.lastRouletteEffect = effect === 'cross' ? 'cross' : 'FULL!';
                        }
                        // スピンの効果を表示用に保存（3秒間表示）
                        player.rouletteEffectDisplayTime = 3;




                    }
                    break;
            }
        }

        // 自動発射の更新（無効化中は発射しない）
        const autoFireController = this.autoFireControllers.get(player.id);
        if (autoFireController?.isActive() && player.canControl()) {
            // 自動発射用のカスタム更新（プレイヤーの玉数を使用）
            this.updateAutoFire(player, autoFireController);

            // 要件7.5, 7.6: 自動発射停止時に装置を再開
            if (!autoFireController.isActive()) {
                player.autoFireActive = false;
            }
        }
    }

    /**
     * すべての玉を更新する
     * @param deltaTime 経過時間（秒）
     */
    private updateBalls(deltaTime: number): void {
        const ballsToRemove: Ball[] = [];

        for (const ball of this.balls) {
            // 玉の位置を更新
            ball.update(deltaTime);

            // 壁との衝突チェック
            ball.checkWallCollision(this.board);

            // タイルとの衝突チェック
            const tile = ball.checkTileCollision(this.board);
            if (tile) {
                const player = this.players.find(p => p.id === ball.playerId);
                if (player) {
                    // 自分の色のマスには反応しない（そのまま飛んでいく）
                    if (tile.color === player.color) {
                        continue; // 玉を削除せず、次の玉へ
                    }

                    // 他の色のマスまたは空白のマスの場合のみ色を変更して玉を削除
                    this.board.setTileColor(tile.x, tile.y, player.color);
                }

                // 玉を削除
                ballsToRemove.push(ball);
            }
        }

        // 削除対象の玉を除去
        this.balls = this.balls.filter(ball => !ballsToRemove.includes(ball));
    }

    /**
     * プレイヤーが発射コマンドを実行する
     * @param playerId プレイヤーID
     * @returns 発射された玉、または発射できない場合はnull
     */
    fire(playerId: number): Ball | null {
        const player = this.players.find(p => p.id === playerId);
        if (!player || !player.canControl() || player.ballCount <= 0) {
            return null;
        }

        // プレイヤーの玉数を減らす（最低1個は残す）
        player.ballCount--;
        if (player.ballCount < 1) {
            player.ballCount = 1;
        }

        // 打った玉の数をカウント
        player.firedBallCount++;

        // キャノンから玉を発射（キャノンの内部ballCountは使わない）
        const speed = 80; // タイル/秒（速く！）
        const velocity = {
            x: Math.cos(player.cannon.angle) * speed,
            y: Math.sin(player.cannon.angle) * speed
        };

        const ball = new BallImpl(
            { ...player.cannon.position },
            velocity,
            player.id
        );

        this.balls.push(ball);
        return ball;
    }

    /**
     * 保存された効果を使う
     * @param playerId プレイヤーID
     * @param effectIndex 効果のインデックス
     */
    useSavedEffect(playerId: number, effectIndex: number): void {
        const player = this.players.find(p => p.id === playerId);
        if (!player || !player.canControl() || player.isEliminated) {
            return;
        }

        if (effectIndex < 0 || effectIndex >= player.savedRouletteEffects.length) {
            return;
        }

        const effect = player.savedRouletteEffects[effectIndex];
        console.log(`Using saved effect: ${effect}`);

        // 効果を適用
        applyRouletteEffect(effect as RouletteEffect, player, this.players, this.board);

        // カードを削除
        player.savedRouletteEffects.splice(effectIndex, 1);
    }

    /**
     * 現在のゲーム状態を保存する
     * 要件15.1, 15.3
     * @returns ゲーム状態
     */
    save(): GameState {
        // ボード状態を保存
        const boardState: TileState[][] = [];
        for (let y = 0; y < this.board.height; y++) {
            boardState[y] = [];
            for (let x = 0; x < this.board.width; x++) {
                const tile = this.board.getTile(x, y);
                boardState[y][x] = { color: tile.color };
            }
        }

        // プレイヤー状態を保存
        const playerStates: PlayerState[] = this.players.map(player => ({
            id: player.id,
            color: player.color,
            ballCount: player.ballCount,
            isEliminated: player.isEliminated,
            cannonAngle: player.cannon.angle,
            deviceMultiplier: player.device.multiplierArea,
            smallBallPosition: player.device.smallBall.position,
            barrierTimeRemaining: player.barrierTimeRemaining,
            disabledTimeRemaining: player.disabledTimeRemaining,
            autoFireActive: player.autoFireActive
        }));

        // 玉の状態を保存
        const ballStates: BallState[] = this.balls.map(ball => ({
            x: ball.position.x,
            y: ball.position.y,
            vx: ball.velocity.x,
            vy: ball.velocity.y,
            playerId: ball.playerId
        }));

        return {
            board: boardState,
            players: playerStates,
            balls: ballStates,
            elapsedTime: this.elapsedTime,
            winner: this.winner?.id ?? null
        };
    }

    /**
     * ゲーム状態を読み込む
     * 要件15.2, 15.4
     * @param state 読み込むゲーム状態
     */
    load(state: GameState): void {
        // ボード状態を復元
        for (let y = 0; y < this.board.height; y++) {
            for (let x = 0; x < this.board.width; x++) {
                const tileState = state.board[y][x];
                if (tileState.color) {
                    this.board.setTileColor(x, y, tileState.color);
                }
            }
        }

        // プレイヤー状態を復元
        for (const playerState of state.players) {
            const player = this.players.find(p => p.id === playerState.id);
            if (player) {
                player.ballCount = playerState.ballCount;
                player.isEliminated = playerState.isEliminated;
                player.cannon.angle = playerState.cannonAngle;
                player.device.multiplierArea = playerState.deviceMultiplier;
                player.device.smallBall.position = playerState.smallBallPosition;
                player.barrierTimeRemaining = playerState.barrierTimeRemaining;
                player.barrierActive = playerState.barrierTimeRemaining > 0;
                player.disabledTimeRemaining = playerState.disabledTimeRemaining;
                player.autoFireActive = playerState.autoFireActive;

                // 自動発射状態を復元
                const autoFireController = this.autoFireControllers.get(player.id);
                if (playerState.autoFireActive && autoFireController) {
                    autoFireController.start(player.cannon);
                }
            }
        }

        // 玉の状態を復元
        this.balls = state.balls.map(ballState =>
            new BallImpl(
                { x: ballState.x, y: ballState.y },
                { x: ballState.vx, y: ballState.vy },
                ballState.playerId
            )
        );

        // その他の状態を復元
        this.elapsedTime = state.elapsedTime;
        if (state.winner !== null) {
            this.winner = this.players.find(p => p.id === state.winner) ?? null;
            this.isRunning = false;
        }
    }

    /**
     * ゲームが実行中かどうかを取得する
     * @returns 実行中の場合true
     */
    getIsRunning(): boolean {
        return this.isRunning;
    }

    /**
     * 勝者を取得する
     * @returns 勝者、または勝者がいない場合はnull
     */
    getWinner(): PlayerImpl | null {
        return this.winner;
    }

    /**
     * 経過時間を取得する
     * 要件12.1, 12.4
     * @returns 経過時間（秒）
     */
    getElapsedTime(): number {
        return this.elapsedTime;
    }

    /**
     * プレイヤーのリストを取得する
     * @returns プレイヤーの配列
     */
    getPlayers(): PlayerImpl[] {
        return this.players;
    }

    /**
     * ボードを取得する
     * @returns ボード
     */
    getBoard(): BoardImpl {
        return this.board;
    }

    /**
     * 玉のリストを取得する
     * @returns 玉の配列
     */
    getBalls(): Ball[] {
        return this.balls;
    }

    /** 制限時間を設定する（秒、0は無制限） */
    setTimeLimit(seconds: number): void {
        this.timeLimit = seconds;
    }

    /** 制限時間を取得する */
    getTimeLimit(): number {
        return this.timeLimit;
    }

    /** 残り時間を取得する（秒） */
    getTimeRemaining(): number {
        return this.timeLimit > 0 ? Math.max(0, this.timeLimit - this.elapsedTime) : 0;
    }

    /** タイムアップで終了したかどうか */
    isTimeUp(): boolean {
        return this.isTimeUpState;
    }

    /**
     * タイムアップ時に陣地タイル数が最も多い生存プレイヤーを勝者として判定する
     */
    private resolveTimeUpVictory(): void {
        const alivePlayers = this.players.filter(p => !p.isEliminated);
        if (alivePlayers.length === 0) {
            return;
        }

        const tileCounts = new Map<string, number>();
        for (let y = 0; y < this.board.height; y++) {
            for (let x = 0; x < this.board.width; x++) {
                const c = this.board.getTile(x, y).color;
                if (c) {
                    tileCounts.set(c, (tileCounts.get(c) || 0) + 1);
                }
            }
        }

        let bestPlayer = alivePlayers[0];
        let maxTiles = -1;

        for (const p of alivePlayers) {
            const count = tileCounts.get(p.color) || 0;
            if (count > maxTiles) {
                maxTiles = count;
                bestPlayer = p;
            } else if (count === maxTiles) {
                if (p.firedBallCount > bestPlayer.firedBallCount) {
                    bestPlayer = p;
                }
            }
        }

        this.winner = bestPlayer;
        console.log(`⏱️ TIME UP! 勝者: Player ${bestPlayer.id + 1} (陣地: ${maxTiles}マス)`);
    }
}
