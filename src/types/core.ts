/**
 * 基本的な座標を表す型
 */
export interface Position {
    x: number;
    y: number;
}

/**
 * 2次元ベクトルを表す型
 */
export interface Vector2 {
    x: number;
    y: number;
}

/**
 * プレイヤーの色（任意の色を指定可能）
 */
export type PlayerColor = string;

/**
 * 装置の倍率タイプ
 */
export type MultiplierType = "x2" | "x3" | "x4";

/**
 * 装置のエリア
 */
export type DeviceArea = "multiplier" | "auto_fire" | "spin";

/**
 * ルーレットの効果
 */
export type RouletteEffect = "x3" | "x4" | "barrier" | "disabled" | "plus50" | "plus100" | "plus150" | "steal" | "plus1" | "cross";

/**
 * タイルの状態
 */
export interface TileState {
    color: PlayerColor | null;
}

/**
 * プレイヤーの状態
 */
export interface PlayerState {
    id: number;
    color: PlayerColor;
    ballCount: number;
    isEliminated: boolean;
    cannonAngle: number;
    deviceMultiplier: MultiplierType;
    smallBallPosition: number;
    barrierTimeRemaining: number;
    disabledTimeRemaining: number;
    autoFireActive: boolean;
}

/**
 * 玉の状態
 */
export interface BallState {
    x: number;
    y: number;
    vx: number;
    vy: number;
    playerId: number;
}

/**
 * ゲーム全体の状態
 */
export interface GameState {
    board: TileState[][];
    players: PlayerState[];
    balls: BallState[];
    elapsedTime: number;
    winner: number | null;
}

/**
 * プレイヤー設定
 */
export interface PlayerConfig {
    isAI: boolean;
    aiDifficulty?: "easy" | "hard" | "baby";
    color: PlayerColor;
    position?: number; // キャノンの位置（0=左上, 1=右上, 2=左下, 3=右下）
    inputType?: 'keyboard' | 'gamepad'; // 人間プレイヤーの入力タイプ
}
