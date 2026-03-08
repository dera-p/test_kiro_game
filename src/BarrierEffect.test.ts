import { describe, it, expect, beforeEach } from 'vitest';
import { canChangeTileColor, updateBarrierTime } from './BarrierEffect';
import type { Player } from './interfaces/Player';
import type { PlayerColor } from './types/core';

// Helper to create mock player
function createMockPlayer(overrides: Partial<Player> = {}): Player {
    return {
        id: 0,
        color: 'red',
        ballCount: 10,
        isEliminated: false,
        isAI: false,
        barrierActive: false,
        barrierTimeRemaining: 0,
        disabledTimeRemaining: 0,
        autoFireActive: false,
        cannon: {} as any,
        device: {} as any,
        update: () => { },
        canControl: () => true,
        eliminate: () => { },
        activateBarrier: () => { },
        disable: () => { },
        multiplyBalls: () => { },
        setBallCount: () => { },
        ...overrides
    } as Player;
}

describe('BarrierEffect', () => {
    let mockPlayers: Player[];

    beforeEach(() => {
        // Create mock players
        mockPlayers = [
            createMockPlayer({ id: 0, color: 'red' }),
            createMockPlayer({ id: 1, color: 'blue' }),
        ];
    });

    describe('canChangeTileColor', () => {
        it('should allow color change when tile has no color', () => {
            // 要件9.1: タイルに色がない場合は常に変更可能
            const result = canChangeTileColor(null, 'red', mockPlayers);
            expect(result).toBe(true);
        });

        it('should allow color change to the same color', () => {
            // 同じ色への変更は常に許可
            const result = canChangeTileColor('red', 'red', mockPlayers);
            expect(result).toBe(true);
        });

        it('should allow color change when barrier is not active', () => {
            // バリアが無効な場合は色変更可能
            mockPlayers[0].barrierActive = false;
            mockPlayers[0].barrierTimeRemaining = 0;

            const result = canChangeTileColor('red', 'blue', mockPlayers);
            expect(result).toBe(true);
        });

        it('should prevent color change when barrier is active', () => {
            // 要件9.1: バリアが有効な間、プレイヤーの色のタイルは他の色に変更されない
            mockPlayers[0].barrierActive = true;
            mockPlayers[0].barrierTimeRemaining = 30;

            const result = canChangeTileColor('red', 'blue', mockPlayers);
            expect(result).toBe(false);
        });

        it('should allow color change when barrier time is 0 even if barrierActive is true', () => {
            // バリア時間が0の場合は変更可能（バリアが切れている）
            mockPlayers[0].barrierActive = true;
            mockPlayers[0].barrierTimeRemaining = 0;

            const result = canChangeTileColor('red', 'blue', mockPlayers);
            expect(result).toBe(true);
        });

        it('should allow color change when player is not found', () => {
            // プレイヤーが見つからない場合は変更可能
            const result = canChangeTileColor('yellow' as PlayerColor, 'red', mockPlayers);
            expect(result).toBe(true);
        });

        it('should prevent color change for multiple players with barriers', () => {
            // 複数のプレイヤーがバリアを持っている場合
            mockPlayers[0].barrierActive = true;
            mockPlayers[0].barrierTimeRemaining = 30;
            mockPlayers[1].barrierActive = true;
            mockPlayers[1].barrierTimeRemaining = 15;

            // 赤のタイルは保護される
            expect(canChangeTileColor('red', 'blue', mockPlayers)).toBe(false);
            // 青のタイルも保護される
            expect(canChangeTileColor('blue', 'red', mockPlayers)).toBe(false);
        });
    });

    describe('updateBarrierTime', () => {
        it('should decrease barrier time by deltaTime', () => {
            // 要件9.2, 9.3: バリアの残り時間を減らす
            const player = mockPlayers[0];
            player.barrierActive = true;
            player.barrierTimeRemaining = 30;

            updateBarrierTime(player, 1);

            expect(player.barrierTimeRemaining).toBe(29);
            expect(player.barrierActive).toBe(true);
        });

        it('should deactivate barrier when time reaches 0', () => {
            // 要件9.3: 30秒経過後、バリアは解除される
            const player = mockPlayers[0];
            player.barrierActive = true;
            player.barrierTimeRemaining = 1;

            updateBarrierTime(player, 1);

            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.barrierActive).toBe(false);
        });

        it('should not go below 0', () => {
            // 残り時間が0未満にならないことを確認
            const player = mockPlayers[0];
            player.barrierActive = true;
            player.barrierTimeRemaining = 0.5;

            updateBarrierTime(player, 1);

            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.barrierActive).toBe(false);
        });

        it('should handle multiple updates correctly', () => {
            // 複数回の更新を正しく処理
            const player = mockPlayers[0];
            player.barrierActive = true;
            player.barrierTimeRemaining = 30;

            // 10秒経過
            updateBarrierTime(player, 10);
            expect(player.barrierTimeRemaining).toBe(20);
            expect(player.barrierActive).toBe(true);

            // さらに15秒経過
            updateBarrierTime(player, 15);
            expect(player.barrierTimeRemaining).toBe(5);
            expect(player.barrierActive).toBe(true);

            // さらに5秒経過（バリア終了）
            updateBarrierTime(player, 5);
            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.barrierActive).toBe(false);
        });

        it('should do nothing when barrier time is already 0', () => {
            // バリア時間が既に0の場合は何もしない
            const player = mockPlayers[0];
            player.barrierActive = false;
            player.barrierTimeRemaining = 0;

            updateBarrierTime(player, 1);

            expect(player.barrierTimeRemaining).toBe(0);
            expect(player.barrierActive).toBe(false);
        });
    });
});
