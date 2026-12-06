import type { GameSystemImpl } from '../GameSystem';
import type { Renderer3D } from '../Renderer3D';
import {
    calculateWheelTargetRotation,
    drawRouletteWheelCanvas,
    getCardVisualMeta,
    getEffectDescriptionBanner,
} from './CardAndRouletteMeta';

/**
 * CANNON ROYALE スタイルのワイドHUD（4隅スコア、上部スリムルーレット、左右パチンコ台横カードスロット、
 * 最大3枚所持・FULL警告・カットイン演出）を一括管理するコントローラー
 */
export class HudController {
    private arenaStage: HTMLDivElement | null;
    private cardContainer: HTMLDivElement | null;
    private cardContainerGamepad: HTMLDivElement | null;
    private cardAreaGamepad: HTMLDivElement | null;
    private timerDiv: HTMLDivElement | null;
    private miniRankingList: HTMLDivElement | null;
    private p1FullBadge: HTMLElement | null;
    private p2FullBadge: HTMLElement | null;
    private rouletteHeaderWidget: HTMLDivElement | null;
    private rouletteLeftStatus: HTMLDivElement | null;
    private rouletteRightStatus: HTMLDivElement | null;
    private rouletteWheelCanvas: HTMLCanvasElement | null;

    private wheelRotationDeg = 0;
    private lastDisplayedSpinTag = '';
    private lastCardState = '';
    private lastCardStateGamepad = '';
    private prevPlayerBallCounts: Record<number, number> = {};
    private prevPlayerCardsMap: Record<number, string[]> = {};
    private hasShownWinnerBanner: boolean = false;

    private keyboardPlayerId = -1;
    private gamepadPlayerId = -1;

    constructor() {
        this.arenaStage = document.getElementById('arenaStage') as HTMLDivElement | null;
        this.cardContainer = document.getElementById('cardContainer') as HTMLDivElement | null;
        this.cardContainerGamepad = document.getElementById('cardContainerGamepad') as HTMLDivElement | null;
        this.cardAreaGamepad = document.getElementById('cardAreaGamepad') as HTMLDivElement | null;
        this.timerDiv = document.getElementById('timer') as HTMLDivElement | null;
        this.miniRankingList = document.getElementById('miniRankingList') as HTMLDivElement | null;
        this.p1FullBadge = document.getElementById('p1FullBadge');
        this.p2FullBadge = document.getElementById('p2FullBadge');
        this.rouletteHeaderWidget = document.getElementById('rouletteHeaderWidget') as HTMLDivElement | null;
        this.rouletteLeftStatus = document.getElementById('rouletteLeftStatus') as HTMLDivElement | null;
        this.rouletteRightStatus = document.getElementById('rouletteRightStatus') as HTMLDivElement | null;
        this.rouletteWheelCanvas = document.getElementById('rouletteWheelCanvas') as HTMLCanvasElement | null;

        drawRouletteWheelCanvas(this.rouletteWheelCanvas);
    }

    /**
     * 人間プレイヤー（キーボード・ゲームパッド）のIDを設定し、手札エリアの表示を切り替える
     */
    setHumanPlayerIds(keyboardId: number, gamepadId: number): void {
        this.keyboardPlayerId = keyboardId;
        this.gamepadPlayerId = gamepadId;
        this.lastCardState = '';
        this.lastCardStateGamepad = '';
        this.prevPlayerBallCounts = {};
        this.prevPlayerCardsMap = {};

        if (this.cardAreaGamepad) {
            this.cardAreaGamepad.style.display = gamepadId !== -1 ? 'flex' : 'none';
        }
    }

    getKeyboardPlayerId(): number {
        return this.keyboardPlayerId;
    }

    getGamepadPlayerId(): number {
        return this.gamepadPlayerId;
    }

    /**
     * カード状態をリセットして次フレームで強制再描画させる
     */
    invalidateCardDeck(): void {
        this.lastCardState = '';
        this.lastCardStateGamepad = '';
    }

    /**
     * 毎フレームのHUD全体更新
     */
    updateAll(gameSystem: GameSystemImpl, renderer3D: Renderer3D | null): void {
        this.updateCornerScoreBadges(gameSystem, renderer3D);
        this.updateRouletteHeaderUI(gameSystem, renderer3D);
        this.renderEffectCards(gameSystem, renderer3D);
        this.updateMiniRanking(gameSystem);
    }

    /**
     * カードを使用したときにカットインバナーと3D衝撃波を発動し、効果を適用する
     */
    triggerUseCardWithAnimation(
        gameSystem: GameSystemImpl,
        renderer3D: Renderer3D | null,
        player: any,
        cardIndex: number
    ): void {
        const effect = player.savedRouletteEffects[cardIndex];
        if (!effect) return;

        this.showCardCutinBanner(gameSystem, player, effect);
        renderer3D?.triggerPlayerShockwave(player.id, player.color);
        if (effect === 'cross') {
            renderer3D?.triggerCrossSpearEffect(player.color);
        }
        gameSystem.useSavedEffect(player.id, cardIndex);
        this.invalidateCardDeck();
    }

    /**
     * 画面中央上部に迫力のあるカード発動カットインバナーを表示する
     */
    showCardCutinBanner(gameSystem: GameSystemImpl, player: any, effect: string): void {
        if (!this.arenaStage) return;
        const players = gameSystem.getPlayers();
        const pIndex = players.findIndex(p => p.id === player.id) + 1;
        const meta = getCardVisualMeta(effect);

        const banner = document.createElement('div');
        banner.className = 'card-cutin-banner';
        banner.style.borderColor = player.color;
        banner.innerHTML = `
            <span style="color:${player.color};">P${pIndex}</span>
            <span>${meta.mainIcon}</span>
            <span style="font-size:16px; color:#facc15;">${meta.topLabel} ${meta.bottomLabel}!</span>
        `;
        this.arenaStage.appendChild(banner);
        setTimeout(() => banner.remove(), 1450);
    }

    /**
     * ルーレットホイールから手札デッキ（またはAIのコーナーバッジ）へカードが飛んでいくアニメーション
     */
    spawnFlyingCardEffect(effect: string, player: any): void {
        if (!this.rouletteWheelCanvas) return;
        const wheelRect = this.rouletteWheelCanvas.getBoundingClientRect();
        const startX = wheelRect.left + wheelRect.width / 2 - 42;
        const startY = wheelRect.top + wheelRect.height / 2 - 55;

        let targetEl: HTMLElement | null = null;
        if (!player.isAI) {
            if (player.id === this.gamepadPlayerId && this.cardAreaGamepad && this.cardAreaGamepad.style.display !== 'none') {
                targetEl = this.cardContainerGamepad;
            } else {
                targetEl = this.cardContainer;
            }
        } else {
            const pos = player.cannon.position;
            let cornerIndex = 0;
            if (pos.x === 0 && pos.y === 0) cornerIndex = 0;
            else if (pos.x > 0 && pos.y === 0) cornerIndex = 1;
            else if (pos.x === 0 && pos.y > 0) cornerIndex = 2;
            else cornerIndex = 3;
            targetEl = document.getElementById(`cornerScore${cornerIndex}`);
        }

        if (!targetEl) return;
        const targetRect = targetEl.getBoundingClientRect();
        const endX = targetRect.left + targetRect.width / 2 - 42;
        const endY = targetRect.top + targetRect.height / 2 - 55;

        const meta = getCardVisualMeta(effect);
        const flyCard = document.createElement('div');
        flyCard.className = 'flying-card-clone';
        flyCard.style.width = '84px';
        flyCard.style.height = '110px';
        flyCard.style.borderRadius = '12px';
        flyCard.style.border = `3px solid ${meta.border}`;
        flyCard.style.background = meta.gradient;
        flyCard.style.color = meta.text;
        flyCard.style.padding = '6px';
        flyCard.style.display = 'flex';
        flyCard.style.flexDirection = 'column';
        flyCard.style.alignItems = 'center';
        flyCard.style.justifyContent = 'space-between';
        flyCard.style.left = `${startX}px`;
        flyCard.style.top = `${startY}px`;
        flyCard.style.transform = 'scale(0.35) rotate(-25deg)';
        flyCard.style.opacity = '1';
        flyCard.innerHTML = `
            <div style="font-size:10px;font-weight:900;">${meta.topLabel}</div>
            <div style="font-size:24px;line-height:1.1;">${meta.mainIcon}</div>
            <div style="font-size:9px;background:rgba(0,0,0,0.5);padding:2px 6px;border-radius:4px;font-weight:800;">GET!</div>
        `;
        document.body.appendChild(flyCard);

        requestAnimationFrame(() => {
            flyCard.style.transform = 'scale(1.2) rotate(0deg)';
            setTimeout(() => {
                flyCard.style.left = `${endX}px`;
                flyCard.style.top = `${endY}px`;
                flyCard.style.transform = `scale(${player.isAI ? 0.4 : 0.95}) rotate(4deg)`;
                flyCard.style.opacity = player.isAI ? '0.2' : '0.95';
            }, 250);
        });

        setTimeout(() => {
            flyCard.remove();
        }, 1050);
    }

    private updateCornerScoreBadges(gameSystem: GameSystemImpl, renderer3D: Renderer3D | null): void {
        const players = gameSystem.getPlayers();

        for (let c = 0; c < 4; c++) {
            const badge = document.getElementById(`cornerScore${c}`);
            if (badge) badge.style.display = 'none';
        }

        players.forEach((player, idx) => {
            const pos = player.cannon.position;
            let cornerIndex = 0;
            if (pos.x === 0 && pos.y === 0) cornerIndex = 0;
            else if (pos.x > 0 && pos.y === 0) cornerIndex = 1;
            else if (pos.x === 0 && pos.y > 0) cornerIndex = 2;
            else cornerIndex = 3;

            const badge = document.getElementById(`cornerScore${cornerIndex}`);
            if (!badge) return;

            badge.style.display = 'flex';
            badge.style.color = player.color;
            badge.style.opacity = player.isEliminated ? '0.35' : '1';

            const numEl = badge.querySelector('.score-num') as HTMLElement | null;
            const tagEl = badge.querySelector('.player-tag') as HTMLElement | null;

            if (numEl) {
                numEl.textContent = player.isEliminated ? 'DEAD' : player.ballCount.toLocaleString();
            }

            // 玉数が大きく増加したときにポップアニメーション
            const prevBalls = this.prevPlayerBallCounts[player.id] ?? player.ballCount;
            if (player.ballCount > prevBalls && (player.ballCount - prevBalls >= 2 || player.ballCount >= prevBalls * 2)) {
                badge.classList.remove('score-pop-anim');
                void badge.offsetWidth;
                badge.classList.add('score-pop-anim');
            }
            this.prevPlayerBallCounts[player.id] = player.ballCount;

            // AIプレイヤーがカードを使用したことを検知してカットイン＆3D衝撃波
            const prevCards = this.prevPlayerCardsMap[player.id] || [];
            if (player.isAI && prevCards.length > player.savedRouletteEffects.length) {
                const usedEffect = prevCards[0];
                if (usedEffect) {
                    this.showCardCutinBanner(gameSystem, player, usedEffect);
                    renderer3D?.triggerPlayerShockwave(player.id, player.color);
                    if (usedEffect === 'cross') {
                        renderer3D?.triggerCrossSpearEffect(player.color);
                    }
                }
            }
            this.prevPlayerCardsMap[player.id] = [...player.savedRouletteEffects];

            if (tagEl) {
                let roleText = `P${idx + 1}`;
                if (!player.isAI) roleText += ' ★YOU';
                if (player.autoFireActive) roleText += ' 🔥';
                else if (player.barrierTimeRemaining > 0) roleText += ' 🛡️';
                else if (player.disabledTimeRemaining > 0) roleText += ' ⚡';
                tagEl.textContent = roleText;
            }
        });
    }

    private updateRouletteHeaderUI(gameSystem: GameSystemImpl, renderer3D: Renderer3D | null): void {
        if (!this.rouletteLeftStatus || !this.rouletteRightStatus || !this.rouletteWheelCanvas) return;
        const players = gameSystem.getPlayers();

        const spinningPlayer = players.find(p => p.rouletteEffectDisplayTime > 0 && p.lastRouletteEffect);

        if (spinningPlayer && spinningPlayer.lastRouletteEffect) {
            const pIndex = players.findIndex(p => p.id === spinningPlayer.id) + 1;
            const effect = spinningPlayer.lastRouletteEffect;
            const spinTag = `${spinningPlayer.id}-${effect}-${spinningPlayer.savedRouletteEffects.length}`;

            if (spinTag !== this.lastDisplayedSpinTag && spinningPlayer.rouletteEffectDisplayTime > 2.2) {
                this.lastDisplayedSpinTag = spinTag;

                if (effect !== 'FULL!') {
                    this.wheelRotationDeg = calculateWheelTargetRotation(this.wheelRotationDeg, effect, 4);
                    this.rouletteWheelCanvas.style.transform = `rotate(${this.wheelRotationDeg}deg)`;
                    this.rouletteHeaderWidget?.classList.add('spinning-active');

                    const targetPlayer = spinningPlayer;
                    setTimeout(() => {
                        this.spawnFlyingCardEffect(effect, targetPlayer);
                        if (effect === 'cross') {
                            renderer3D?.triggerCrossSpearEffect(targetPlayer.color);
                        }
                    }, 650);
                }
            }

            this.rouletteLeftStatus.style.color = spinningPlayer.color;
            this.rouletteLeftStatus.innerHTML = `PLAYER ${pIndex}<br><span style="font-size:11px;color:#cbd5e1;">is spinning!</span>`;

            if (effect === 'FULL!') {
                this.rouletteRightStatus.innerHTML = `<span style="color:#ef4444;font-weight:900;">⚠️ 手札が満杯です！</span><br><span style="font-size:11px;">カードを使って枠を空けよう</span>`;
            } else {
                this.rouletteRightStatus.innerHTML = getEffectDescriptionBanner(effect);
            }
        } else {
            this.rouletteHeaderWidget?.classList.remove('spinning-active');
            this.rouletteLeftStatus.style.color = '#4ade80';
            this.rouletteLeftStatus.innerHTML = `CANNON<br>ROYALE`;
            this.rouletteRightStatus.innerHTML = `ゲート <strong>R</strong> で<br>スピン！`;
        }
    }

    /**
     * パチンコ台横のカードスロット（最大3枠）を描画
     */
    private renderEffectCards(gameSystem: GameSystemImpl, renderer3D: Renderer3D | null): void {
        const players = gameSystem.getPlayers();

        // Player 1 (キーボード)
        const kbTargetId = this.keyboardPlayerId !== -1 ? this.keyboardPlayerId : players.find(p => !p.isAI)?.id ?? -1;
        if (kbTargetId !== -1 && this.cardContainer) {
            const player = players.find(p => p.id === kbTargetId && !p.isAI);
            const currentCardState = player ? JSON.stringify(player.savedRouletteEffects) : '';
            if (currentCardState !== this.lastCardState) {
                this.lastCardState = currentCardState;
                this.render3CardSlots(gameSystem, renderer3D, this.cardContainer, this.p1FullBadge, player, ['1', '2', '3']);
            }
        }

        // Player 2 (ゲームパッド)
        if (this.gamepadPlayerId !== -1 && this.cardContainerGamepad) {
            const gpPlayer = players.find(p => p.id === this.gamepadPlayerId && !p.isAI);
            const currentGpCardState = gpPlayer ? JSON.stringify(gpPlayer.savedRouletteEffects) : '';
            if (currentGpCardState !== this.lastCardStateGamepad) {
                this.lastCardStateGamepad = currentGpCardState;
                this.render3CardSlots(gameSystem, renderer3D, this.cardContainerGamepad, this.p2FullBadge, gpPlayer, ['X', 'Y', 'L1']);
            }
        }
    }

    /**
     * 3つの固定スロットを描画（満杯警告・空きスロット対応）
     */
    private render3CardSlots(
        gameSystem: GameSystemImpl,
        renderer3D: Renderer3D | null,
        container: HTMLElement,
        fullBadge: HTMLElement | null,
        player: any,
        keyHints: string[]
    ): void {
        container.innerHTML = '';
        const MAX_SLOTS = 3;
        const effects: string[] = player?.savedRouletteEffects || [];

        // 満杯バッジの更新
        if (fullBadge) {
            if (effects.length >= MAX_SLOTS) {
                fullBadge.classList.add('visible');
            } else {
                fullBadge.classList.remove('visible');
            }
        }

        for (let i = 0; i < MAX_SLOTS; i++) {
            const effect = effects[i];
            const keyLabel = keyHints[i] || `${i + 1}`;

            if (effect) {
                // カードが存在するスロット
                const card = document.createElement('div');
                card.className = 'effect-card';

                const meta = getCardVisualMeta(effect);
                card.style.background = meta.gradient;
                card.style.borderColor = meta.border;
                card.style.color = meta.text;

                card.innerHTML = `
                    <div class="card-key-hint">${keyLabel}</div>
                    <div class="card-top-label">${meta.topLabel}</div>
                    <div class="card-main-value">${meta.mainIcon}</div>
                    <div class="card-bottom-label">${meta.bottomLabel}</div>
                `;

                card.addEventListener('click', () => {
                    if (gameSystem.getIsRunning()) {
                        this.triggerUseCardWithAnimation(gameSystem, renderer3D, player, i);
                    }
                });

                container.appendChild(card);
            } else {
                // 空の枠
                const emptySlot = document.createElement('div');
                emptySlot.className = 'empty-slot';
                emptySlot.innerHTML = `<span class="slot-key">[${keyLabel}]</span>空き`;
                container.appendChild(emptySlot);
            }
        }
    }

    /**
     * 右サイドバーのミニランキング・バトルステータスを更新
     */
    private updateMiniRanking(gameSystem: GameSystemImpl): void {
        if (!this.timerDiv || !this.miniRankingList) return;

        const players = gameSystem.getPlayers();
        const elapsedTime = gameSystem.getElapsedTime();
        const board = gameSystem.getBoard();

        // タイマー更新（制限時間カウントダウン対応）
        const timeLimit = gameSystem.getTimeLimit();
        if (timeLimit > 0) {
            const remaining = gameSystem.getTimeRemaining();
            const min = Math.floor(remaining / 60);
            const sec = Math.floor(remaining % 60);

            if (gameSystem.isTimeUp()) {
                this.timerDiv.textContent = '⏱️ タイムアップ！';
                this.timerDiv.style.color = '#ef4444';
                this.timerDiv.style.borderColor = '#ef4444';
            } else {
                this.timerDiv.textContent = `⏱️ 残り: ${min}:${sec.toString().padStart(2, '0')}`;
                this.timerDiv.style.color = remaining <= 10 ? '#ef4444' : remaining <= 30 ? '#facc15' : '#f8fafc';
                this.timerDiv.style.borderColor = remaining <= 10 ? '#ef4444' : remaining <= 30 ? '#facc15' : 'rgba(148,163,184,0.3)';
            }
        } else {
            const minutes = Math.floor(elapsedTime / 60);
            const seconds = Math.floor(elapsedTime % 60);
            this.timerDiv.textContent = `経過時間: ${minutes}:${seconds.toString().padStart(2, '0')}`;
            this.timerDiv.style.color = '#f8fafc';
            this.timerDiv.style.borderColor = 'rgba(148,163,184,0.3)';
        }

        const totalTiles = board.width * board.height;
        const colorCounts: Record<string, number> = {};
        for (let y = 0; y < board.height; y++) {
            for (let x = 0; x < board.width; x++) {
                const color = board.getTile(x, y).color;
                if (color) {
                    colorCounts[color] = (colorCounts[color] || 0) + 1;
                }
            }
        }

        this.miniRankingList.innerHTML = '';
        players.forEach((player, index) => {
            const item = document.createElement('div');
            item.className = `mini-player-item${player.isEliminated ? ' eliminated' : ''}`;
            item.style.borderLeftColor = player.color;

            let status = '';
            if (player.isEliminated) {
                status = '💀 脱落';
            } else if (player.disabledTimeRemaining > 0) {
                status = `⚡ スタン (${Math.ceil(player.disabledTimeRemaining)}s)`;
            } else if (player.barrierTimeRemaining > 0) {
                status = `🛡️ バリア (${Math.ceil(player.barrierTimeRemaining)}s)`;
            } else if (player.autoFireActive) {
                status = '🔥 連射中';
            }

            const tileCount = colorCounts[player.color] || 0;
            const percent = ((tileCount / totalTiles) * 100).toFixed(0);

            const cardCount = player.savedRouletteEffects.length;
            const cardIcons = player.savedRouletteEffects.map((e: string) => {
                const meta = getCardVisualMeta(e);
                return `<span title="${meta.topLabel} ${meta.bottomLabel}" style="font-size:10px; background:rgba(0,0,0,0.4); padding:1px 3px; border-radius:3px;">${meta.mainIcon}</span>`;
            }).join(' ');

            item.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="color:${player.color}; font-weight:900;">P${index + 1}${!player.isAI ? ' (YOU)' : ''}</span>
                    <span style="color:#e2e8f0; font-size:10px;">${percent}%</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; color:#f8fafc; font-size:12px; font-weight:900;">
                    <span>${player.isEliminated ? 'DEAD' : `${player.ballCount.toLocaleString()} 弾`}</span>
                    <span style="font-size:10px; color:${cardCount >= 3 ? '#ef4444' : '#cbd5e1'}; font-weight:800;">
                        🃏 ${cardCount}/3${cardCount >= 3 ? ' FULL' : ''}
                    </span>
                </div>
                ${cardIcons ? `<div style="display:flex; gap:3px; margin-top:2px;">${cardIcons}</div>` : ''}
                ${status ? `<div style="color:#facc15; font-size:10px;">${status}</div>` : ''}
            `;
            this.miniRankingList!.appendChild(item);
        });

        // 勝者が決定したときの勝利バナー
        const winner = gameSystem.getWinner();
        if (winner && !this.hasShownWinnerBanner) {
            this.hasShownWinnerBanner = true;
            this.showWinnerBanner(gameSystem, winner, colorCounts, totalTiles);
        } else if (!winner) {
            this.hasShownWinnerBanner = false;
        }
    }

    /**
     * ゲーム終了（勝利またはタイムアップ）時の豪華な勝利バナー演出
     */
    private showWinnerBanner(
        gameSystem: GameSystemImpl,
        winner: any,
        colorCounts: Record<string, number>,
        totalTiles: number
    ): void {
        if (!this.arenaStage) return;

        const players = gameSystem.getPlayers();
        const pIndex = players.findIndex(p => p.id === winner.id) + 1;
        const tileCount = colorCounts[winner.color] || 0;
        const percent = ((tileCount / totalTiles) * 100).toFixed(0);
        const isTimeUp = gameSystem.isTimeUp();

        const banner = document.createElement('div');
        banner.className = 'card-cutin-banner';
        banner.style.borderColor = '#facc15';
        banner.style.background = 'rgba(15, 23, 42, 0.95)';
        banner.style.padding = '20px 45px';
        banner.style.maxWidth = '520px';
        banner.style.animation = 'cutinPop 3.5s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards';

        banner.innerHTML = `
            <div style="font-size:36px; margin-bottom:4px;">${isTimeUp ? '⏱️ TIME UP!' : '👑 VICTORY!'}</div>
            <div style="font-size:24px; color:${winner.color}; font-weight:900;">
                Player ${pIndex}${!winner.isAI ? ' (YOU)' : ''} の勝利！
            </div>
            <div style="font-size:14px; color:#cbd5e1; margin-top:8px;">
                獲得陣地: <strong style="color:#facc15;">${percent}%</strong> (${tileCount}マス) | 発射: ${winner.firedBallCount.toLocaleString()}発
            </div>
        `;

        this.arenaStage.appendChild(banner);
        setTimeout(() => banner.remove(), 4000);
    }
}
