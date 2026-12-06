import { describe, it, expect, beforeEach } from 'vitest';
import { applyRouletteEffect, applyCrossSpearEffect, BARRIER_DURATION, DISABLED_DURATION } from './RouletteEffects';
import { BoardImpl } from './Board';
import type { Player } from './interfaces/Player';
import type { Device } from './interfaces/Device';
import type { Cannon } from './interfaces/Cannon';

// Mock implementations for testing
class MockDevice implements Device {
    playerId: number;
    smallBall: any;
    multiplierArea: "x2" | "x3" | "x4" = "x2";

    constructor(playerId: number) {
        this.playerId = playerId;
    }

    update(_deltaTime: number) {
        return null;
    }

    processAreaEntry(_area: any): void { }

    setMultiplierArea(multiplier: "x2" | "x3" | "x4"): void {
        this.multiplierArea = multiplier;
    }
}

class MockCannon implements Cannon {
    position = { x: 0, y: 0 };
    angle = 0;
    rotationSpeed = 1;
    playerId = 0;

    rotate(_deltaTime: number): void { }
    fire() { return null; }
    canFire() { return true; }
    getBallCount() { return 1; }
    setBallCount(_count: number): void { }
}

describe('RouletteEffects', () => {
    let mockPlayer: Player;

    beforeEach(() => {
        mockPlayer = {
            id: 1,
            color: "red",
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
            cannon: new MockCannon(),
            device: new MockDevice(1),
            update: () => { },
            canControl: () => true,
            eliminate: () => { },
            activateBarrier: () => { },
            disable: () => { },
            multiplyBalls: () => { },
            setBallCount: () => { }
        } as Player;
    });

    describe('applyRouletteEffect', () => {
        it('should apply x3 effect by changing multiplier area to x3', () => {
            // 要件8.3: ✖️3が選ばれたとき、装置の✖️2エリアを✖️3に変更
            expect(mockPlayer.device.multiplierArea).toBe("x2");

            applyRouletteEffect("x3", mockPlayer);

            expect(mockPlayer.device.multiplierArea).toBe("x3");
        });

        it('should apply x4 effect by changing multiplier area to x4', () => {
            // 要件8.4: ✖️4が選ばれたとき、装置の✖️2エリアを✖️4に変更
            expect(mockPlayer.device.multiplierArea).toBe("x2");

            applyRouletteEffect("x4", mockPlayer);

            expect(mockPlayer.device.multiplierArea).toBe("x4");
        });

        it('should apply barrier effect by activating barrier for 30 seconds', () => {
            // 要件8.5: バリアが選ばれたとき、30秒間のバリアを発動
            expect(mockPlayer.barrierActive).toBe(false);
            expect(mockPlayer.barrierTimeRemaining).toBe(0);

            applyRouletteEffect("barrier", mockPlayer);

            expect(mockPlayer.barrierActive).toBe(true);
            expect(mockPlayer.barrierTimeRemaining).toBe(BARRIER_DURATION);
            expect(mockPlayer.barrierTimeRemaining).toBe(30);
        });

        it('should apply disabled effect by disabling opponent for 30 seconds', () => {
            // 要件8.6: 30秒間無効化が選ばれたとき、ランダムな相手を30秒間無効化
            const opponent: Player = {
                id: 2,
                color: "blue",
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
                cannon: new MockCannon(),
                device: new MockDevice(2),
                update: () => { },
                canControl: () => true,
                eliminate: () => { },
                activateBarrier: () => { },
                disable: () => { },
                multiplyBalls: () => { },
                setBallCount: () => { }
            } as Player;

            expect(opponent.disabledTimeRemaining).toBe(0);

            applyRouletteEffect("disabled", mockPlayer, [mockPlayer, opponent]);

            // 相手が無効化される
            expect(opponent.disabledTimeRemaining).toBe(DISABLED_DURATION);
            expect(opponent.disabledTimeRemaining).toBe(30);
            // 自分は無効化されない
            expect(mockPlayer.disabledTimeRemaining).toBe(0);
        });

        it('should not affect other player properties when applying x3', () => {
            const originalBallCount = mockPlayer.ballCount;
            const originalBarrierActive = mockPlayer.barrierActive;
            const originalDisabledTime = mockPlayer.disabledTimeRemaining;

            applyRouletteEffect("x3", mockPlayer);

            expect(mockPlayer.ballCount).toBe(originalBallCount);
            expect(mockPlayer.barrierActive).toBe(originalBarrierActive);
            expect(mockPlayer.disabledTimeRemaining).toBe(originalDisabledTime);
        });

        it('should not affect other player properties when applying barrier', () => {
            const originalBallCount = mockPlayer.ballCount;
            const originalMultiplier = mockPlayer.device.multiplierArea;
            const originalDisabledTime = mockPlayer.disabledTimeRemaining;

            applyRouletteEffect("barrier", mockPlayer);

            expect(mockPlayer.ballCount).toBe(originalBallCount);
            expect(mockPlayer.device.multiplierArea).toBe(originalMultiplier);
            expect(mockPlayer.disabledTimeRemaining).toBe(originalDisabledTime);
        });

        it('should paint center cross lines (4 rows/cols) equally dividing 50x50 board when cross effect is applied', () => {
            const board = new BoardImpl();
            board.setPlayers([mockPlayer]);

            applyRouletteEffect("cross", mockPlayer, [mockPlayer], board);

            // 50x50ボードでは中央4列(x=23,24,25,26)・中央4行(y=23,24,25,26)が塗られ、左右23列・上下23行に完全等分される
            const centerIndices = [23, 24, 25, 26];
            for (let y = 0; y < board.height; y++) {
                for (const x of centerIndices) {
                    expect(board.getTile(x, y).color).toBe("red");
                }
                expect(board.getTile(22, y).color).toBe(centerIndices.includes(y) ? "red" : null);
                expect(board.getTile(27, y).color).toBe(centerIndices.includes(y) ? "red" : null);
            }
            for (let x = 0; x < board.width; x++) {
                for (const y of centerIndices) {
                    expect(board.getTile(x, y).color).toBe("red");
                }
            }
        });

        it('should paint center 4 lines in applyCrossSpearEffect', () => {
            const painted: Array<{ x: number; y: number }> = [];
            const customBoard: any = {
                width: 20,
                height: 20,
                getTile: () => ({ x: 0, y: 0, color: null }),
                setTileColor: (x: number, y: number) => {
                    painted.push({ x, y });
                    return true;
                },
                initializeCornerAreas: () => {}
            };

            applyCrossSpearEffect(customBoard, "blue");

            // 20x20 では中央4列(8,9,10,11)と中央4行(8,9,10,11)が塗られ、各側8列/行に等分される
            const xs = new Set(painted.filter(p => p.y === 0).map(p => p.x));
            const ys = new Set(painted.filter(p => p.x === 0).map(p => p.y));
            expect(Array.from(xs).sort((a, b) => a - b)).toEqual([8, 9, 10, 11]);
            expect(Array.from(ys).sort((a, b) => a - b)).toEqual([8, 9, 10, 11]);
        });
    });

    describe('Constants', () => {
        it('should have correct barrier duration', () => {
            // 要件9.2: バリアは30秒間有効
            expect(BARRIER_DURATION).toBe(30);
        });

        it('should have correct disabled duration', () => {
            // 要件8.6: 無効化は30秒間
            expect(DISABLED_DURATION).toBe(30);
        });
    });
});
