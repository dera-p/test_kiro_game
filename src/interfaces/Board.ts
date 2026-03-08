import type { PlayerColor } from '../types/core';
import type { Player } from './Player';

/**
 * タイルを表すインターフェース
 */
export interface Tile {
    x: number;
    y: number;
    color: PlayerColor | null;
}

/**
 * 50×50のタイルグリッドを管理するボード
 */
export interface Board {
    readonly width: 50;
    readonly height: 50;

    /**
     * 指定座標のタイルを取得する
     * @param x X座標（0〜49）
     * @param y Y座標（0〜49）
     * @returns タイル
     */
    getTile(x: number, y: number): Tile;

    /**
     * 指定座標のタイルの色を設定する
     * バリアが有効な場合は色変更を防止する
     * @param x X座標（0〜49）
     * @param y Y座標（0〜49）
     * @param color プレイヤーの色
     * @returns 色変更が成功した場合true、バリアで防止された場合false
     */
    setTileColor(x: number, y: number, color: PlayerColor): boolean;

    /**
     * プレイヤーリストを設定する（バリア効果のチェックに必要）
     * @param players プレイヤーの配列
     */
    setPlayers(players: Player[]): void;

    /**
     * 4つの角に25×25の初期エリアを設定する
     */
    initializeCornerAreas(): void;
}
