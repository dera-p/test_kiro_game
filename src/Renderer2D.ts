import type { GameSystemImpl } from './GameSystem';
import { getColorHex } from './ui/CardAndRouletteMeta';

/**
 * 従来の2Dキャンバス描画を担うレンダラー（3D表示との切替用）
 */
export class Renderer2D {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d')!;
    }

    /**
     * ゲーム盤面・パチンコ装置・キャノン・玉を2Dキャンバスに一括描画する
     */
    render(gameSystem: GameSystemImpl): void {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.renderBoard(gameSystem);
        this.renderDevices(gameSystem);
        this.renderCannons(gameSystem);
        this.renderBalls(gameSystem);
    }

    private renderBoard(gameSystem: GameSystemImpl): void {
        const board = gameSystem.getBoard();
        const players = gameSystem.getPlayers();
        const boardSize = 800;
        const tileSize = boardSize / 50;
        const offsetX = (this.canvas.width - boardSize) / 2;
        const offsetY = 60;

        for (let y = 0; y < 50; y++) {
            for (let x = 0; x < 50; x++) {
                const tile = board.getTile(x, y);
                if (tile.color) {
                    const player = players.find(p => p.color === tile.color);
                    const hasBarrier = Boolean(player && player.barrierTimeRemaining > 0);
                    this.ctx.fillStyle = getColorHex(tile.color, hasBarrier);
                    this.ctx.fillRect(offsetX + x * tileSize, offsetY + y * tileSize, tileSize, tileSize);
                }
            }
        }

        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= 50; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(offsetX + i * tileSize, offsetY);
            this.ctx.lineTo(offsetX + i * tileSize, offsetY + boardSize);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(offsetX, offsetY + i * tileSize);
            this.ctx.lineTo(offsetX + boardSize, offsetY + i * tileSize);
            this.ctx.stroke();
        }
    }

    private renderDevices(gameSystem: GameSystemImpl): void {
        const players = gameSystem.getPlayers();
        const boardSize = 800;
        const offsetX = (this.canvas.width - boardSize) / 2;
        const offsetY = 60;

        players.forEach((player) => {
            const device = player.device;
            let deviceX = 0;
            let deviceY = 0;

            if (player.id === 0) {
                deviceX = offsetX - 120;
                deviceY = offsetY + 200;
            } else if (player.id === 1) {
                deviceX = offsetX + boardSize + 120;
                deviceY = offsetY + 200;
            } else if (player.id === 2) {
                deviceX = offsetX - 120;
                deviceY = offsetY + boardSize - 200;
            } else if (player.id === 3) {
                deviceX = offsetX + boardSize + 120;
                deviceY = offsetY + boardSize - 200;
            }

            const deviceWidth = 110;
            const deviceHeight = 330;

            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillRect(deviceX - deviceWidth / 2, deviceY - deviceHeight / 2, deviceWidth, deviceHeight);
            this.ctx.strokeStyle = '#333333';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(deviceX - deviceWidth / 2, deviceY - deviceHeight / 2, deviceWidth, deviceHeight);

            const areaHeight = deviceHeight * 0.2;
            const spinWidth = deviceWidth * 0.2;
            const otherWidth = (deviceWidth - spinWidth) / 2;
            const areaStartY = deviceY + deviceHeight / 2 - areaHeight;

            this.ctx.fillStyle = '#ffcccc';
            this.ctx.fillRect(deviceX - deviceWidth / 2, areaStartY, otherWidth, areaHeight);
            this.ctx.fillStyle = '#000000';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`✖️${device.multiplierArea.substring(1)}`, deviceX - deviceWidth / 2 + otherWidth / 2, areaStartY + areaHeight / 2);

            this.ctx.fillStyle = '#ccffcc';
            this.ctx.fillRect(deviceX - deviceWidth / 2 + otherWidth, areaStartY, otherWidth, areaHeight);
            this.ctx.fillStyle = '#000000';
            this.ctx.fillText('打つ', deviceX - deviceWidth / 2 + otherWidth * 1.5, areaStartY + areaHeight / 2);

            this.ctx.fillStyle = '#ccccff';
            this.ctx.fillRect(deviceX - deviceWidth / 2 + otherWidth * 2, areaStartY, spinWidth, areaHeight);
            this.ctx.fillStyle = '#000000';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.fillText('スピン', deviceX - deviceWidth / 2 + otherWidth * 2 + spinWidth / 2, areaStartY + areaHeight / 2);

            const smallBall = device.smallBall;
            const ballX = deviceX - deviceWidth / 2 + deviceWidth * (smallBall as any).horizontalPosition;
            const ballY = deviceY - deviceHeight / 2 + deviceHeight * smallBall.position;

            this.ctx.fillStyle = '#ff6600';
            this.ctx.beginPath();
            this.ctx.arc(ballX, ballY, 10, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    private renderCannons(gameSystem: GameSystemImpl): void {
        const players = gameSystem.getPlayers();
        const boardSize = 800;
        const tileSize = boardSize / 50;
        const offsetX = (this.canvas.width - boardSize) / 2;
        const offsetY = 60;

        players.forEach((player) => {
            const cannon = player.cannon;
            const x = offsetX + cannon.position.x * tileSize;
            const y = offsetY + cannon.position.y * tileSize;

            this.ctx.fillStyle = getColorHex(player.color);
            this.ctx.beginPath();
            this.ctx.arc(x, y, tileSize * 1.5, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.strokeStyle = '#000000';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            const barrelLength = tileSize * 2;
            this.ctx.lineTo(
                x + Math.cos(cannon.angle) * barrelLength,
                y + Math.sin(cannon.angle) * barrelLength
            );
            this.ctx.stroke();
        });
    }

    private renderBalls(gameSystem: GameSystemImpl): void {
        const balls = gameSystem.getBalls();
        const players = gameSystem.getPlayers();
        const boardSize = 800;
        const tileSize = boardSize / 50;
        const offsetX = (this.canvas.width - boardSize) / 2;
        const offsetY = 60;

        balls.forEach((ball) => {
            const player = players.find(p => p.id === ball.playerId);
            if (player) {
                const screenX = offsetX + ball.position.x * tileSize;
                const screenY = offsetY + ball.position.y * tileSize;
                const radius = tileSize * 0.35;

                this.ctx.fillStyle = getColorHex(player.color);
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = '#000000';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            }
        });
    }
}
