import type { PlayerColor } from '../types/core';
import type { Cannon } from './Cannon';
import type { Device } from './Device';

/**
 * プレイヤーの状態を管理
 */
export interface Player {
    /** プレイヤーID */
    id: number;

    /** プレイヤーの色 */
    color: PlayerColor;

    /** 玉の数 */
    ballCount: number;

    /** 脱落しているかどうか */
    isEliminated: boolean;

    /** AIプレイヤーかどうか */
    isAI: boolean;

    /** AI難易度（AIの場合のみ） */
    aiDifficulty?: "easy" | "hard" | "baby";

    /** バリアが有効かどうか */
    barrierActive: boolean;

    /** バリアの残り時間（秒） */
    barrierTimeRemaining: number;

    /** 無効化の残り時間（秒） */
    disabledTimeRemaining: number;

    /** 自動発射が有効かどうか */
    autoFireActive: boolean;

    /** 一時的に追加された玉の数 */
    temporaryBallCount: number;

    /** 一時的な玉の残り時間（秒） */
    temporaryBallTimeRemaining: number;

    /** 最後に出たスピンの効果 */
    lastRouletteEffect: string | null;

    /** スピンの効果を表示する残り時間（秒） */
    rouletteEffectDisplayTime: number;

    /** 保存された効果のリスト（カードとして保存） */
    savedRouletteEffects: string[];

    /** 打った玉の数（統計用） */
    firedBallCount: number;

    /** プレイヤーのキャノン */
    cannon: Cannon;

    /** プレイヤーの装置 */
    device: Device;

    /**
     * プレイヤーの状態を更新する
     * @param deltaTime 経過時間（秒）
     */
    update(deltaTime: number): void;

    /**
     * プレイヤーが操作可能かどうかを判定する
     * @returns 操作可能な場合true
     */
    canControl(): boolean;

    /**
     * プレイヤーを脱落させる
     */
    eliminate(): void;

    /**
     * バリアを発動する
     * @param duration バリアの持続時間（秒）
     */
    activateBarrier(duration?: number): void;

    /**
     * プレイヤーを無効化する
     * @param duration 無効化の持続時間（秒）
     */
    disable(duration?: number): void;

    /**
     * 玉数を増やす（倍率適用）
     * @param multiplier 倍率
     */
    multiplyBalls(multiplier: number): void;

    /**
     * 玉数を設定する
     * @param count 新しい玉数
     */
    setBallCount(count: number): void;
}
