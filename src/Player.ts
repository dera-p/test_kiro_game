import type { Player } from './interfaces/Player';
import type { PlayerColor, PlayerConfig } from './types/core';
import type { Cannon } from './interfaces/Cannon';
import type { Device as IDevice } from './interfaces/Device';
import { CannonImpl } from './Cannon';
import { Device } from './Device';

/**
 * プレイヤーの状態を管理する実装
 */
export class PlayerImpl implements Player {
    id: number;
    color: PlayerColor;
    ballCount: number;
    isEliminated: boolean;
    isAI: boolean;
    aiDifficulty?: "easy" | "hard" | "baby";
    barrierActive: boolean;
    barrierTimeRemaining: number;
    disabledTimeRemaining: number;
    autoFireActive: boolean;
    temporaryBallCount: number;
    temporaryBallTimeRemaining: number;
    lastRouletteEffect: string | null;
    rouletteEffectDisplayTime: number;
    savedRouletteEffects: string[];
    firedBallCount: number;
    cannon: Cannon;
    device: IDevice;

    /**
     * プレイヤーを作成する
     * @param id プレイヤーID（0〜3）
     * @param config プレイヤー設定
     * @param boardWidth ボードの幅（デフォルト50）
     * @param boardHeight ボードの高さ（デフォルト50）
     */
    constructor(
        id: number,
        config: PlayerConfig,
        boardWidth: number = 50,
        boardHeight: number = 50
    ) {
        // 要件2.1: 1〜4人のプレイヤーをサポート（ID: 0〜3）
        if (id < 0 || id > 3) {
            throw new Error(`Invalid player id: ${id}. Must be 0-3.`);
        }

        this.id = id;
        this.color = config.color;
        this.ballCount = 10; // 初期玉数を10に増やす（自動発射対策）
        this.isEliminated = false;

        // 要件2.2, 2.3: 人間/AI設定の反映
        this.isAI = config.isAI;
        this.aiDifficulty = config.aiDifficulty;

        // 状態効果の初期化
        this.barrierActive = false;
        this.barrierTimeRemaining = 0;
        this.disabledTimeRemaining = 0;
        this.autoFireActive = false;
        this.temporaryBallCount = 0;
        this.temporaryBallTimeRemaining = 0;
        this.lastRouletteEffect = null;
        this.rouletteEffectDisplayTime = 0;
        this.savedRouletteEffects = []; // 保存された効果のリスト
        this.firedBallCount = 0; // 打った玉の数

        // キャノンと装置の初期化
        this.cannon = CannonImpl.createAtCorner(config.position !== undefined ? config.position : id, boardWidth, boardHeight);
        this.device = new Device(id);
    }

    /**
     * プレイヤーの状態を更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void {
        // バリアの時間管理（要件9.2, 9.3）
        if (this.barrierActive && this.barrierTimeRemaining > 0) {
            this.barrierTimeRemaining -= deltaTime;
            if (this.barrierTimeRemaining <= 0) {
                this.barrierActive = false;
                this.barrierTimeRemaining = 0;
            }
        }

        // 無効化の時間管理（要件8.6）
        if (this.disabledTimeRemaining > 0) {
            this.disabledTimeRemaining -= deltaTime;
            if (this.disabledTimeRemaining <= 0) {
                this.disabledTimeRemaining = 0;
            }
        }

        // 一時的な玉の時間管理
        if (this.temporaryBallTimeRemaining > 0) {
            this.temporaryBallTimeRemaining -= deltaTime;
            if (this.temporaryBallTimeRemaining <= 0) {
                // 一時的な玉を削除
                this.ballCount -= this.temporaryBallCount;
                if (this.ballCount < 1) {
                    this.ballCount = 1; // 最低1個は残す
                }
                this.temporaryBallCount = 0;
                this.temporaryBallTimeRemaining = 0;
            }
        }

        // スピンの効果表示時間管理
        if (this.rouletteEffectDisplayTime > 0) {
            this.rouletteEffectDisplayTime -= deltaTime;
            if (this.rouletteEffectDisplayTime <= 0) {
                this.rouletteEffectDisplayTime = 0;
                this.lastRouletteEffect = null;
            }
        }

        // 要件3.1, 3.4: キャノンは常に回転（脱落後も継続）
        this.cannon.rotate(deltaTime);

        // 装置の更新
        this.device.update(deltaTime);
    }

    /**
     * プレイヤーが操作可能かどうかを判定する
     * @returns 操作可能な場合true
     */
    canControl(): boolean {
        // 要件10.2: 脱落後は操作無効
        if (this.isEliminated) {
            return false;
        }

        // 要件8.6: 無効化中は操作無効
        if (this.disabledTimeRemaining > 0) {
            return false;
        }

        return true;
    }

    /**
     * プレイヤーを脱落させる
     * 要件10.1, 10.2: キャノン真下のタイルが奪われたら脱落
     */
    eliminate(): void {
        this.isEliminated = true;
    }

    /**
     * バリアを発動する
     * @param duration バリアの持続時間（秒）デフォルトは30秒
     * 要件9.1, 9.2: バリアで自分の色のマスを守る
     */
    activateBarrier(duration: number = 30): void {
        this.barrierActive = true;
        this.barrierTimeRemaining = duration;
    }

    /**
     * プレイヤーを無効化する
     * @param duration 無効化の持続時間（秒）デフォルトは30秒
     * 要件8.6: 30秒間何もできない
     */
    disable(duration: number = 30): void {
        this.disabledTimeRemaining = duration;
    }

    /**
     * 玉数を増やす（倍率適用）
     * @param multiplier 倍率（2, 3, 4）
     * 要件6.1, 6.2, 6.3: 玉数を倍増（上限1兆）
     */
    multiplyBalls(multiplier: number): void {
        const MAX_BALL_COUNT = 1_000_000_000_000; // 1兆
        const newCount = this.ballCount * multiplier;

        // 要件6.3: 上限を超える場合は1兆に制限
        this.ballCount = Math.min(newCount, MAX_BALL_COUNT);
    }

    /**
     * 玉数を設定する
     * @param count 新しい玉数
     */
    setBallCount(count: number): void {
        const MAX_BALL_COUNT = 1_000_000_000_000;
        this.ballCount = Math.max(0, Math.min(count, MAX_BALL_COUNT));
    }

    /**
     * 複数のプレイヤーを作成する静的ファクトリメソッド
     * @param configs プレイヤー設定の配列
     * @param boardWidth ボードの幅（デフォルト50）
     * @param boardHeight ボードの高さ（デフォルト50）
     * @returns プレイヤーの配列
     */
    static createPlayers(
        configs: PlayerConfig[],
        boardWidth: number = 50,
        boardHeight: number = 50
    ): PlayerImpl[] {
        // 要件2.1: 1〜4人のプレイヤーをサポート
        if (configs.length < 1 || configs.length > 4) {
            throw new Error(`Invalid number of players: ${configs.length}. Must be 1-4.`);
        }

        // 要件2.4: 各プレイヤーに一意の色を割り当て
        const colors = new Set(configs.map(c => c.color));
        if (colors.size !== configs.length) {
            throw new Error('Each player must have a unique color');
        }

        return configs.map((config, index) =>
            new PlayerImpl(index, config, boardWidth, boardHeight)
        );
    }
}
