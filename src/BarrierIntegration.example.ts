/**
 * バリア効果の統合例
 * 
 * このファイルは、バリア効果がゲームシステムでどのように動作するかを示す例です。
 */

import { BoardImpl } from './Board';
import { applyRouletteEffect } from './RouletteEffects';
import { updateBarrierTime } from './BarrierEffect';
import type { Player } from './interfaces/Player';
import type { Device } from './interfaces/Device';
import type { Cannon } from './interfaces/Cannon';

/**
 * バリア効果の統合例
 */
class BarrierIntegrationExample {
    private board: BoardImpl;
    private players: Player[];

    constructor() {
        this.board = new BoardImpl();
        this.players = this.createMockPlayers();
        this.board.setPlayers(this.players);
    }

    /**
     * モックプレイヤーを作成
     */
    private createMockPlayers(): Player[] {
        const createMockPlayer = (id: number, color: 'red' | 'blue'): Player => ({
            id,
            color,
            ballCount: 10,
            isEliminated: false,
            isAI: false,
            barrierActive: false,
            barrierTimeRemaining: 0,
            disabledTimeRemaining: 0,
            autoFireActive: false,
            temporaryBallCount: 0,
            temporaryBallTimeRemaining: 0,
            lastRouletteEffect: null,
            rouletteEffectDisplayTime: 0,
            savedRouletteEffects: [],
            firedBallCount: 0,
            cannon: {} as Cannon,
            device: {} as Device,
            update: () => { },
            canControl: () => true,
            eliminate: () => { },
            activateBarrier: () => { },
            disable: () => { },
            multiplyBalls: () => { },
            setBallCount: () => { }
        } as Player);

        return [
            createMockPlayer(0, 'red'),
            createMockPlayer(1, 'blue'),
        ];
    }

    /**
     * シナリオ1: バリアなしでの通常の色変更
     */
    runScenario1() {
        console.log('\n=== シナリオ1: バリアなしでの通常の色変更 ===');

        // 赤のタイルを設定
        this.board.setTileColor(10, 10, 'red');
        console.log(`タイル(10, 10)の色: ${this.board.getTile(10, 10).color}`);

        // 青に変更（成功するはず）
        const success = this.board.setTileColor(10, 10, 'blue');
        console.log(`色変更の結果: ${success ? '成功' : '失敗'}`);
        console.log(`タイル(10, 10)の色: ${this.board.getTile(10, 10).color}`);
    }

    /**
     * シナリオ2: バリア発動後の色変更防止
     */
    runScenario2() {
        console.log('\n=== シナリオ2: バリア発動後の色変更防止 ===');

        const redPlayer = this.players[0];

        // ルーレットでバリアを発動
        console.log('ルーレットでバリアを発動...');
        applyRouletteEffect('barrier', redPlayer);
        console.log(`バリア状態: ${redPlayer.barrierActive}`);
        console.log(`バリア残り時間: ${redPlayer.barrierTimeRemaining}秒`);

        // 赤のタイルを設定
        this.board.setTileColor(15, 15, 'red');
        console.log(`タイル(15, 15)の色: ${this.board.getTile(15, 15).color}`);

        // 青に変更を試みる（失敗するはず）
        const success = this.board.setTileColor(15, 15, 'blue');
        console.log(`色変更の結果: ${success ? '成功' : '失敗（バリアで保護）'}`);
        console.log(`タイル(15, 15)の色: ${this.board.getTile(15, 15).color}`);
    }

    /**
     * シナリオ3: バリアの時間経過と解除
     */
    runScenario3() {
        console.log('\n=== シナリオ3: バリアの時間経過と解除 ===');

        const redPlayer = this.players[0];

        // バリアを発動
        applyRouletteEffect('barrier', redPlayer);
        console.log(`初期バリア時間: ${redPlayer.barrierTimeRemaining}秒`);

        // 赤のタイルを設定
        this.board.setTileColor(20, 20, 'red');

        // 10秒経過
        console.log('\n10秒経過...');
        updateBarrierTime(redPlayer, 10);
        console.log(`バリア残り時間: ${redPlayer.barrierTimeRemaining}秒`);
        console.log(`バリア状態: ${redPlayer.barrierActive}`);

        // 色変更を試みる（まだ失敗するはず）
        let success = this.board.setTileColor(20, 20, 'blue');
        console.log(`色変更の結果: ${success ? '成功' : '失敗（バリアで保護）'}`);

        // さらに20秒経過（合計30秒）
        console.log('\nさらに20秒経過（合計30秒）...');
        updateBarrierTime(redPlayer, 20);
        console.log(`バリア残り時間: ${redPlayer.barrierTimeRemaining}秒`);
        console.log(`バリア状態: ${redPlayer.barrierActive}`);

        // 色変更を試みる（今度は成功するはず）
        success = this.board.setTileColor(20, 20, 'blue');
        console.log(`色変更の結果: ${success ? '成功' : '失敗'}`);
        console.log(`タイル(20, 20)の色: ${this.board.getTile(20, 20).color}`);
    }

    /**
     * シナリオ4: 複数プレイヤーのバリア
     */
    runScenario4() {
        console.log('\n=== シナリオ4: 複数プレイヤーのバリア ===');

        const redPlayer = this.players[0];
        const bluePlayer = this.players[1];

        // 両方のプレイヤーにバリアを発動
        console.log('両プレイヤーにバリアを発動...');
        applyRouletteEffect('barrier', redPlayer);
        applyRouletteEffect('barrier', bluePlayer);

        // 赤と青のタイルを設定
        this.board.setTileColor(5, 5, 'red');
        this.board.setTileColor(6, 6, 'blue');

        // 赤のタイルを青に変更を試みる（失敗）
        let success1 = this.board.setTileColor(5, 5, 'blue');
        console.log(`赤→青の変更: ${success1 ? '成功' : '失敗（バリアで保護）'}`);

        // 青のタイルを赤に変更を試みる（失敗）
        let success2 = this.board.setTileColor(6, 6, 'red');
        console.log(`青→赤の変更: ${success2 ? '成功' : '失敗（バリアで保護）'}`);

        // 赤プレイヤーのバリアを解除
        console.log('\n赤プレイヤーのバリアを解除...');
        redPlayer.barrierActive = false;
        redPlayer.barrierTimeRemaining = 0;

        // 赤のタイルを青に変更を試みる（成功）
        success1 = this.board.setTileColor(5, 5, 'blue');
        console.log(`赤→青の変更: ${success1 ? '成功' : '失敗'}`);

        // 青のタイルを赤に変更を試みる（まだ失敗）
        success2 = this.board.setTileColor(6, 6, 'red');
        console.log(`青→赤の変更: ${success2 ? '成功' : '失敗（バリアで保護）'}`);
    }

    /**
     * シナリオ5: ゲームループでのバリア時間更新
     */
    runScenario5() {
        console.log('\n=== シナリオ5: ゲームループでのバリア時間更新 ===');

        const redPlayer = this.players[0];

        // バリアを発動
        applyRouletteEffect('barrier', redPlayer);
        console.log(`初期バリア時間: ${redPlayer.barrierTimeRemaining}秒`);

        // ゲームループをシミュレート（1秒ごとに更新）
        console.log('\nゲームループ開始（1秒ごとに更新）:');
        for (let i = 0; i < 5; i++) {
            updateBarrierTime(redPlayer, 1);
            console.log(`  ${i + 1}秒後: バリア残り時間 = ${redPlayer.barrierTimeRemaining.toFixed(1)}秒`);
        }

        // 大きな時間経過をシミュレート
        console.log('\n25秒経過...');
        updateBarrierTime(redPlayer, 25);
        console.log(`バリア残り時間: ${redPlayer.barrierTimeRemaining}秒`);
        console.log(`バリア状態: ${redPlayer.barrierActive ? '有効' : '無効'}`);
    }

    /**
     * すべてのシナリオを実行
     */
    runAllScenarios() {
        console.log('='.repeat(60));
        console.log('バリア効果の統合例');
        console.log('='.repeat(60));

        this.runScenario1();
        this.runScenario2();
        this.runScenario3();
        this.runScenario4();
        this.runScenario5();

        console.log('\n' + '='.repeat(60));
        console.log('すべてのシナリオが完了しました');
        console.log('='.repeat(60));
    }
}

// 実行例
if (require.main === module) {
    const example = new BarrierIntegrationExample();
    example.runAllScenarios();
}

export { BarrierIntegrationExample };
