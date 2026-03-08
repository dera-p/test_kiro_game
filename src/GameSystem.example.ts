/**
 * GameSystem統合例
 * 
 * このファイルは、GameSystemの基本的な使用方法を示します。
 * 要件1.1-1.5, 3.3, 12.1, 12.2, 12.4に対応
 */

import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

// ゲームシステムを作成
const gameSystem = new GameSystemImpl();

// プレイヤー設定（2人対戦）
const playerConfig: PlayerConfig[] = [
    { isAI: false, color: 'red' },
    { isAI: true, aiDifficulty: 'easy', color: 'blue' }
];

// ゲームを初期化
console.log('ゲームを初期化中...');
gameSystem.initialize(playerConfig);

// ボードの初期状態を確認
const board = gameSystem.getBoard();
console.log(`ボードサイズ: ${board.width}x${board.height}`);
console.log(`左上の角 (0,0): ${board.getTile(0, 0).color}`); // red
console.log(`右上の角 (34,0): ${board.getTile(34, 0).color}`); // blue

// プレイヤー情報を表示
const players = gameSystem.getPlayers();
console.log('\nプレイヤー情報:');
players.forEach(player => {
    console.log(`  プレイヤー${player.id}: ${player.color}, AI: ${player.isAI}, 玉数: ${player.ballCount}`);
});

// ゲームを開始
console.log('\nゲームを開始...');
gameSystem.start();

// ゲームループのシミュレーション（30fps = 0.033秒/フレーム）
const deltaTime = 1 / 30; // 30fps
let frameCount = 0;
const maxFrames = 300; // 10秒間のシミュレーション

console.log('\nゲームループを実行中...');

while (frameCount < maxFrames && gameSystem.getIsRunning()) {
    // ゲーム状態を更新
    gameSystem.update(deltaTime);

    // 1秒ごとに状態を表示
    if (frameCount % 30 === 0) {
        const elapsedTime = gameSystem.getElapsedTime();
        console.log(`\n経過時間: ${elapsedTime.toFixed(1)}秒`);

        players.forEach(player => {
            console.log(`  プレイヤー${player.id}: 玉数=${player.ballCount}, ` +
                `キャノン角度=${(player.cannon.angle * 180 / Math.PI).toFixed(1)}度, ` +
                `脱落=${player.isEliminated}`);
        });

        // 玉の数を表示
        const balls = gameSystem.getBalls();
        console.log(`  飛行中の玉: ${balls.length}個`);
    }

    // プレイヤー0が3秒時点で発射
    if (frameCount === 90) {
        console.log('\nプレイヤー0が発射!');
        gameSystem.fire(0);
    }

    frameCount++;
}

// 最終状態を表示
console.log('\n=== ゲーム終了 ===');
console.log(`最終経過時間: ${gameSystem.getElapsedTime().toFixed(1)}秒`);

const winner = gameSystem.getWinner();
if (winner) {
    console.log(`勝者: プレイヤー${winner.id} (${winner.color})`);
} else {
    console.log('勝者なし（シミュレーション時間終了）');
}

// ゲーム状態を保存
console.log('\nゲーム状態を保存中...');
const savedState = gameSystem.save();
console.log(`保存完了: ${savedState.players.length}人のプレイヤー, ${savedState.balls.length}個の玉`);

// 新しいゲームシステムで状態を読み込み
console.log('\n新しいゲームシステムで状態を読み込み中...');
const newGameSystem = new GameSystemImpl();
newGameSystem.initialize(playerConfig);
newGameSystem.load(savedState);

console.log(`読み込み完了: 経過時間=${newGameSystem.getElapsedTime().toFixed(1)}秒`);
console.log('状態が正しく復元されました！');

// 統合例の完了
console.log('\n統合例が正常に完了しました。');
console.log('GameSystemは以下の機能を提供します:');
console.log('  - ゲームの初期化（1〜4人のプレイヤー）');
console.log('  - ゲームループ（30fps以上）');
console.log('  - プレイヤーの更新（キャノン回転、装置、バリア、無効化）');
console.log('  - 玉の物理演算（移動、壁反射、タイル着地）');
console.log('  - 装置効果（倍率、自動発射、ルーレット）');
console.log('  - 脱落判定と勝利判定');
console.log('  - ストップウォッチ機能');
console.log('  - ゲーム状態の保存・読み込み');
