import { GameSystemImpl } from './GameSystem';
import type { PlayerConfig, PlayerColor } from './types/core';

// ゲームシステムのインスタンス
let gameSystem: GameSystemImpl | null = null;
let animationFrameId: number | null = null;
let lastTime = 0;

// Canvas要素とコンテキスト
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// カード表示エリア
const cardContainer = document.getElementById('cardContainer') as HTMLDivElement;

// 前回のカード状態を保存
let lastCardState: string = '';

// UI要素
const backgroundThemeSelect = document.getElementById('backgroundTheme') as HTMLSelectElement;
const backgroundPatternSelect = document.getElementById('backgroundPattern') as HTMLSelectElement;
const textColorSelect = document.getElementById('textColor') as HTMLSelectElement;
const playerCountSelect = document.getElementById('playerCount') as HTMLSelectElement;
const player1TypeSelect = document.getElementById('player1Type') as HTMLSelectElement;
const player2TypeSelect = document.getElementById('player2Type') as HTMLSelectElement;
const player3TypeSelect = document.getElementById('player3Type') as HTMLSelectElement;
const player4TypeSelect = document.getElementById('player4Type') as HTMLSelectElement;
const player1ColorInput = document.getElementById('player1Color') as HTMLInputElement;
const player2ColorInput = document.getElementById('player2Color') as HTMLInputElement;
const player3ColorInput = document.getElementById('player3Color') as HTMLInputElement;
const player4ColorInput = document.getElementById('player4Color') as HTMLInputElement;
const player1PositionSelect = document.getElementById('player1Position') as HTMLSelectElement;
const player2PositionSelect = document.getElementById('player2Position') as HTMLSelectElement;
const player3PositionSelect = document.getElementById('player3Position') as HTMLSelectElement;
const player4PositionSelect = document.getElementById('player4Position') as HTMLSelectElement;
const player3Group = document.getElementById('player3Group') as HTMLDivElement;
const player4Group = document.getElementById('player4Group') as HTMLDivElement;
const startBtn = document.getElementById('startBtn') as HTMLButtonElement;
const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;
const loadBtn = document.getElementById('loadBtn') as HTMLButtonElement;
const timerDiv = document.getElementById('timer') as HTMLDivElement;
const gameInfoDiv = document.getElementById('gameInfo') as HTMLDivElement;

// 背景を更新する関数
function updateBackground() {
    const theme = backgroundThemeSelect.value;
    const pattern = backgroundPatternSelect.value;
    const textColor = textColorSelect.value;
    document.body.className = `theme-${theme} pattern-${pattern} text-${textColor}`;
}

// 背景テーマの変更
backgroundThemeSelect.addEventListener('change', updateBackground);

// 背景模様の変更
backgroundPatternSelect.addEventListener('change', updateBackground);

// 文字色の変更
textColorSelect.addEventListener('change', updateBackground);

// プレイヤー数の変更に応じてUIを更新
playerCountSelect.addEventListener('change', () => {
    const count = parseInt(playerCountSelect.value);
    player3Group.style.display = count >= 3 ? 'block' : 'none';
    player4Group.style.display = count >= 4 ? 'block' : 'none';
});

// ゲーム開始ボタン
startBtn.addEventListener('click', () => {
    startGame();
});

// 保存ボタン
saveBtn.addEventListener('click', () => {
    if (gameSystem) {
        const state = gameSystem.save();
        localStorage.setItem('cannonBallGameSave', JSON.stringify(state));
        alert('ゲームを保存しました！');
    }
});

// 読み込みボタン
loadBtn.addEventListener('click', () => {
    const savedData = localStorage.getItem('cannonBallGameSave');
    if (savedData) {
        try {
            const state = JSON.parse(savedData);

            // 既存のゲームを停止
            if (gameSystem) {
                stopGame();
            }

            // 新しいゲームシステムを作成し、保存されたプレイヤー設定で初期化
            gameSystem = new GameSystemImpl();

            // 保存データからプレイヤー設定を復元
            const playerConfigs: PlayerConfig[] = state.players.map((p: any) => ({
                color: p.color,
                isAI: false, // 読み込み時は一旦人間として設定（実際のAI状態は後で復元される）
                aiDifficulty: p.aiDifficulty
            }));

            gameSystem.initialize(playerConfigs);
            gameSystem.load(state);
            gameSystem.start();
            startGameLoop();
            updateUIState(true);
            alert('ゲームを読み込みました！');
        } catch (e) {
            alert('保存データの読み込みに失敗しました');
        }
    } else {
        alert('保存データがありません');
    }
});

// キーボード入力（スペースキーで発射）
document.addEventListener('keydown', (e) => {
    if (!gameSystem || !gameSystem.getIsRunning()) return;

    if (e.code === 'Space') {
        e.preventDefault();
        // プレイヤー1が人間の場合のみ発射
        const players = gameSystem.getPlayers();
        if (players.length > 0 && !players[0].isAI && !players[0].isEliminated && players[0].disabledTimeRemaining <= 0) {
            console.log(`Firing! Player 1 ball count: ${players[0].ballCount}`);
            const ball = gameSystem.fire(players[0].id);
            if (ball) {
                console.log(`Ball created at (${ball.position.x}, ${ball.position.y})`);
            } else {
                console.log('Fire failed - no ball created');
            }
        } else {
            console.log('Cannot fire - player is AI, eliminated, or disabled');
        }
    }
});

// ゲーム開始
function startGame() {
    const playerCount = parseInt(playerCountSelect.value);
    const playerConfigs: PlayerConfig[] = [];

    const playerTypeSelects = [player1TypeSelect, player2TypeSelect, player3TypeSelect, player4TypeSelect];
    const playerColorInputs = [player1ColorInput, player2ColorInput, player3ColorInput, player4ColorInput];
    const playerPositionSelects = [player1PositionSelect, player2PositionSelect, player3PositionSelect, player4PositionSelect];

    // 位置の重複チェック
    const usedPositions = new Set<number>();

    for (let i = 0; i < playerCount; i++) {
        const typeValue = playerTypeSelects[i].value;
        const colorValue = playerColorInputs[i].value; // #rrggbb形式
        const positionValue = parseInt(playerPositionSelects[i].value); // 0-3

        // 位置が重複している場合はエラー
        if (usedPositions.has(positionValue)) {
            alert(`⚠️ プレイヤー${i + 1}のたいほうが、ほかのプレイヤーとおなじばしょにあります！\n\nちがうばしょをえらんでください。\n（ひだりうえ、みぎうえ、ひだりした、みぎした）`);
            return;
        }
        usedPositions.add(positionValue);

        const config: PlayerConfig = {
            color: colorValue,
            isAI: typeValue !== 'human',
            aiDifficulty: typeValue === 'ai-easy' ? 'easy' : typeValue === 'ai-hard' ? 'hard' : undefined,
            position: positionValue
        };
        playerConfigs.push(config);
    }

    // 既存のゲームを停止
    if (gameSystem) {
        stopGame();
    }

    // 新しいゲームを初期化
    gameSystem = new GameSystemImpl();
    gameSystem.initialize(playerConfigs);

    // デバッグ: 初期化後のプレイヤー状態を確認
    const players = gameSystem.getPlayers();
    console.log('=== Game Started ===');
    players.forEach((player, index) => {
        console.log(`Player ${index + 1} (${player.color}): ballCount = ${player.ballCount}, isAI = ${player.isAI}, position = (${player.cannon.position.x}, ${player.cannon.position.y})`);
    });

    gameSystem.start();

    // ゲームループを開始
    startGameLoop();

    // UIを更新
    updateUIState(true);
}

// ゲームループ開始
function startGameLoop() {
    lastTime = performance.now();
    gameLoop(lastTime);
}

// ゲームループ
function gameLoop(currentTime: number) {
    if (!gameSystem || !gameSystem.getIsRunning()) {
        return;
    }

    const deltaTime = (currentTime - lastTime) / 1000; // ミリ秒を秒に変換
    lastTime = currentTime;

    // ゲーム状態を更新
    gameSystem.update(deltaTime);

    // 描画
    render();

    // 次のフレーム
    animationFrameId = requestAnimationFrame(gameLoop);
}

// ゲーム停止
function stopGame() {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}

// 描画
function render() {
    if (!gameSystem) return;

    // 画面をクリア（白背景）
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ボードを描画
    renderBoard();

    // 装置を描画
    renderDevices();

    // キャノンを描画
    renderCannons();

    // 玉を描画
    renderBalls();

    // 効果カードを更新
    renderEffectCards();

    // UIを更新
    updateGameInfo();
}

// ボード描画
function renderBoard() {
    if (!gameSystem) return;

    const board = gameSystem.getBoard();
    const players = gameSystem.getPlayers();
    const boardSize = 800; // ボードのサイズ
    const tileSize = boardSize / 50; // 50×50に変更
    const offsetX = (canvas.width - boardSize) / 2; // 中央に配置
    const offsetY = 60; // 上部にマージン

    for (let y = 0; y < 50; y++) {
        for (let x = 0; x < 50; x++) {
            const tile = board.getTile(x, y);
            if (tile.color) {
                // バリアがあるプレイヤーのマスは色を濃くする
                const player = players.find(p => p.color === tile.color);
                const hasBarrier = player && player.barrierTimeRemaining > 0;

                ctx.fillStyle = getColorHex(tile.color, hasBarrier);
                ctx.fillRect(offsetX + x * tileSize, offsetY + y * tileSize, tileSize, tileSize);
            }
        }
    }

    // グリッド線（黒）
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 50; i++) {
        ctx.beginPath();
        ctx.moveTo(offsetX + i * tileSize, offsetY);
        ctx.lineTo(offsetX + i * tileSize, offsetY + boardSize);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(offsetX, offsetY + i * tileSize);
        ctx.lineTo(offsetX + boardSize, offsetY + i * tileSize);
        ctx.stroke();
    }

    // 初期陣地の囲い（25×25）を描画
    const areaSize = 25;
    ctx.lineWidth = 4;

    players.forEach((player) => {
        const position = player.cannon.position;
        ctx.strokeStyle = getColorHex(player.color);

        // 左上 (0, 0)
        if (position.x === 0 && position.y === 0) {
            ctx.strokeRect(offsetX, offsetY, areaSize * tileSize, areaSize * tileSize);
        }
        // 右上 (49, 0)
        else if (position.x === 49 && position.y === 0) {
            ctx.strokeRect(offsetX + (50 - areaSize) * tileSize, offsetY, areaSize * tileSize, areaSize * tileSize);
        }
        // 左下 (0, 49)
        else if (position.x === 0 && position.y === 49) {
            ctx.strokeRect(offsetX, offsetY + (50 - areaSize) * tileSize, areaSize * tileSize, areaSize * tileSize);
        }
        // 右下 (49, 49)
        else if (position.x === 49 && position.y === 49) {
            ctx.strokeRect(offsetX + (50 - areaSize) * tileSize, offsetY + (50 - areaSize) * tileSize, areaSize * tileSize, areaSize * tileSize);
        }
    });
}

// 装置描画
function renderDevices() {
    if (!gameSystem) return;

    const players = gameSystem.getPlayers();
    const boardSize = 800;
    const offsetX = (canvas.width - boardSize) / 2;
    const offsetY = 60;

    players.forEach((player) => {
        const device = player.device;

        // 装置の位置（ボードの外側、上下に配置）
        let deviceX = 0;
        let deviceY = 0;

        // プレイヤーの位置に応じて装置の配置を調整（縦向き、左右に配置）
        if (player.id === 0) { // 左上 - 左側に配置
            deviceX = offsetX - 120;
            deviceY = offsetY + 200; // 上に移動
        } else if (player.id === 1) { // 右上 - 右側に配置
            deviceX = offsetX + boardSize + 120;
            deviceY = offsetY + 200; // 上に移動
        } else if (player.id === 2) { // 左下 - 左側に配置
            deviceX = offsetX - 120;
            deviceY = offsetY + boardSize - 200; // 下に移動
        } else if (player.id === 3) { // 右下 - 右側に配置
            deviceX = offsetX + boardSize + 120;
            deviceY = offsetY + boardSize - 200; // 下に移動
        }

        const deviceWidth = 110; // さらに拡大
        const deviceHeight = 330; // さらに拡大

        // 装置の枠
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(deviceX - deviceWidth / 2, deviceY - deviceHeight / 2, deviceWidth, deviceHeight);
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 2;
        ctx.strokeRect(deviceX - deviceWidth / 2, deviceY - deviceHeight / 2, deviceWidth, deviceHeight);

        // 3つのエリアを描画（縦向き、下部に配置）
        // ✖️2と打つを大きく、スピンは小さく
        const areaHeight = deviceHeight * 0.2; // 下部20%をエリアに
        const spinWidth = deviceWidth * 0.2; // スピンは20%
        const otherWidth = (deviceWidth - spinWidth) / 2; // ✖️2と打つで残りを分ける
        const areaStartY = deviceY + deviceHeight / 2 - areaHeight;

        // ✖️2エリア（左、大きく）
        ctx.fillStyle = '#ffcccc';
        ctx.fillRect(deviceX - deviceWidth / 2, areaStartY, otherWidth, areaHeight);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`✖️${device.multiplierArea.substring(1)}`, deviceX - deviceWidth / 2 + otherWidth / 2, areaStartY + areaHeight / 2);

        // 打つエリア（中、大きく）
        ctx.fillStyle = '#ccffcc';
        ctx.fillRect(deviceX - deviceWidth / 2 + otherWidth, areaStartY, otherWidth, areaHeight);
        ctx.fillStyle = '#000000';
        ctx.fillText('打つ', deviceX - deviceWidth / 2 + otherWidth * 1.5, areaStartY + areaHeight / 2);

        // スピンエリア（右、小さく）
        ctx.fillStyle = '#ccccff';
        ctx.fillRect(deviceX - deviceWidth / 2 + otherWidth * 2, areaStartY, spinWidth, areaHeight);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 14px Arial'; // スピンは少し小さく
        ctx.fillText('スピン', deviceX - deviceWidth / 2 + otherWidth * 2 + spinWidth / 2, areaStartY + areaHeight / 2);

        // エリアの境界線（縦線）
        ctx.strokeStyle = '#999999';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(deviceX - deviceWidth / 2 + otherWidth, areaStartY);
        ctx.lineTo(deviceX - deviceWidth / 2 + otherWidth, deviceY + deviceHeight / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(deviceX - deviceWidth / 2 + otherWidth * 2, areaStartY);
        ctx.lineTo(deviceX - deviceWidth / 2 + otherWidth * 2, deviceY + deviceHeight / 2);
        ctx.stroke();

        // 障害物（ピン）を描画 - パチンコ風
        ctx.fillStyle = '#666666';
        const pinRadius = 4; // さらに拡大
        const pins = [
            { row: 0.15, positions: [0.2, 0.4, 0.6, 0.8] },
            { row: 0.30, positions: [0.3, 0.5, 0.7] },
            { row: 0.45, positions: [0.2, 0.4, 0.6, 0.8] },
            { row: 0.60, positions: [0.3, 0.5, 0.7] }
        ];

        for (const pinRow of pins) {
            const y = deviceY - deviceHeight / 2 + deviceHeight * pinRow.row;
            for (const xPos of pinRow.positions) {
                const x = deviceX - deviceWidth / 2 + deviceWidth * xPos;
                ctx.beginPath();
                ctx.arc(x, y, pinRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // SmallBallを描画（上から下に落ちる、横位置も反映）
        const smallBall = device.smallBall;
        const ballX = deviceX - deviceWidth / 2 + deviceWidth * (smallBall as any).horizontalPosition;
        const ballY = deviceY - deviceHeight / 2 + deviceHeight * smallBall.position;

        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(ballX, ballY, 10, 0, Math.PI * 2); // さらに拡大
        ctx.fill();

        // SmallBallの縁取り
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

// キャノン描画
function renderCannons() {
    if (!gameSystem) return;

    const players = gameSystem.getPlayers();
    const boardSize = 800;
    const tileSize = boardSize / 50; // 50×50に変更
    const offsetX = (canvas.width - boardSize) / 2;
    const offsetY = 60;

    players.forEach((player) => {
        const cannon = player.cannon;
        const x = offsetX + cannon.position.x * tileSize;
        const y = offsetY + cannon.position.y * tileSize;

        // キャノンの円
        ctx.fillStyle = getColorHex(player.color);
        ctx.beginPath();
        ctx.arc(x, y, tileSize * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // キャノンの砲身
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        const barrelLength = tileSize * 2;
        ctx.lineTo(
            x + Math.cos(cannon.angle) * barrelLength,
            y + Math.sin(cannon.angle) * barrelLength
        );
        ctx.stroke();

        // 脱落マーク
        if (player.isEliminated) {
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('X', x, y);
        }

        // 自分のキャノンにマークをつける（Player 1 = プレイヤー0）
        if (player.id === 0 && !player.isAI) {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeText('★', x, y - tileSize * 2.5);
            ctx.fillText('★', x, y - tileSize * 2.5);
        }

        // 玉数を表示（キャノンの横）
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 背景（白い四角）
        const ballCountText = player.ballCount.toLocaleString();
        const textWidth = ctx.measureText(ballCountText).width;
        const padding = 6;
        const bgX = x + tileSize * 3;
        const bgY = y - 10;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(bgX - textWidth / 2 - padding, bgY - 10, textWidth + padding * 2, 20);

        // 枠線
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 2;
        ctx.strokeRect(bgX - textWidth / 2 - padding, bgY - 10, textWidth + padding * 2, 20);

        // 玉数のテキスト
        ctx.fillStyle = '#333333';
        ctx.fillText(ballCountText, bgX, bgY);
    });
}

// 効果カードを描画（専用エリアに表示）
function renderEffectCards() {
    if (!gameSystem) return;

    const players = gameSystem.getPlayers();

    // プレイヤー1（人間プレイヤー）のカードのみを表示
    const player = players.find(p => p.id === 0 && !p.isAI);

    // カードの状態をチェック（変更があった場合のみ更新）
    const currentCardState = player ? JSON.stringify(player.savedRouletteEffects) : '';
    if (currentCardState === lastCardState) {
        return; // 変更がなければ何もしない
    }
    lastCardState = currentCardState;

    if (!player || player.savedRouletteEffects.length === 0) {
        // カードがない場合は空メッセージを表示
        cardContainer.innerHTML = '<div class="empty-message">スピンエリアに入ると、カードがもらえます</div>';
        return;
    }

    // カードを表示
    cardContainer.innerHTML = '';
    player.savedRouletteEffects.forEach((effect, index) => {
        const card = document.createElement('div');
        card.className = 'effect-card';
        card.textContent = getEffectName(effect);

        // 効果ごとに色を設定
        const cardColor = getCardColor(effect);
        card.style.backgroundColor = cardColor.bg;
        card.style.borderColor = cardColor.border;
        card.style.color = cardColor.text;

        // data属性にインデックスを保存
        card.setAttribute('data-effect-index', index.toString());
        card.setAttribute('data-effect', effect);

        // クリックイベント
        card.addEventListener('click', function () {
            const effectIndex = parseInt(this.getAttribute('data-effect-index') || '0');
            const effectName = this.getAttribute('data-effect') || '';
            console.log(`Clicked card: index=${effectIndex}, effect=${effectName}`);

            if (gameSystem && gameSystem.getIsRunning()) {
                console.log(`Calling useSavedEffect(${player.id}, ${effectIndex})`);
                gameSystem.useSavedEffect(player.id, effectIndex);
            } else {
                console.log('Game is not running');
            }
        });

        cardContainer.appendChild(card);
    });
}

// 効果名を日本語に変換
function getEffectName(effect: string): string {
    switch (effect) {
        case 'x3': return '✖️3';
        case 'x4': return '✖️4';
        case 'barrier': return 'バリア';
        case 'disabled': return '無効化';
        case 'plus50': return '+50';
        case 'plus100': return '+100';
        case 'plus150': return '+150';
        case 'steal': return '奪う';
        case 'plus1': return '+1';
        default: return effect;
    }
}

// カードの色を取得
function getCardColor(effect: string): { bg: string; border: string; text: string } {
    switch (effect) {
        case 'x3':
        case 'x4':
            return { bg: '#fff3cd', border: '#ffc107', text: '#856404' }; // 黄色系（倍率）
        case 'barrier':
            return { bg: '#d1ecf1', border: '#17a2b8', text: '#0c5460' }; // 青系（防御）
        case 'disabled':
            return { bg: '#f8d7da', border: '#dc3545', text: '#721c24' }; // 赤系（攻撃）
        case 'plus1':
            return { bg: '#d4edda', border: '#28a745', text: '#155724' }; // 緑系（+1）
        case 'plus50':
        case 'plus100':
        case 'plus150':
            return { bg: '#e7f3ff', border: '#4a90e2', text: '#004085' }; // 青系（玉追加）
        case 'steal':
            return { bg: '#e2d9f3', border: '#6f42c1', text: '#3d1a6b' }; // 紫系（奪う）
        default:
            return { bg: '#ffffff', border: '#4a90e2', text: '#333333' }; // デフォルト
    }
}

// 玉描画
function renderBalls() {
    if (!gameSystem) return;

    const balls = gameSystem.getBalls();
    const players = gameSystem.getPlayers();
    const boardSize = 800;
    const tileSize = boardSize / 50; // 50×50に変更
    const offsetX = (canvas.width - boardSize) / 2;
    const offsetY = 60;

    balls.forEach((ball) => {
        const player = players.find(p => p.id === ball.playerId);
        if (player) {
            const screenX = offsetX + ball.position.x * tileSize;
            const screenY = offsetY + ball.position.y * tileSize;
            const radius = tileSize * 0.35; // マス目より小さく

            // 玉を描画
            ctx.fillStyle = getColorHex(player.color);
            ctx.beginPath();
            ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
            ctx.fill();

            // 黒い縁取りを追加
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    });
}

// ゲーム情報UI更新
function updateGameInfo() {
    if (!gameSystem) return;

    const players = gameSystem.getPlayers();
    const elapsedTime = gameSystem.getElapsedTime();
    const winner = gameSystem.getWinner();

    // タイマー更新
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = Math.floor(elapsedTime % 60);
    timerDiv.textContent = `経過時間: ${minutes}:${seconds.toString().padStart(2, '0')}`;

    // プレイヤー情報更新
    gameInfoDiv.innerHTML = '';
    players.forEach((player, index) => {
        const div = document.createElement('div');
        div.className = `player-info${player.isEliminated ? ' eliminated' : ''}`;
        div.style.borderLeftColor = player.color; // 動的に色を設定

        let status = '';
        if (player.isEliminated) {
            status = '脱落';
        } else if (player.disabledTimeRemaining > 0) {
            status = `無効化 (${Math.ceil(player.disabledTimeRemaining)}秒)`;
        } else if (player.barrierTimeRemaining > 0) {
            status = `バリア (${Math.ceil(player.barrierTimeRemaining)}秒)`;
        } else if (player.autoFireActive) {
            status = '自動発射中';
        }

        div.innerHTML = `
            <strong>Player ${index + 1} (${player.color})</strong><br>
            玉数: ${player.ballCount.toLocaleString()}<br>
            ${status ? `状態: ${status}<br>` : ''}
            ${player.isAI ? `AI (${player.aiDifficulty})` : '人間'}
        `;
        gameInfoDiv.appendChild(div);
    });

    // 勝者表示
    if (winner) {
        const winnerDiv = document.createElement('div');
        winnerDiv.style.cssText = 'width: 100%; text-align: center; font-size: 24px; font-weight: bold; padding: 20px; background-color: #fff3cd; border-radius: 8px; margin-top: 10px;';
        const playerIndex = players.findIndex(p => p.id === winner.id);
        winnerDiv.innerHTML = `
            🎉 Player ${playerIndex + 1} (${winner.color}) の勝利！ 🎉<br>
            <div style="font-size: 20px; margin-top: 10px; color: #333; font-weight: bold;">
                ${players.map((p, i) => `Player ${i + 1}: ${p.firedBallCount.toLocaleString()}発`).join(' | ')}
            </div>
        `;
        gameInfoDiv.appendChild(winnerDiv);
    }
}

// UI状態更新
function updateUIState(gameRunning: boolean) {
    startBtn.disabled = gameRunning;
    saveBtn.disabled = !gameRunning;
    loadBtn.disabled = gameRunning;
    playerCountSelect.disabled = gameRunning;
    player1TypeSelect.disabled = gameRunning;
    player2TypeSelect.disabled = gameRunning;
    player3TypeSelect.disabled = gameRunning;
    player4TypeSelect.disabled = gameRunning;
    player1ColorInput.disabled = gameRunning;
    player2ColorInput.disabled = gameRunning;
    player3ColorInput.disabled = gameRunning;
    player4ColorInput.disabled = gameRunning;
    player1PositionSelect.disabled = gameRunning;
    player2PositionSelect.disabled = gameRunning;
    player3PositionSelect.disabled = gameRunning;
    player4PositionSelect.disabled = gameRunning;
}

// 色を16進数に変換（バリアがある場合は濃くする）
function getColorHex(color: PlayerColor, hasBarrier: boolean = false): string {
    // colorは既に#rrggbb形式なので、そのまま使う
    if (hasBarrier) {
        // バリアがあるときは色を濃くする（各成分を0.8倍）
        const r = parseInt(color.substring(1, 3), 16);
        const g = parseInt(color.substring(3, 5), 16);
        const b = parseInt(color.substring(5, 7), 16);

        const darkerR = Math.floor(r * 0.8);
        const darkerG = Math.floor(g * 0.8);
        const darkerB = Math.floor(b * 0.8);

        return `#${darkerR.toString(16).padStart(2, '0')}${darkerG.toString(16).padStart(2, '0')}${darkerB.toString(16).padStart(2, '0')}`;
    }

    return color;
}

// 初期状態で読み込みボタンを有効化（保存データがある場合）
if (localStorage.getItem('cannonBallGameSave')) {
    loadBtn.disabled = false;
}

// 初期テーマと模様と文字色を設定
document.body.className = 'theme-purple pattern-none text-white';
