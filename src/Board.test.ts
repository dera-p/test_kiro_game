import { describe, it, expect } from 'vitest';
import { BoardImpl } from './Board';
import type { Player } from './interfaces/Player';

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

describe('Board', () => {
    describe('initialization', () => {
        it('should create a 50×50 grid', () => {
            const board = new BoardImpl();
            expect(board.width).toBe(50);
            expect(board.height).toBe(50);
        });

        it('should initialize all tiles with null color', () => {
            const board = new BoardImpl();
            for (let y = 0; y < board.height; y++) {
                for (let x = 0; x < board.width; x++) {
                    const tile = board.getTile(x, y);
                    expect(tile.x).toBe(x);
                    expect(tile.y).toBe(y);
                    expect(tile.color).toBeNull();
                }
            }
        });
    });

    describe('getTile', () => {
        it('should return the correct tile', () => {
            const board = new BoardImpl();
            const tile = board.getTile(10, 15);
            expect(tile.x).toBe(10);
            expect(tile.y).toBe(15);
            expect(tile.color).toBeNull();
        });

        it('should throw error for negative x coordinate', () => {
            const board = new BoardImpl();
            expect(() => board.getTile(-1, 0)).toThrow('Tile coordinates out of bounds');
        });

        it('should throw error for negative y coordinate', () => {
            const board = new BoardImpl();
            expect(() => board.getTile(0, -1)).toThrow('Tile coordinates out of bounds');
        });

        it('should throw error for x coordinate >= width', () => {
            const board = new BoardImpl();
            expect(() => board.getTile(50, 0)).toThrow('Tile coordinates out of bounds');
        });

        it('should throw error for y coordinate >= height', () => {
            const board = new BoardImpl();
            expect(() => board.getTile(0, 50)).toThrow('Tile coordinates out of bounds');
        });
    });

    describe('setTileColor', () => {
        it('should set tile color correctly', () => {
            const board = new BoardImpl();
            const result = board.setTileColor(5, 10, 'red');
            expect(result).toBe(true);
            const tile = board.getTile(5, 10);
            expect(tile.color).toBe('red');
        });

        it('should update tile color when called multiple times', () => {
            const board = new BoardImpl();
            board.setTileColor(5, 10, 'red');
            const result = board.setTileColor(5, 10, 'blue');
            expect(result).toBe(true);
            const tile = board.getTile(5, 10);
            expect(tile.color).toBe('blue');
        });

        it('should throw error for out of bounds coordinates', () => {
            const board = new BoardImpl();
            expect(() => board.setTileColor(-1, 0, 'red')).toThrow('Tile coordinates out of bounds');
            expect(() => board.setTileColor(0, -1, 'red')).toThrow('Tile coordinates out of bounds');
            expect(() => board.setTileColor(50, 0, 'red')).toThrow('Tile coordinates out of bounds');
            expect(() => board.setTileColor(0, 50, 'red')).toThrow('Tile coordinates out of bounds');
        });

        it('should prevent color change when barrier is active', () => {
            const board = new BoardImpl();
            const mockPlayers = [
                createMockPlayer({
                    id: 0,
                    color: 'red',
                    barrierActive: true,
                    barrierTimeRemaining: 30
                }),
            ];

            board.setPlayers(mockPlayers);
            board.setTileColor(5, 10, 'red');

            const result = board.setTileColor(5, 10, 'blue');
            expect(result).toBe(false);
            expect(board.getTile(5, 10).color).toBe('red');
        });

        it('should allow color change when barrier is not active', () => {
            const board = new BoardImpl();
            const mockPlayers = [
                createMockPlayer({
                    id: 0,
                    color: 'red',
                    barrierActive: false
                }),
            ];

            board.setPlayers(mockPlayers);
            board.setTileColor(5, 10, 'red');

            const result = board.setTileColor(5, 10, 'blue');
            expect(result).toBe(true);
            expect(board.getTile(5, 10).color).toBe('blue');
        });
    });

    describe('initializeCornerAreas', () => {
        function setupFourCornerPlayers(board: BoardImpl) {
            board.setPlayers([
                createMockPlayer({ id: 0, color: 'red', cannon: { position: { x: 0, y: 0 } } as any }),
                createMockPlayer({ id: 1, color: 'blue', cannon: { position: { x: 49, y: 0 } } as any }),
                createMockPlayer({ id: 2, color: 'green', cannon: { position: { x: 0, y: 49 } } as any }),
                createMockPlayer({ id: 3, color: 'yellow', cannon: { position: { x: 49, y: 49 } } as any }),
            ]);
        }

        it('should set 25×25 areas in all four corners', () => {
            const board = new BoardImpl();
            setupFourCornerPlayers(board);
            board.initializeCornerAreas();

            // 左上 - red
            for (let y = 0; y < 25; y++) {
                for (let x = 0; x < 25; x++) {
                    expect(board.getTile(x, y).color).toBe('red');
                }
            }

            // 右上 - blue
            for (let y = 0; y < 25; y++) {
                for (let x = 25; x < 50; x++) {
                    expect(board.getTile(x, y).color).toBe('blue');
                }
            }

            // 左下 - green
            for (let y = 25; y < 50; y++) {
                for (let x = 0; x < 25; x++) {
                    expect(board.getTile(x, y).color).toBe('green');
                }
            }

            // 右下 - yellow
            for (let y = 25; y < 50; y++) {
                for (let x = 25; x < 50; x++) {
                    expect(board.getTile(x, y).color).toBe('yellow');
                }
            }
        });

        it('should leave center area uncolored when no players are set', () => {
            const board = new BoardImpl();
            board.initializeCornerAreas();

            expect(board.getTile(17, 17).color).toBeNull();
            expect(board.getTile(17, 18).color).toBeNull();
            expect(board.getTile(18, 17).color).toBeNull();
        });

        it('should create exactly 25×25 areas (625 tiles per corner)', () => {
            const board = new BoardImpl();
            setupFourCornerPlayers(board);
            board.initializeCornerAreas();

            let redCount = 0;
            let blueCount = 0;
            let greenCount = 0;
            let yellowCount = 0;

            for (let y = 0; y < board.height; y++) {
                for (let x = 0; x < board.width; x++) {
                    const color = board.getTile(x, y).color;
                    if (color === 'red') redCount++;
                    if (color === 'blue') blueCount++;
                    if (color === 'green') greenCount++;
                    if (color === 'yellow') yellowCount++;
                }
            }

            expect(redCount).toBe(625); // 25×25 = 625
            expect(blueCount).toBe(625);
            expect(greenCount).toBe(625);
            expect(yellowCount).toBe(625);
        });
    });
});
