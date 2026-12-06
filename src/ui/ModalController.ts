import type { GameSystemImpl } from '../GameSystem';

declare global {
    interface Window {
        switchTab: (tab: 'balls' | 'territory') => void;
    }
}

/**
 * 脱落時の案内モーダル・観戦バー・勝利/記録ランキングモーダルを管理するコントローラー
 */
export class ModalController {
    private eliminatedModal: HTMLDivElement | null;
    private recordModal: HTMLDivElement | null;
    private watchGameBtn: HTMLButtonElement | null;
    private viewRecordBtn: HTMLButtonElement | null;
    private closeRecordBtn: HTMLButtonElement | null;
    private recordContent: HTMLDivElement | null;
    private watchingBar: HTMLDivElement | null;
    private closeWatchBtn: HTMLButtonElement | null;

    private eliminatedModalShown = false;
    private currentTab: 'balls' | 'territory' = 'balls';
    private getGameSystem: () => GameSystemImpl | null;

    constructor(getGameSystem: () => GameSystemImpl | null) {
        this.getGameSystem = getGameSystem;
        this.eliminatedModal = document.getElementById('eliminatedModal') as HTMLDivElement | null;
        this.recordModal = document.getElementById('recordModal') as HTMLDivElement | null;
        this.watchGameBtn = document.getElementById('watchGameBtn') as HTMLButtonElement | null;
        this.viewRecordBtn = document.getElementById('viewRecordBtn') as HTMLButtonElement | null;
        this.closeRecordBtn = document.getElementById('closeRecordBtn') as HTMLButtonElement | null;
        this.recordContent = document.getElementById('recordContent') as HTMLDivElement | null;
        this.watchingBar = document.getElementById('watchingBar') as HTMLDivElement | null;
        this.closeWatchBtn = document.getElementById('closeWatchBtn') as HTMLButtonElement | null;

        this.bindEvents();
    }

    reset(): void {
        this.eliminatedModalShown = false;
        if (this.eliminatedModal) this.eliminatedModal.style.display = 'none';
        if (this.recordModal) this.recordModal.style.display = 'none';
        if (this.watchingBar) this.watchingBar.style.display = 'none';
    }

    private bindEvents(): void {
        this.watchGameBtn?.addEventListener('click', () => {
            if (this.eliminatedModal) this.eliminatedModal.style.display = 'none';
            if (this.watchingBar) this.watchingBar.style.display = 'block';
        });

        this.closeWatchBtn?.addEventListener('click', () => {
            window.location.reload();
        });

        this.viewRecordBtn?.addEventListener('click', () => {
            if (this.eliminatedModal) this.eliminatedModal.style.display = 'none';
            this.showRecord(false);
        });

        this.closeRecordBtn?.addEventListener('click', () => {
            if (this.recordModal) this.recordModal.style.display = 'none';
            window.location.reload();
        });

        window.switchTab = (tab: 'balls' | 'territory') => {
            this.currentTab = tab;
            const ballsBtn = document.getElementById('tabBallsBtn') as HTMLButtonElement | null;
            const territoryBtn = document.getElementById('tabTerritoryBtn') as HTMLButtonElement | null;
            if (ballsBtn) {
                ballsBtn.style.background = tab === 'balls'
                    ? 'linear-gradient(135deg,#667eea,#764ba2)' : '#ddd';
                ballsBtn.style.color = tab === 'balls' ? 'white' : '#555';
            }
            if (territoryBtn) {
                territoryBtn.style.background = tab === 'territory'
                    ? 'linear-gradient(135deg,#43e97b,#38f9d7)' : '#ddd';
                territoryBtn.style.color = tab === 'territory' ? 'white' : '#555';
            }
            this.renderRecordContent();
        };
    }

    checkEliminatedModal(keyboardPlayerId: number, gamepadPlayerId: number): void {
        const gameSystem = this.getGameSystem();
        if (!gameSystem || this.eliminatedModalShown) return;
        const players = gameSystem.getPlayers();
        const winner = gameSystem.getWinner();

        const humanIds = [keyboardPlayerId, gamepadPlayerId].filter(id => id !== -1);
        if (winner && humanIds.includes(winner.id)) {
            this.eliminatedModalShown = true;
            this.showRecord(true);
            return;
        }

        if (humanIds.length === 0) return;
        const allHumansEliminated = humanIds.every(id => {
            const p = players.find(pl => pl.id === id);
            return Boolean(p && p.isEliminated);
        });
        if (allHumansEliminated) {
            this.eliminatedModalShown = true;
            if (this.eliminatedModal) this.eliminatedModal.style.display = 'flex';
        }
    }

    showRecord(isWin: boolean = false): void {
        const gameSystem = this.getGameSystem();
        if (!gameSystem) return;
        const titleEl = document.getElementById('recordTitle') as HTMLElement | null;
        if (titleEl) {
            titleEl.textContent = isWin ? '🎉 勝利！記録' : '📊 記録';
        }
        this.currentTab = 'balls';
        window.switchTab('balls');
        if (this.recordModal) this.recordModal.style.display = 'flex';
    }

    private renderRecordContent(): void {
        const gameSystem = this.getGameSystem();
        if (!gameSystem || !this.recordContent) return;
        const players = gameSystem.getPlayers();
        const board = gameSystem.getBoard();
        const totalTiles = board.width * board.height;

        const colorCounts: Record<string, number> = {};
        for (let y = 0; y < board.height; y++) {
            for (let x = 0; x < board.width; x++) {
                const color = board.getTile(x, y).color;
                if (color) colorCounts[color] = (colorCounts[color] || 0) + 1;
            }
        }

        const medals = ['🥇', '🥈', '🥉', '4️⃣'];

        if (this.currentTab === 'balls') {
            const ranked = [...players].sort((a, b) => b.firedBallCount - a.firedBallCount);
            this.recordContent.innerHTML = ranked.map((p, i) => {
                const playerIndex = players.findIndex(pl => pl.id === p.id);
                return `
                    <div style="
                        display:flex; align-items:center; gap:15px;
                        padding:12px 20px; margin-bottom:10px;
                        background:#f5f5f5; border-radius:10px;
                        border-left:5px solid ${p.color};
                    ">
                        <span style="font-size:28px;">${medals[i] || '　'}</span>
                        <div style="text-align:left;">
                            <div style="font-weight:bold; font-size:16px; color:#1e293b;">
                                Player ${playerIndex + 1}
                                ${p.isEliminated ? ' 💀' : ''}
                            </div>
                            <div style="color:#555; font-size:14px;">
                                打った玉: ${p.firedBallCount.toLocaleString()}発
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            const ranked = [...players].sort((a, b) => {
                const aCount = colorCounts[a.color] || 0;
                const bCount = colorCounts[b.color] || 0;
                return bCount - aCount;
            });
            this.recordContent.innerHTML = ranked.map((p, i) => {
                const playerIndex = players.findIndex(pl => pl.id === p.id);
                const tileCount = colorCounts[p.color] || 0;
                const percent = ((tileCount / totalTiles) * 100).toFixed(1);
                return `
                    <div style="
                        display:flex; align-items:center; gap:15px;
                        padding:12px 20px; margin-bottom:10px;
                        background:#f5f5f5; border-radius:10px;
                        border-left:5px solid ${p.color};
                    ">
                        <span style="font-size:28px;">${medals[i] || '　'}</span>
                        <div style="text-align:left;">
                            <div style="font-weight:bold; font-size:16px; color:#1e293b;">
                                Player ${playerIndex + 1}
                                ${p.isEliminated ? ' 💀' : ''}
                            </div>
                            <div style="color:#555; font-size:14px;">
                                陣地: ${percent}% (${tileCount}マス)
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}
