import type { GameSystemImpl } from '../GameSystem';
import type { Renderer3D } from '../Renderer3D';
import type { HudController } from './HudController';

/**
 * キーボード（Digit1〜Digit5）および 8BitDo Zero 2 ゲームパッドの入力制御を管理するコントローラー
 */
export class InputController {
    private prevGamepadButtons: Record<number, boolean> = {};
    private getGameSystem: () => GameSystemImpl | null;
    private getRenderer3D: () => Renderer3D | null;
    private hud: HudController;

    constructor(
        getGameSystem: () => GameSystemImpl | null,
        getRenderer3D: () => Renderer3D | null,
        hud: HudController
    ) {
        this.getGameSystem = getGameSystem;
        this.getRenderer3D = getRenderer3D;
        this.hud = hud;

        this.bindKeyboardEvents();
        this.bindGamepadConnectionEvents();
        this.startScrollLoop();
    }

    private bindKeyboardEvents(): void {
        document.addEventListener('keydown', (e) => {
            const gameSystem = this.getGameSystem();
            if (!gameSystem || !gameSystem.getIsRunning()) return;

            if (e.code === 'Space') {
                e.preventDefault();
            }

            // ⌨️ キーボードプレイヤーがいるとき、1・2・3・4・5キーでカードを使う
            const kbId = this.hud.getKeyboardPlayerId();
            const activeHumanId = kbId !== -1 ? kbId : 0;
            const keyCardMap: Record<string, number> = {
                'Digit1': 0,
                'Digit2': 1,
                'Digit3': 2,
                'Digit4': 3,
                'Digit5': 4,
            };
            const cardIndex = keyCardMap[e.code];
            if (cardIndex !== undefined) {
                e.preventDefault();
                const players = gameSystem.getPlayers();
                const player = players.find(p => p.id === activeHumanId && !p.isAI);
                if (!player || !player.canControl()) return;
                const total = player.savedRouletteEffects.length;
                if (cardIndex >= 0 && cardIndex < total) {
                    this.hud.triggerUseCardWithAnimation(gameSystem, this.getRenderer3D(), player, cardIndex);
                }
            }
        });
    }

    private bindGamepadConnectionEvents(): void {
        window.addEventListener('gamepadconnected', (e: GamepadEvent) => {
            console.log('🎮 ゲームパッドがつながったよ！:', e.gamepad.id);
            this.showGamepadToast('🎮 ゲームパッドがつながったよ！');
        });

        window.addEventListener('gamepaddisconnected', () => {
            console.log('🎮 ゲームパッドが外れたよ！');
            this.showGamepadToast('🎮 ゲームパッドが外れたよ！');
        });
    }

    showGamepadToast(msg: string): void {
        const el = document.createElement('div');
        el.textContent = msg;
        el.style.cssText = [
            'position:fixed', 'bottom:30px', 'left:50%', 'transform:translateX(-50%)',
            'background:rgba(0,0,0,0.85)', 'color:white', 'padding:10px 24px',
            'border-radius:12px', 'font-size:18px', 'z-index:9999', 'pointer-events:none'
        ].join(';');
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    /**
     * ゲームループ内で毎フレーム呼び出すゲームパッド入力処理
     */
    handleGamepad(): void {
        const gamepads = navigator.getGamepads();
        const gp = gamepads[0];
        if (!gp) return;

        const gamepadPlayerId = this.hud.getGamepadPlayerId();
        if (gamepadPlayerId !== -1) {
            const cardButtonMap: Record<number, number> = { 3: 0, 4: 1, 6: 2 };
            for (const [btnIndex, cardIndex] of Object.entries(cardButtonMap)) {
                const btn = gp.buttons[Number(btnIndex)];
                if (btn && btn.pressed && !this.prevGamepadButtons[Number(btnIndex)]) {
                    this.useCardByGamepad(cardIndex);
                }
            }
        }

        gp.buttons.forEach((btn, i) => {
            this.prevGamepadButtons[i] = btn.pressed;
        });
    }

    private useCardByGamepad(cardIndex: number): void {
        const gameSystem = this.getGameSystem();
        if (!gameSystem || !gameSystem.getIsRunning()) return;
        const gamepadPlayerId = this.hud.getGamepadPlayerId();
        if (gamepadPlayerId === -1) return;

        const players = gameSystem.getPlayers();
        const player = players.find(p => p.id === gamepadPlayerId && !p.isAI);
        if (!player || !player.canControl()) return;

        const total = player.savedRouletteEffects.length;
        if (cardIndex >= 0 && cardIndex < total) {
            this.hud.triggerUseCardWithAnimation(gameSystem, this.getRenderer3D(), player, cardIndex);
        }
    }

    /**
     * ゲーム停止中も動作するスクロール専用ループ
     */
    private startScrollLoop(): void {
        const loop = () => {
            const gamepads = navigator.getGamepads();
            const gp = gamepads[0];
            if (gp) {
                const deadzone = 0.15;
                const ly = gp.axes[1] ?? 0;
                if (Math.abs(ly) > deadzone) {
                    window.scrollBy(0, ly * 15);
                }
                if (gp.buttons[12]?.pressed) window.scrollBy(0, -15);
                if (gp.buttons[13]?.pressed) window.scrollBy(0, 15);
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
}
