import type { AIController } from './interfaces/AIController';
import type { Cannon } from './interfaces/Cannon';
import type { Board } from './interfaces/Board';
import type { Player } from './interfaces/Player';

/**
 * AI プレイヤーの判断ロジックの実装
 * 要件13.1-13.5
 */
export class AIControllerImpl implements AIController {
    difficulty: "easy" | "hard" | "baby";
    private lastDecisionTime: number = 0;
    private decisionCooldown: number;

    /**
     * AIコントローラーを作成する
     * @param difficulty AI難易度
     */
    constructor(difficulty: "easy" | "hard" | "baby") {
        this.difficulty = difficulty;

        // baby: 2〜4秒のゆっくりした間隔
        // Easy: 0.3-0.7秒
        // Hard: 0.05-0.15秒（とても速い）
        this.decisionCooldown = this.difficulty === "baby"
            ? 2.0 + Math.random() * 2.0
            : this.difficulty === "easy"
                ? 0.3 + Math.random() * 0.4
                : 0.05 + Math.random() * 0.1;
    }

    /**
     * 発射するかどうかを判断する
     * 要件13.2: AIはキャノンの回転を観察して発射コマンドを実行
     * @param cannon 自分のキャノン
     * @param board ゲームボード
     * @param allPlayers すべてのプレイヤー（自分を含む）
     * @returns 発射する場合true
     */
    decideFire(cannon: Cannon, board: Board, allPlayers: Player[]): boolean {
        const currentTime = Date.now() / 1000;

        // 要件13.5: 自然なタイミング（クールダウン）
        if (currentTime - this.lastDecisionTime < this.decisionCooldown) {
            return false;
        }

        let shouldFire = false;

        if (this.difficulty === "baby") {
            // baby AI: ほぼ発射しない（0.5%の確率でランダムに発射）
            shouldFire = Math.random() < 0.005;
        } else if (this.difficulty === "easy") {
            // 要件13.4: Easy AIは準最適な判断をする
            shouldFire = this.decideFireEasy(cannon, board, allPlayers);
        } else {
            // 要件13.3: Hard AIは最適な判断をする
            shouldFire = this.decideFireHard(cannon, board, allPlayers);
        }

        if (shouldFire) {
            this.lastDecisionTime = currentTime;
            // 次のクールダウンをランダムに設定
            this.decisionCooldown = this.difficulty === "baby"
                ? 2.0 + Math.random() * 2.0
                : this.difficulty === "easy"
                    ? 0.3 + Math.random() * 0.4
                    : 0.05 + Math.random() * 0.1;
        }

        return shouldFire;
    }

    /**
     * カードを使うかどうかを判断する
     * @param player 自分のプレイヤー
     * @param _allPlayers すべてのプレイヤー
     * @returns 使うカードのインデックス、使わない場合は-1
     */
    decideUseCard(player: Player, _allPlayers: Player[]): number {
        if (player.savedRouletteEffects.length === 0) {
            return -1;
        }

        // ランダムに使うかどうかを決める（50%の確率で使う）
        if (Math.random() > 0.5) {
            return -1;
        }

        // 優先順位を決める
        const priorities: { [key: string]: number } = {
            'plus1': 10,      // すぐに使う
            'plus50': 9,
            'cross': 8.5,     // 中央十字塗り
            'plus100': 8,
            'plus150': 7,
            'x3': 6,
            'x4': 5,
            'barrier': 4,     // 攻撃されている時に使う
            'steal': 3,       // 相手が多い時に使う
            'disabled': 2     // 相手を妨害
        };

        // 最も優先度の高いカードを探す
        let bestIndex = -1;
        let bestPriority = -1;

        player.savedRouletteEffects.forEach((effect, index) => {
            const priority = priorities[effect] || 0;
            if (priority > bestPriority) {
                bestPriority = priority;
                bestIndex = index;
            }
        });

        return bestIndex;
    }

    /**
     * 発射するかどうかを判断する
     * 要件13.2: AIはキャノンの回転を観察して発射コマンドを実行
     * @param cannon 自分のキャノン
     * @param board ゲームボード
     * @param allPlayers すべてのプレイヤー（自分を含む）
     * @returns 発射する場合true
     */
    decideFire_old(cannon: Cannon, board: Board, allPlayers: Player[]): boolean {
        const currentTime = Date.now() / 1000;

        // 要件13.5: 自然なタイミング（クールダウン）
        if (currentTime - this.lastDecisionTime < this.decisionCooldown) {
            return false;
        }

        let shouldFire = false;

        if (this.difficulty === "easy") {
            // 要件13.4: Easy AIは準最適な判断をする
            shouldFire = this.decideFireEasy(cannon, board, allPlayers);
        } else {
            // 要件13.5: Hard AIは最適に近い判断をする
            shouldFire = this.decideFireHard(cannon, board, allPlayers);
        }

        if (shouldFire) {
            this.lastDecisionTime = currentTime;
            // 次のクールダウンをランダム化
            this.decisionCooldown = this.difficulty === "easy"
                ? 0.3 + Math.random() * 0.4
                : 0.1 + Math.random() * 0.2;
        }

        return shouldFire;
    }

    /**
     * Easy AIの発射判断
     * 要件13.4: 準最適な判断（ランダムだが有効な判断）
     */
    private decideFireEasy(cannon: Cannon, board: Board, _allPlayers: Player[]): boolean {
        // 30%の確率で発射を試みる
        if (Math.random() > 0.3) {
            return false;
        }

        // 現在の角度で発射した場合の着地点を簡易計算
        const landingPoint = this.estimateLandingPoint(cannon, board);
        if (!landingPoint) {
            return false;
        }

        // 着地点が有効な範囲内かチェック
        if (landingPoint.x < 0 || landingPoint.x >= board.width ||
            landingPoint.y < 0 || landingPoint.y >= board.height) {
            return false;
        }

        // 50%の確率で発射（ランダム性を持たせる）
        return Math.random() > 0.5;
    }

    /**
     * Hard AIの発射判断
     * 要件13.5: 最適に近い判断（戦略的）
     */
    private decideFireHard(cannon: Cannon, board: Board, allPlayers: Player[]): boolean {
        const player = allPlayers.find(p => p.id === cannon.playerId);
        if (!player) {
            return false;
        }

        // 現在の角度で発射した場合の着地点を計算
        const landingPoint = this.estimateLandingPoint(cannon, board);
        if (!landingPoint) {
            return false;
        }

        // 着地点が有効な範囲内かチェック
        if (landingPoint.x < 0 || landingPoint.x >= board.width ||
            landingPoint.y < 0 || landingPoint.y >= board.height) {
            return false;
        }

        // 着地点のタイルを取得
        const targetTile = board.getTile(
            Math.floor(landingPoint.x),
            Math.floor(landingPoint.y)
        );

        // 戦略的判断
        const score = this.evaluateShot(targetTile, player, allPlayers, board);

        // スコアが閾値を超えたら発射（より積極的に）
        return score > 0.4;
    }

    /**
     * 発射の評価スコアを計算
     * @param targetTile 着地予定のタイル
     * @param player 自分のプレイヤー
     * @param allPlayers すべてのプレイヤー
     * @param board ゲームボード
     * @returns 評価スコア（0-1）
     */
    private evaluateShot(
        targetTile: { x: number; y: number; color: string | null },
        player: Player,
        allPlayers: Player[],
        _board: Board
    ): number {
        let score = 0;

        // 既に自分の色の場合はスコアが低い
        if (targetTile.color === player.color) {
            score += 0.1;
        } else if (targetTile.color === null) {
            // 空白のタイルは中程度の価値
            score += 0.5;
        } else {
            // 敵の色のタイルは高い価値
            score += 0.7;
        }

        // 敵のキャノン真下に近いほど高スコア
        for (const enemy of allPlayers) {
            if (enemy.id === player.id || enemy.isEliminated) {
                continue;
            }

            const cannonPos = enemy.cannon.position;
            const distance = Math.sqrt(
                Math.pow(targetTile.x - cannonPos.x, 2) +
                Math.pow(targetTile.y - cannonPos.y, 2)
            );

            // キャノンに近いほどボーナス
            if (distance < 3) {
                score += 0.3;
            } else if (distance < 5) {
                score += 0.2;
            }
        }

        return Math.min(score, 1.0);
    }

    /**
     * 着地点を推定する（簡易的な物理シミュレーション）
     * @param cannon キャノン
     * @param board ボード
     * @returns 推定着地点、または計算できない場合はnull
     */
    private estimateLandingPoint(
        cannon: Cannon,
        board: Board
    ): { x: number; y: number } | null {
        const speed = 50; // Cannon.tsと同じ速度
        const vx = Math.cos(cannon.angle) * speed;
        const vy = Math.sin(cannon.angle) * speed;

        let x = cannon.position.x;
        let y = cannon.position.y;

        // 最大100ステップまでシミュレーション
        const maxSteps = 100;
        const dt = 0.016; // 約60fps

        for (let i = 0; i < maxSteps; i++) {
            x += vx * dt;
            y += vy * dt;

            // ボード内に着地した場合
            if (x >= 0 && x < board.width && y >= 0 && y < board.height) {
                // 整数座標に丸める
                const tileX = Math.floor(x);
                const tileY = Math.floor(y);

                // タイルの中心に近い場合は着地と判定
                const centerX = tileX + 0.5;
                const centerY = tileY + 0.5;
                const distToCenter = Math.sqrt(
                    Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
                );

                if (distToCenter < 0.4) {
                    return { x: tileX, y: tileY };
                }
            }

            // ボード外に出た場合は計算を中断
            if (x < -5 || x > board.width + 5 || y < -5 || y > board.height + 5) {
                return null;
            }
        }

        return null;
    }

    /**
     * ボード状態を評価する
     * 要件13.3: Hard AIはボード状態を評価して戦略的判断をする
     * @param board ゲームボード
     * @param playerId 評価するプレイヤーのID
     * @param allPlayers すべてのプレイヤー
     * @returns 評価スコア（高いほど良い状態）
     */
    evaluateBoardState(board: Board, playerId: number, allPlayers: Player[]): number {
        const player = allPlayers.find(p => p.id === playerId);
        if (!player) {
            return 0;
        }

        let score = 0;

        // 自分の色のタイル数をカウント
        let myTiles = 0;
        let totalTiles = 0;

        for (let y = 0; y < board.height; y++) {
            for (let x = 0; x < board.width; x++) {
                const tile = board.getTile(x, y);
                if (tile.color === player.color) {
                    myTiles++;
                }
                if (tile.color !== null) {
                    totalTiles++;
                }
            }
        }

        // 陣地の割合をスコアに反映
        if (totalTiles > 0) {
            score += (myTiles / totalTiles) * 100;
        }

        // 玉数をスコアに反映
        score += Math.log10(player.ballCount + 1) * 10;

        // バリアが有効な場合はボーナス
        if (player.barrierActive) {
            score += 20;
        }

        // 無効化されている場合はペナルティ
        if (player.disabledTimeRemaining > 0) {
            score -= 30;
        }

        return score;
    }
}
