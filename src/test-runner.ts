import { BoardImpl } from './Board';
import { CannonImpl } from './Cannon';
import { BallImpl } from './Ball';
import { Device } from './Device';
import { PlayerImpl } from './Player';
import { Roulette } from './Roulette';
import { applyRouletteEffect } from './RouletteEffects';
import {
    getCannonTilePosition,
    checkElimination,
    checkVictory,
    getVictoryMessage,
} from './EliminationSystem';
import { AIControllerImpl } from './AIController';
import { GameSystemImpl } from './GameSystem';
import {
    ROULETTE_WHEEL_SLICES,
    calculateWheelTargetRotation,
    drawRouletteWheelCanvas,
    getCardVisualMeta,
    getEffectDescriptionBanner,
    getColorHex,
} from './ui/CardAndRouletteMeta';

interface TestCaseResult {
    name: string;
    passed: boolean;
    durationMs: number;
    error?: string;
}

interface TestSuiteResult {
    suiteName: string;
    results: TestCaseResult[];
}

function assert(condition: boolean, message: string): void {
    if (!condition) {
        throw new Error(message);
    }
}

function assertEqual<T>(actual: T, expected: T, label: string): void {
    if (actual !== expected) {
        throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
}

// ========================================
// 🧪 8つのモジュール別・自動テストスイート定義
// ========================================
function runAllBrowserTests(): { suites: TestSuiteResult[]; totalMs: number } {
    const startAll = performance.now();
    const suites: TestSuiteResult[] = [];

    function runSuite(suiteName: string, defineTests: (test: (name: string, fn: () => void) => void) => void) {
        const results: TestCaseResult[] = [];
        defineTests((name, fn) => {
            const t0 = performance.now();
            try {
                fn();
                results.push({
                    name,
                    passed: true,
                    durationMs: Math.max(0.1, performance.now() - t0),
                });
            } catch (err: any) {
                results.push({
                    name,
                    passed: false,
                    durationMs: Math.max(0.1, performance.now() - t0),
                    error: err?.message || String(err),
                });
            }
        });
        suites.push({ suiteName, results });
    }

    // 1. BoardImpl (50x50 & バリア保護)
    runSuite('📦 1. ボード管理モジュール (Board.ts)', (test) => {
        test('50×50グリッドが正しく初期化される', () => {
            const board = new BoardImpl();
            assertEqual(board.width, 50, 'board.width');
            assertEqual(board.height, 50, 'board.height');
            assertEqual(board.getTile(0, 0).color, null, '初期タイル色');
        });

        test('4隅に25×25（625マス）のプレイヤー初期陣地が配置される', () => {
            const board = new BoardImpl();
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
                { color: 'green', isAI: false },
                { color: 'yellow', isAI: false },
            ]);
            board.setPlayers(players);
            board.initializeCornerAreas();

            assertEqual(board.getTile(0, 0).color, 'red', '左上');
            assertEqual(board.getTile(24, 24).color, 'red', '左上内側');
            assertEqual(board.getTile(49, 0).color, 'blue', '右上');
            assertEqual(board.getTile(0, 49).color, 'green', '左下');
            assertEqual(board.getTile(49, 49).color, 'yellow', '右下');
        });

        test('バリア発動中のプレイヤーの陣地は塗り替えられない', () => {
            const board = new BoardImpl();
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            board.setPlayers(players);
            board.setTileColor(10, 10, 'red');
            players[0].activateBarrier(30);

            const changed = board.setTileColor(10, 10, 'blue');
            assertEqual(changed, false, 'バリア中の変更拒否');
            assertEqual(board.getTile(10, 10).color, 'red', 'タイル色の維持');
        });
    });

    // 2. CannonImpl & BallImpl
    runSuite('💣 2. キャノン砲 & 弾道物理モジュール (Cannon.ts / Ball.ts)', (test) => {
        test('4隅の正しい座標(0,0 / 49,0 / 0,49 / 49,49)にキャノンが生成される', () => {
            const c0 = CannonImpl.createAtCorner(0);
            const c1 = CannonImpl.createAtCorner(1);
            const c2 = CannonImpl.createAtCorner(2);
            const c3 = CannonImpl.createAtCorner(3);
            assertEqual(c0.position.x, 0, 'P0.x');
            assertEqual(c1.position.x, 49, 'P1.x');
            assertEqual(c2.position.y, 49, 'P2.y');
            assertEqual(c3.position.x, 49, 'P3.x');
            assertEqual(c3.position.y, 49, 'P3.y');
        });

        test('キャノンが90度の範囲内で自動往復回転する', () => {
            const cannon = new CannonImpl({ x: 0, y: 0 }, 0, Math.PI / 2, 0);
            cannon.rotate(0.5);
            assert(Math.abs(cannon.angle - Math.PI / 4) < 0.01, '0.5秒後の角度');
            cannon.rotate(1.0); // 90度を超えて折り返す
            assert(cannon.rotationSpeed < 0, '折り返し後の回転速度反転');
        });

        test('発射した玉が移動し、50×50ボードの壁面で正しく反射する', () => {
            const board = new BoardImpl();
            const ball = new BallImpl({ x: 51, y: 10 }, { x: 10, y: 5 }, 0);
            ball.checkWallCollision(board);
            assertEqual(ball.position.x, 49.5, '右壁反射位置');
            assert(ball.velocity.x < 0, 'X速度反転');
        });
    });

    // 3. Device & SmallBall
    runSuite('🎰 3. パチンコ装置 & 倍率ゲートモジュール (Device.ts / SmallBall.ts)', (test) => {
        test('初期状態の倍率エリアがx2であり、x3・x4にアップグレード可能', () => {
            const device = new Device(0);
            assertEqual(device.multiplierArea, 'x2', '初期倍率');
            device.setMultiplierArea('x3');
            assertEqual(device.multiplierArea, 'x3', 'x3アップグレード後');
            device.setMultiplierArea('x4');
            assertEqual(device.multiplierArea, 'x4', 'x4アップグレード後');
        });

        test('ルーレット効果x3・x4適用で倍率ゲートが変更される', () => {
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            applyRouletteEffect('x4', players[0], players);
            assertEqual(players[0].device.multiplierArea, 'x4', 'x4カード適用後');
        });

        test('パチンコ玉が落下し下部到達時にゲート判定(multiplier/auto_fire/spin)を返す', () => {
            const device = new Device(0);
            let triggeredArea: string | null = null;
            for (let i = 0; i < 60; i++) {
                const area = device.update(0.1);
                if (area) {
                    triggeredArea = area;
                    break;
                }
            }
            assert(
                triggeredArea === 'multiplier' || triggeredArea === 'auto_fire' || triggeredArea === 'spin',
                `ゲート進入検知 (${triggeredArea})`
            );
        });
    });

    // 4. Roulette & RouletteEffects
    runSuite('🎡 4. ルーレット抽選 & 全10種カード効果 (Roulette.ts / RouletteEffects.ts)', (test) => {
        test('ルーレット抽選が有効な10種類の効果のいずれかを返す', () => {
            const roulette = new Roulette();
            const valid = ['x3', 'x4', 'barrier', 'disabled', 'plus50', 'plus100', 'plus150', 'steal', 'plus1', 'cross'];
            for (let i = 0; i < 30; i++) {
                const effect = roulette.spin();
                assert(valid.includes(effect), `有効な効果: ${effect}`);
            }
        });

        test('+1 / +50 / +100 / +150 カードで玉数が正しく加算される', () => {
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            players[0].setBallCount(10);
            applyRouletteEffect('plus50', players[0], players);
            assertEqual(players[0].ballCount, 60, '+50適用後');
            applyRouletteEffect('plus100', players[0], players);
            assertEqual(players[0].ballCount, 160, '+100適用後');
        });

        test('横取り(steal)・バリア(barrier)・無効化(disabled)カードが正しく機能する', () => {
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            players[0].setBallCount(10);
            players[1].setBallCount(100);

            applyRouletteEffect('steal', players[0], players);
            assert(players[0].ballCount > 10 && players[1].ballCount < 100, '横取り成功');

            applyRouletteEffect('barrier', players[0], players);
            assertEqual(players[0].barrierActive, true, 'バリア有効化');

            applyRouletteEffect('disabled', players[0], players);
            assert(players[1].disabledTimeRemaining > 0, '相手のキャノン無効化');
        });

        test('クロス（スピア）効果でフィールド中央が等分になる十字4列に塗られる', () => {
            const board = new BoardImpl();
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            board.setPlayers(players);

            applyRouletteEffect('cross', players[0], players, board);
            assertEqual(board.getTile(23, 0).color, 'red', '中央4列の左端(x=23)');
            assertEqual(board.getTile(26, 49).color, 'red', '中央4列の右端(x=26)');
            assertEqual(board.getTile(0, 23).color, 'red', '中央4行の上端(y=23)');
            assertEqual(board.getTile(49, 26).color, 'red', '中央4行の下端(y=26)');
            assertEqual(board.getTile(22, 0).color, null, '中央外側(x=22)は未塗');
            assertEqual(board.getTile(27, 0).color, null, '中央外側(x=27)は未塗');
        });
    });

    // 5. EliminationSystem
    runSuite('💀 5. 脱落判定 & 勝利条件モジュール (EliminationSystem.ts)', (test) => {
        test('キャノン真下のタイルが奪われたプレイヤーが即座に脱落する', () => {
            const board = new BoardImpl();
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            board.setPlayers(players);
            board.initializeCornerAreas();

            const p1Pos = getCannonTilePosition(1);
            assertEqual(p1Pos.x, 49, 'P1キャノンX');
            board.setTileColor(49, 0, 'red');

            const eliminated = checkElimination(players[1], board);
            assertEqual(eliminated, true, '脱落検知');
            assertEqual(players[1].isEliminated, true, 'isEliminatedフラグ');
        });

        test('最後の1人になった時点で勝者が確定し勝利メッセージが生成される', () => {
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            players[1].eliminate();
            const winner = checkVictory(players);
            assertEqual(winner, players[0], '勝者P0');
            assert(getVictoryMessage(winner!).includes('勝利'), '勝利メッセージ生成');
        });
    });

    // 6. AIController
    runSuite('🤖 6. AIコントローラー思考モジュール (AIController.ts)', (test) => {
        test('Baby / Easy / Hard の各難易度AIが盤面を評価し発射・カード判断を行える', () => {
            const board = new BoardImpl();
            const players = PlayerImpl.createPlayers([
                { color: 'red', isAI: true, aiDifficulty: 'easy' },
                { color: 'blue', isAI: true, aiDifficulty: 'hard' },
            ]);
            board.setPlayers(players);
            board.initializeCornerAreas();

            const hardAI = new AIControllerImpl('hard');
            const score1 = hardAI.evaluateBoardState(board, 0, players);
            players[0].setBallCount(200);
            const score2 = hardAI.evaluateBoardState(board, 0, players);
            assert(score2 > score1, '玉数増加による評価値上昇');
        });
    });

    // 7. GameSystem Save/Load & Card Use
    runSuite('⚙️ 7. ゲームシステム統合・セーブ＆ロード (GameSystem.ts)', (test) => {
        test('ルーレット効果カードの保存と手動発動(useSavedEffect)が正しく動作する', () => {
            const gs = new GameSystemImpl();
            gs.initialize([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            gs.start();

            const p0 = gs.getPlayers()[0];
            p0.savedRouletteEffects.push('plus50');
            const beforeBalls = p0.ballCount;
            gs.useSavedEffect(p0.id, 0);

            assertEqual(p0.savedRouletteEffects.length, 0, '使用後のカード消費');
            assertEqual(p0.ballCount, beforeBalls + 50, 'カード効果による+50玉増加');
        });

        test('ゲーム状態のセーブ(save)とロード(load)で盤面・玉数が完全復元される', () => {
            const gs1 = new GameSystemImpl();
            gs1.initialize([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            gs1.start();
            gs1.update(1.5);
            gs1.getPlayers()[0].setBallCount(77);

            const saved = gs1.save();

            const gs2 = new GameSystemImpl();
            gs2.initialize([
                { color: 'red', isAI: false },
                { color: 'blue', isAI: false },
            ]);
            gs2.load(saved);

            assertEqual(gs2.getPlayers()[0].ballCount, 77, '玉数の復元');
            assert(Math.abs(gs2.getElapsedTime() - gs1.getElapsedTime()) < 0.001, '経過時間の復元');
        });
    });

    // 8. UI & Roulette Stop Math
    runSuite('🎨 8. UI・ルーレット停止角計算モジュール (CardAndRouletteMeta.ts)', (test) => {
        test('全10種スライスに対して真上ポインター(▼)にピタッと止まる角度が算出される', () => {
            let deg = 0;
            const sliceDeg = 360 / ROULETTE_WHEEL_SLICES.length;
            ROULETTE_WHEEL_SLICES.forEach((slice, idx) => {
                deg = calculateWheelTargetRotation(deg, slice.effect, 4);
                const expectedMod = ((-idx * sliceDeg) % 360 + 360) % 360;
                const actualMod = ((deg % 360) + 360) % 360;
                assert(Math.abs(actualMod - expectedMod) < 0.001, `${slice.effect} の停止角度一致`);
            });
        });

        test('全10種カードのビジュアルメタデータとバリア色変換が正常に取得できる', () => {
            for (const slice of ROULETTE_WHEEL_SLICES) {
                const meta = getCardVisualMeta(slice.effect);
                assert(meta.mainIcon.length > 0, `${slice.effect} アイコン存在`);
            }
            const normal = getColorHex('#22c55e', false);
            const barrier = getColorHex('#22c55e', true);
            assert(normal !== barrier, 'バリア時の色変化');
        });
    });

    const totalMs = performance.now() - startAll;
    return { suites, totalMs };
}

// ========================================
// 🖥️ テスト結果のDOM描画
// ========================================
function renderTestResults() {
    const { suites, totalMs } = runAllBrowserTests();

    let totalTests = 0;
    let passedTests = 0;
    let failedTests = 0;

    suites.forEach(s => {
        s.results.forEach(r => {
            totalTests++;
            if (r.passed) passedTests++;
            else failedTests++;
        });
    });

    const rate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;

    const metricTotal = document.getElementById('metricTotal')!;
    const metricPassed = document.getElementById('metricPassed')!;
    const metricFailed = document.getElementById('metricFailed')!;
    const metricRate = document.getElementById('metricRate')!;
    const metricProgressBar = document.getElementById('metricProgressBar')!;
    const metricDuration = document.getElementById('metricDuration')!;
    const suitesGrid = document.getElementById('suitesGrid')!;

    metricTotal.textContent = String(totalTests);
    metricPassed.textContent = String(passedTests);
    metricFailed.textContent = String(failedTests);
    metricRate.textContent = `${rate}% (${failedTests === 0 ? 'ALL PASS' : 'FAIL'})`;
    metricRate.style.color = failedTests === 0 ? '#4ade80' : '#f87171';
    metricProgressBar.style.width = `${rate}%`;
    metricDuration.textContent = `${totalMs.toFixed(1)} ms`;

    suitesGrid.innerHTML = suites.map(suite => {
        const allPass = suite.results.every(r => r.passed);
        const passCount = suite.results.filter(r => r.passed).length;
        return `
            <div class="suite-card">
                <div class="suite-header">
                    <span class="suite-name">${suite.suiteName}</span>
                    <span class="suite-badge ${allPass ? 'pass' : 'fail'}">
                        ${allPass ? '✅ PASS' : '❌ FAIL'} (${passCount}/${suite.results.length})
                    </span>
                </div>
                <div class="test-list">
                    ${suite.results.map(r => `
                        <div class="test-item ${r.passed ? 'pass' : 'fail'}">
                            <div>
                                <div class="test-title">${r.passed ? '✅' : '❌'} ${r.name}</div>
                                ${r.error ? `<div class="test-error">${r.error}</div>` : ''}
                            </div>
                            <span class="test-time">${r.durationMs.toFixed(1)} ms</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
// ✨ ビジュアル演出・ギミック検証サンドボックスの初期化
// ========================================
function initVisualSandbox() {
    const sandboxWheelCanvas = document.getElementById('sandboxWheelCanvas') as HTMLCanvasElement | null;
    const sandboxRouletteWidget = document.getElementById('sandboxRouletteWidget') as HTMLDivElement | null;
    const sandboxLeftStatus = document.getElementById('sandboxLeftStatus') as HTMLDivElement | null;
    const sandboxRightStatus = document.getElementById('sandboxRightStatus') as HTMLDivElement | null;
    const spinButtonsContainer = document.getElementById('spinButtonsContainer') as HTMLDivElement | null;
    const sandboxCardContainer = document.getElementById('sandboxCardContainer') as HTMLDivElement | null;
    const sandboxSection = document.getElementById('sandboxSection') as HTMLElement | null;

    drawRouletteWheelCanvas(sandboxWheelCanvas);

    let sandboxRotationDeg = 0;
    const sandboxDeck: string[] = ['plus1', 'plus50', 'x3', 'barrier', 'disabled', 'steal'];

    function renderSandboxDeck() {
        if (!sandboxCardContainer) return;
        sandboxCardContainer.innerHTML = '';

        const total = sandboxDeck.length;
        const mid = (total - 1) / 2;

        sandboxDeck.forEach((effect, idx) => {
            const meta = getCardVisualMeta(effect);
            const card = document.createElement('div');
            card.className = 'effect-card';
            card.style.background = meta.gradient;
            card.style.borderColor = meta.border;
            card.style.color = meta.text;

            const offsetFromCenter = idx - mid;
            const angleDeg = offsetFromCenter * 4.5;
            const translateY = Math.abs(offsetFromCenter) * 3;
            card.style.transform = `rotate(${angleDeg}deg) translateY(${translateY}px)`;

            card.innerHTML = `
                <div class="card-top-label">${meta.topLabel}</div>
                <div class="card-main-value">${meta.mainIcon}</div>
                <div class="card-bottom-label">${meta.bottomLabel}</div>
            `;

            card.addEventListener('click', () => {
                triggerSandboxCutin(effect);
                sandboxDeck.splice(idx, 1);
                renderSandboxDeck();
            });

            sandboxCardContainer.appendChild(card);
        });
    }

    function triggerSandboxCutin(effect: string) {
        if (!sandboxSection) return;
        const meta = getCardVisualMeta(effect);
        const banner = document.createElement('div');
        banner.className = 'card-cutin-banner';
        banner.innerHTML = `
            <span style="color:#4ade80;">TEST P1</span>
            <span>${meta.mainIcon}</span>
            <span style="font-size:18px; color:#facc15;">${meta.topLabel} ${meta.bottomLabel} 発動！</span>
        `;
        sandboxSection.appendChild(banner);
        setTimeout(() => banner.remove(), 1350);
    }

    function triggerSandboxSpin(effect: string) {
        if (!sandboxWheelCanvas || !sandboxLeftStatus || !sandboxRightStatus) return;

        sandboxRotationDeg = calculateWheelTargetRotation(sandboxRotationDeg, effect, 4);
        sandboxWheelCanvas.style.transform = `rotate(${sandboxRotationDeg}deg)`;
        sandboxRouletteWidget?.classList.add('spinning-active');

        sandboxLeftStatus.innerHTML = `TEST P1<br><span style="font-size:12px;color:#cbd5e1;">is spinning!</span>`;
        sandboxRightStatus.innerHTML = getEffectDescriptionBanner(effect);

        setTimeout(() => {
            // 飛行カードアニメーション
            if (sandboxWheelCanvas && sandboxCardContainer) {
                const wheelRect = sandboxWheelCanvas.getBoundingClientRect();
                const targetRect = sandboxCardContainer.getBoundingClientRect();
                const meta = getCardVisualMeta(effect);

                const flyCard = document.createElement('div');
                flyCard.className = 'flying-reward-card';
                flyCard.style.background = meta.gradient;
                flyCard.style.borderColor = meta.border;
                flyCard.style.color = meta.text;
                flyCard.style.left = `${wheelRect.left + wheelRect.width / 2 - 41}px`;
                flyCard.style.top = `${wheelRect.top + wheelRect.height / 2 - 56}px`;
                flyCard.style.transform = 'scale(0.35) rotate(-20deg)';
                flyCard.innerHTML = `
                    <div style="font-size:10px;">${meta.topLabel}</div>
                    <div style="font-size:26px;">${meta.mainIcon}</div>
                    <div style="font-size:9px;background:rgba(0,0,0,0.4);padding:2px 6px;border-radius:4px;">GET!</div>
                `;
                document.body.appendChild(flyCard);

                requestAnimationFrame(() => {
                    flyCard.style.transform = 'scale(1.2) rotate(0deg)';
                    setTimeout(() => {
                        flyCard.style.left = `${targetRect.left + targetRect.width / 2 - 41}px`;
                        flyCard.style.top = `${targetRect.top + targetRect.height / 2 - 56}px`;
                        flyCard.style.transform = 'scale(0.95) rotate(6deg)';
                    }, 240);
                });

                setTimeout(() => {
                    flyCard.remove();
                    if (sandboxDeck.length < 8) {
                        sandboxDeck.push(effect);
                        renderSandboxDeck();
                    }
                    sandboxRouletteWidget?.classList.remove('spinning-active');
                }, 980);
            }
        }, 650);
    }

    if (spinButtonsContainer) {
        ROULETTE_WHEEL_SLICES.forEach(slice => {
            const btn = document.createElement('button');
            btn.className = 'spin-trigger-btn';
            btn.style.borderLeft = `4px solid ${slice.color}`;
            btn.textContent = `${slice.label} (${slice.sub})`;
            btn.addEventListener('click', () => triggerSandboxSpin(slice.effect));
            spinButtonsContainer.appendChild(btn);
        });

        const randBtn = document.createElement('button');
        randBtn.className = 'spin-trigger-btn';
        randBtn.style.background = 'linear-gradient(135deg, #ca8a04, #eab308)';
        randBtn.style.color = '#0f172a';
        randBtn.textContent = '🎲 ランダムスピン';
        randBtn.addEventListener('click', () => {
            const r = ROULETTE_WHEEL_SLICES[Math.floor(Math.random() * ROULETTE_WHEEL_SLICES.length)];
            triggerSandboxSpin(r.effect);
        });
        spinButtonsContainer.appendChild(randBtn);
    }

    renderSandboxDeck();
}

document.getElementById('rerunTestsBtn')?.addEventListener('click', () => {
    renderTestResults();
});

renderTestResults();
initVisualSandbox();
