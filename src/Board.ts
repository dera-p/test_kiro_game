import type { Board, Tile } from './interfaces/Board';
import type { PlayerColor } from './types/core';
import type { Player } from './interfaces/Player';
import { canChangeTileColor } from './BarrierEffect';

/**
 * 35×35のタイルグリッドを管理するボードの実装
 */
export class BoardImpl implements Board {
    readonly width = 50 as const;
    readonly height = 50 as const;
    private tiles: Tile[][];
    private players: Player[] = [];

    constructor() {
        // 50×50のタイルグリッドを初期化
        this.tiles = [];
        for (let y = 0; y < this.height; y++) {
            this.tiles[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.tiles[y][x] = {
                    x,
                    y,
                    color: null
                };
            }
        }
    }

    /**
     * プレイヤーリストを設定する（バリア効果のチェックに必要）
     * @param players プレイヤーの配列
     */
    setPlayers(players: Player[]): void {
        this.players = players;
    }

    /**
     * 指定座標のタイルを取得する
     * @param x X座標（0〜34）
     * @param y Y座標（0〜34）
     * @returns タイル
     * @throws 座標が範囲外の場合エラー
     */
    getTile(x: number, y: number): Tile {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            throw new Error(`Tile coordinates out of bounds: (${x}, ${y})`);
        }
        return this.tiles[y][x];
    }

    /**
     * 指定座標のタイルの色を設定する
     * バリアが有効な場合は色変更を防止する
     * @param x X座標（0〜34）
     * @param y Y座標（0〜34）
     * @param color プレイヤーの色
     * @throws 座標が範囲外の場合エラー
     * @returns 色変更が成功した場合true、バリアで防止された場合false
     */
    setTileColor(x: number, y: number, color: PlayerColor): boolean {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            throw new Error(`Tile coordinates out of bounds: (${x}, ${y})`);
        }

        const currentColor = this.tiles[y][x].color;

        // 要件9.1: バリアが有効な場合は色変更を防止
        if (!canChangeTileColor(currentColor, color, this.players)) {
            return false;
        }

        this.tiles[y][x].color = color;
        return true;
    }

    /**
     * 4つの角に25×25の初期エリアを設定する
     * プレイヤーの色と位置を使用する
     */
    initializeCornerAreas(): void {
        const areaSize = 25;

        // プレイヤーが設定されていない場合は何もしない
        if (this.players.length === 0) {
            return;
        }

        // 各プレイヤーの初期エリアを設定
        for (const player of this.players) {
            const color = player.color;
            const position = player.cannon.position;

            // キャノンの位置から初期エリアを設定
            // 左上 (0, 0)
            if (position.x === 0 && position.y === 0) {
                for (let y = 0; y < areaSize; y++) {
                    for (let x = 0; x < areaSize; x++) {
                        this.setTileColor(x, y, color);
                    }
                }
            }
            // 右上 (49, 0)
            else if (position.x === this.width - 1 && position.y === 0) {
                for (let y = 0; y < areaSize; y++) {
                    for (let x = this.width - areaSize; x < this.width; x++) {
                        this.setTileColor(x, y, color);
                    }
                }
            }
            // 左下 (0, 49)
            else if (position.x === 0 && position.y === this.height - 1) {
                for (let y = this.height - areaSize; y < this.height; y++) {
                    for (let x = 0; x < areaSize; x++) {
                        this.setTileColor(x, y, color);
                    }
                }
            }
            // 右下 (49, 49)
            else if (position.x === this.width - 1 && position.y === this.height - 1) {
                for (let y = this.height - areaSize; y < this.height; y++) {
                    for (let x = this.width - areaSize; x < this.width; x++) {
                        this.setTileColor(x, y, color);
                    }
                }
            }
        }
    }
}
