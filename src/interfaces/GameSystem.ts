import type { PlayerConfig, GameState } from '../types/core';

/**
 * ゲーム全体を統括するメインコントローラー
 */
export interface GameSystem {
    /**
     * ゲームを初期化する
     * @param playerConfig プレイヤー設定の配列（1〜4人）
     */
    initialize(playerConfig: PlayerConfig[]): void;

    /**
     * ゲームを開始する
     */
    start(): void;

    /**
     * ゲーム状態を更新する
     * @param deltaTime 前回の更新からの経過時間（秒）
     */
    update(deltaTime: number): void;

    /**
     * 現在のゲーム状態を保存する
     * @returns ゲーム状態
     */
    save(): GameState;

    /**
     * ゲーム状態を読み込む
     * @param state 読み込むゲーム状態
     */
    load(state: GameState): void;

    /**
     * 保存された効果を使う
     * @param playerId プレイヤーID
     * @param effectIndex 効果のインデックス
     */
    useSavedEffect(playerId: number, effectIndex: number): void;
}
