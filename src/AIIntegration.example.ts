/**
 * AI Integration Example
 * 
 * このファイルは、AIプレイヤーの統合例を示します。
 * 要件13.1-13.5: AI プレイヤーの動作
 */

import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig } from './types/core';

// ゲームシステムを作成
const gameSystem = new GameSystemImpl();

// プレイヤー設定（2人のAIプレイヤーと1人の人間プレイヤー）
const playerConfigs: PlayerConfig[] = [
    { isAI: true, aiDifficulty: 'easy', color: 'red' },   // Easy AI
    { isAI: true, aiDifficulty: 'hard', color: 'blue' },  // Hard AI
    { isAI: false, color: 'green' }                        // Human player
];

// ゲームを初期化
gameSystem.initialize(playerConfigs);

// ゲームを開始
gameSystem.start();

console.log('=== AI Integration Example ===');
console.log('Players:');
gameSystem.getPlayers().forEach(player => {
    console.log(`  Player ${player.id} (${player.color}): ${player.isAI ? `AI (${player.aiDifficulty})` : 'Human'}`);
});

// ゲームループをシミュレート
console.log('\n=== Game Simulation ===');
for (let i = 0; i < 10; i++) {
    // ゲーム状態を更新（0.1秒ごと）
    gameSystem.update(0.1);

    // 各プレイヤーの状態を表示
    if (i % 5 === 0) {
        console.log(`\nFrame ${i}:`);
        gameSystem.getPlayers().forEach(player => {
            console.log(`  Player ${player.id}: ${player.ballCount} balls, angle: ${(player.cannon.angle * 180 / Math.PI).toFixed(1)}°`);
        });
        console.log(`  Balls in flight: ${gameSystem.getBalls().length}`);
    }
}

// 最終状態を表示
console.log('\n=== Final State ===');
gameSystem.getPlayers().forEach(player => {
    console.log(`Player ${player.id} (${player.color}):`);
    console.log(`  Ball count: ${player.ballCount}`);
    console.log(`  Eliminated: ${player.isEliminated}`);
    console.log(`  Cannon angle: ${(player.cannon.angle * 180 / Math.PI).toFixed(1)}°`);
});

console.log(`\nElapsed time: ${gameSystem.getElapsedTime().toFixed(1)}s`);
console.log(`Game running: ${gameSystem.getIsRunning()}`);

// AI の特徴を説明
console.log('\n=== AI Characteristics ===');
console.log('Easy AI:');
console.log('  - Makes random but valid decisions');
console.log('  - 30% chance to consider firing each decision cycle');
console.log('  - 50% chance to actually fire when considering');
console.log('  - Cooldown: 0.3-0.7 seconds between decisions');
console.log('  - 要件13.4: 準最適な判断をする');

console.log('\nHard AI:');
console.log('  - Evaluates board state strategically');
console.log('  - Targets enemy territory and cannons');
console.log('  - Considers tile value and distance to enemy cannons');
console.log('  - Fires when evaluation score > 0.6');
console.log('  - Cooldown: 0.1-0.3 seconds between decisions');
console.log('  - 要件13.5: 最適に近い判断をする');

console.log('\nBoth AI types:');
console.log('  - 要件13.2: Observe cannon rotation and trigger fire commands');
console.log('  - 要件13.3: Utilize device effects strategically');
console.log('  - 要件13.5: Natural timing (not instant reactions)');
console.log('  - Respect game rules (no firing when eliminated/disabled/auto-firing)');

// 使用例
console.log('\n=== Usage Example ===');
console.log(`
// 1. Create game system
const gameSystem = new GameSystemImpl();

// 2. Configure players with AI
const configs: PlayerConfig[] = [
    { isAI: true, aiDifficulty: 'easy', color: 'red' },
    { isAI: true, aiDifficulty: 'hard', color: 'blue' },
    { isAI: false, color: 'green' }
];

// 3. Initialize and start
gameSystem.initialize(configs);
gameSystem.start();

// 4. Update in game loop
function gameLoop() {
    gameSystem.update(deltaTime);
    
    // AI players will automatically make decisions
    // Human players can call gameSystem.fire(playerId)
    
    requestAnimationFrame(gameLoop);
}
`);
