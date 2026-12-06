import { GameSystemImpl } from './GameSystem';
import { Renderer3D } from './Renderer3D';
import { Renderer2D } from './Renderer2D';
import { HudController } from './ui/HudController';
import { ModalController } from './ui/ModalController';
import { InputController } from './ui/InputController';
import type { PlayerConfig } from './types/core';

// ゲームシステムのインスタンスとループ管理
let gameSystem: GameSystemImpl | null = null;
let animationFrameId: number | null = null;
let lastTime = 0;

// 3D / 2D レンダラーのインスタンスと表示モード
const threeContainer = document.getElementById('threeContainer') as HTMLDivElement;
const arenaStage = document.getElementById('arenaStage') as HTMLDivElement;
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const renderer2D = new Renderer2D(canvas);

let renderer3D: Renderer3D | null = null;
let is3DMode: boolean = true;

try {
    if (threeContainer) {
        renderer3D = new Renderer3D(threeContainer);
    }
} catch (err) {
    console.warn('3Dレンダラーの初期化に失敗したため2Dモードで動作します:', err);
    is3DMode = false;
}

// UI・モーダル・入力の各コントローラーモジュール
const hudController = new HudController();
const modalController = new ModalController(() => gameSystem);
const inputController = new InputController(
    () => gameSystem,
    () => renderer3D,
    hudController
);

// 設定パネル・操作ボタン要素
const backgroundThemeSelect = document.getElementById('backgroundTheme') as HTMLSelectElement;
const backgroundPatternSelect = document.getElementById('backgroundPattern') as HTMLSelectElement;
const textColorSelect = document.getElementById('textColor') as HTMLSelectElement;
const playerCountSelect = document.getElementById('playerCount') as HTMLSelectElement;
const timeLimitSelect = document.getElementById('timeLimitSelect') as HTMLSelectElement;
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
const panelStartBtn = document.getElementById('panelStartBtn') as HTMLButtonElement;
const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;
const loadBtn = document.getElementById('loadBtn') as HTMLButtonElement;
const toggleViewBtn = document.getElementById('toggleViewBtn') as HTMLButtonElement;
const toggleSettingsBtn = document.getElementById('toggleSettingsBtn') as HTMLButtonElement;
const controlsDiv = document.getElementById('controls') as HTMLDivElement;

// 3D / 2D 表示モード切替ボタン
toggleViewBtn?.addEventListener('click', () => {
    is3DMode = !is3DMode;
    if (is3DMode) {
        arenaStage.style.display = 'block';
        canvas.style.display = 'none';
        toggleViewBtn.textContent = '🧊 3D表示中';
        renderer3D?.onResize();
    } else {
        arenaStage.style.display = 'none';
        canvas.style.display = 'block';
        toggleViewBtn.textContent = '🖼️ 2D表示中';
    }
    render();
});

// 設定パネルの開閉トグル
toggleSettingsBtn?.addEventListener('click', () => {
    controlsDiv?.classList.toggle('collapsed');
});

// 背景を更新する関数
function updateBackground(): void {
    const theme = backgroundThemeSelect.value;
    const pattern = backgroundPatternSelect.value;
    const textColor = textColorSelect.value;
    document.body.className = `theme-${theme} pattern-${pattern} text-${textColor}`;
}

backgroundThemeSelect.addEventListener('change', updateBackground);
backgroundPatternSelect.addEventListener('change', updateBackground);
textColorSelect.addEventListener('change', updateBackground);

// プレイヤー数の変更に応じてUIを更新
playerCountSelect.addEventListener('change', () => {
    const count = parseInt(playerCountSelect.value);
    player3Group.style.display = count >= 3 ? 'flex' : 'none';
    player4Group.style.display = count >= 4 ? 'flex' : 'none';
    if (!gameSystem || !gameSystem.getIsRunning()) {
        initPreview();
    }
});

// プレイヤー設定変更時に3Dプレビューをリアルタイム更新
const playerSettingInputs = [
    timeLimitSelect,
    player1TypeSelect, player2TypeSelect, player3TypeSelect, player4TypeSelect,
    player1ColorInput, player2ColorInput, player3ColorInput, player4ColorInput,
    player1PositionSelect, player2PositionSelect, player3PositionSelect, player4PositionSelect
];

playerSettingInputs.forEach(input => {
    input.addEventListener('change', () => {
        if (!gameSystem || !gameSystem.getIsRunning()) {
            initPreview();
        }
    });
});

// ゲーム開始ボタン（上部バー & スタート設定パネル内）
startBtn.addEventListener('click', () => {
    startGame();
});

panelStartBtn?.addEventListener('click', () => {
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
            if (gameSystem) {
                stopGame();
            }

            gameSystem = new GameSystemImpl();
            const playerConfigs: PlayerConfig[] = state.players.map((p: any) => ({
                color: p.color,
                isAI: false,
                aiDifficulty: p.aiDifficulty
            }));

            gameSystem.initialize(playerConfigs);
            gameSystem.load(state);
            renderer3D?.initPlayers(gameSystem.getPlayers());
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

/**
 * 現在のUI設定からプレイヤー設定リストを生成する
 */
function getPlayerConfigs(): PlayerConfig[] | null {
    const playerCount = parseInt(playerCountSelect.value);
    const playerConfigs: PlayerConfig[] = [];

    const playerTypeSelects = [player1TypeSelect, player2TypeSelect, player3TypeSelect, player4TypeSelect];
    const playerColorInputs = [player1ColorInput, player2ColorInput, player3ColorInput, player4ColorInput];
    const playerPositionSelects = [player1PositionSelect, player2PositionSelect, player3PositionSelect, player4PositionSelect];

    const usedPositions = new Set<number>();
    let newKeyboardPlayerId = -1;
    let newGamepadPlayerId = -1;

    for (let i = 0; i < playerCount; i++) {
        const typeValue = playerTypeSelects[i].value;
        const colorValue = playerColorInputs[i].value;
        const positionValue = parseInt(playerPositionSelects[i].value);

        if (usedPositions.has(positionValue)) {
            return null;
        }
        usedPositions.add(positionValue);

        if (typeValue === 'human-keyboard') {
            if (newKeyboardPlayerId !== -1) return null;
            newKeyboardPlayerId = i;
        }
        if (typeValue === 'human-gamepad') {
            if (newGamepadPlayerId !== -1) return null;
            newGamepadPlayerId = i;
        }

        const isHuman = typeValue === 'human-keyboard' || typeValue === 'human-gamepad';
        const config: PlayerConfig = {
            color: colorValue,
            isAI: !isHuman,
            aiDifficulty: typeValue === 'ai-easy' ? 'easy' : typeValue === 'ai-hard' ? 'hard' : typeValue === 'ai-baby' ? 'baby' : undefined,
            position: positionValue,
            inputType: typeValue === 'human-keyboard' ? 'keyboard' : typeValue === 'human-gamepad' ? 'gamepad' : undefined,
        };
        playerConfigs.push(config);
    }

    hudController.setHumanPlayerIds(newKeyboardPlayerId, newGamepadPlayerId);
    return playerConfigs;
}

/**
 * ゲーム開始前の3Dプレビュー初期化（ゲームは動かさず盤面とキャノンのみ描画）
 */
function initPreview(): void {
    if (gameSystem && gameSystem.getIsRunning()) {
        return;
    }

    const playerConfigs = getPlayerConfigs();
    if (!playerConfigs) return;

    if (gameSystem) {
        stopGame();
    }

    gameSystem = new GameSystemImpl();
    gameSystem.initialize(playerConfigs);
    const timeLimitSec = timeLimitSelect ? parseInt(timeLimitSelect.value) : 180;
    gameSystem.setTimeLimit(timeLimitSec);
    renderer3D?.initPlayers(gameSystem.getPlayers());

    // ゲーム開始前なのでタイマーや弾のループは走らせず、一度だけ描画
    render(0);
    updateUIState(false);
}

/**
 * ゲーム開始処理
 */
function startGame(): void {
    const playerCount = parseInt(playerCountSelect.value);
    const playerTypeSelects = [player1TypeSelect, player2TypeSelect, player3TypeSelect, player4TypeSelect];
    const playerPositionSelects = [player1PositionSelect, player2PositionSelect, player3PositionSelect, player4PositionSelect];

    const usedPositions = new Set<number>();
    let kbCount = 0;
    let gpCount = 0;

    for (let i = 0; i < playerCount; i++) {
        const positionValue = parseInt(playerPositionSelects[i].value);
        if (usedPositions.has(positionValue)) {
            alert(`⚠️ プレイヤー${i + 1}のたいほうが、ほかのプレイヤーとおなじばしょにあります！\n\nちがうばしょをえらんでください。\n（ひだりうえ、みぎうえ、ひだりした、みぎした）`);
            return;
        }
        usedPositions.add(positionValue);

        if (playerTypeSelects[i].value === 'human-keyboard') kbCount++;
        if (playerTypeSelects[i].value === 'human-gamepad') gpCount++;
    }

    if (kbCount > 1) {
        alert('⚠️ キーボードプレイヤーは1人だけにしてください！');
        return;
    }
    if (gpCount > 1) {
        alert('⚠️ ゲームパッドプレイヤーは1人だけにしてください！');
        return;
    }

    const playerConfigs = getPlayerConfigs();
    if (!playerConfigs) return;

    // ゲーム開始時は設定パネルを折りたたむ
    controlsDiv?.classList.add('collapsed');

    if (gameSystem) {
        stopGame();
    }

    gameSystem = new GameSystemImpl();
    gameSystem.initialize(playerConfigs);
    const timeLimitSec = timeLimitSelect ? parseInt(timeLimitSelect.value) : 180;
    gameSystem.setTimeLimit(timeLimitSec);
    renderer3D?.initPlayers(gameSystem.getPlayers());
    gameSystem.start();

    modalController.reset();
    startGameLoop();
    updateUIState(true);
}

function startGameLoop(): void {
    lastTime = performance.now();
    gameLoop(lastTime);
}

function gameLoop(currentTime: number): void {
    if (!gameSystem || !gameSystem.getIsRunning()) {
        render(0.016);
        return;
    }

    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1);
    lastTime = currentTime;

    gameSystem.update(deltaTime);
    inputController.handleGamepad();
    modalController.checkEliminatedModal(
        hudController.getKeyboardPlayerId(),
        hudController.getGamepadPlayerId()
    );
    render(deltaTime);

    animationFrameId = requestAnimationFrame(gameLoop);
}

function stopGame(): void {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}

function render(deltaTime: number = 0.016): void {
    if (!gameSystem) return;

    if (is3DMode && renderer3D) {
        renderer3D.render(gameSystem, deltaTime);
    } else {
        renderer2D.render(gameSystem);
    }

    hudController.updateAll(gameSystem, renderer3D);
}

function updateUIState(gameRunning: boolean): void {
    startBtn.disabled = false;
    startBtn.textContent = gameRunning ? '🔄 リスタート' : '▶ ゲーム開始';
    if (panelStartBtn) {
        panelStartBtn.textContent = gameRunning ? '🔄 リスタート' : '🚀 ゲーム開始！';
    }
    saveBtn.disabled = !gameRunning;
    loadBtn.disabled = false;
}

if (localStorage.getItem('cannonBallGameSave')) {
    loadBtn.disabled = false;
}

// 起動時は勝手にゲームを開始せず、設定パネルを開いた状態で3Dプレビューのみ表示
initPreview();
