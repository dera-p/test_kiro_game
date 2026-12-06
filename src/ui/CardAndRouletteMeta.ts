import type { PlayerColor } from '../types/core';

export interface RouletteSliceDef {
    effect: string;
    label: string;
    sub: string;
    color: string;
}

export interface CardVisualMeta {
    topLabel: string;
    mainIcon: string;
    bottomLabel: string;
    gradient: string;
    border: string;
    text: string;
}

/**
 * ルーレット盤面の10スライス定義（各スライス36度）
 */
export const ROULETTE_WHEEL_SLICES: RouletteSliceDef[] = [
    { effect: 'plus1',    label: '+1',   sub: 'SHOT',   color: '#10b981' },
    { effect: 'plus50',   label: '+50',  sub: 'SHOTS',  color: '#eab308' },
    { effect: 'x3',       label: '×3',   sub: 'BOOST',  color: '#8b5cf6' },
    { effect: 'barrier',  label: '🛡️',   sub: 'SHIELD', color: '#0ea5e9' },
    { effect: 'plus100',  label: '+100', sub: 'SHOTS',  color: '#f97316' },
    { effect: 'disabled', label: '⚡',   sub: 'STUN',   color: '#dc2626' },
    { effect: 'x4',       label: '×4',   sub: 'BOOST',  color: '#ec4899' },
    { effect: 'steal',    label: '🧲',   sub: 'STEAL',  color: '#6366f1' },
    { effect: 'plus150',  label: '+150', sub: 'ULTRA',  color: '#ef4444' },
    { effect: 'cross',    label: '✝️',   sub: 'SPEAR',  color: '#14b8a6' },
];

/**
 * 当選した効果のスライスが真上ポインター（▼）にピタッと止まる目標回転角度（deg）を算出する
 * @param currentRotationDeg 現在の累計回転角度（deg）
 * @param effect 当選した効果名
 * @param extraSpins 追加で回す周回数（デフォルト4周）
 */
export function calculateWheelTargetRotation(
    currentRotationDeg: number,
    effect: string,
    extraSpins: number = 4
): number {
    const sliceIndex = Math.max(0, ROULETTE_WHEEL_SLICES.findIndex(s => s.effect === effect));
    const sliceDeg = 360 / ROULETTE_WHEEL_SLICES.length;
    const targetMod = ((-sliceIndex * sliceDeg) % 360 + 360) % 360;
    const currentMod = ((currentRotationDeg % 360) + 360) % 360;
    let deltaDeg = targetMod - currentMod;
    if (deltaDeg <= 0) {
        deltaDeg += 360;
    }
    return currentRotationDeg + 360 * Math.max(1, extraSpins) + deltaDeg;
}

/**
 * ルーレットホイールの10分割盤面とアイコン・文字をCanvasに描画する
 */
export function drawRouletteWheelCanvas(canvas: HTMLCanvasElement | null): void {
    if (!canvas) return;
    const wCtx = canvas.getContext('2d');
    if (!wCtx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = w / 2 - 2;
    const count = ROULETTE_WHEEL_SLICES.length;
    const sliceRad = (Math.PI * 2) / count;
    const fontSize = Math.max(13, Math.round(radius * 0.28));

    wCtx.clearRect(0, 0, w, h);

    ROULETTE_WHEEL_SLICES.forEach((slice, i) => {
        // i=0 が真上 (-PI/2) のセンターに来るように描画
        const centerAngle = -Math.PI / 2 + i * sliceRad;
        const startAngle = centerAngle - sliceRad / 2;
        const endAngle = centerAngle + sliceRad / 2;

        // 扇形スライス塗りと境界線
        wCtx.beginPath();
        wCtx.moveTo(cx, cy);
        wCtx.arc(cx, cy, radius, startAngle, endAngle);
        wCtx.closePath();
        wCtx.fillStyle = slice.color;
        wCtx.fill();
        wCtx.lineWidth = 2.5;
        wCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        wCtx.stroke();

        // ラベル描画（半径に応じてフォントスケーリング＋白フチ・シャドウ強調）
        wCtx.save();
        wCtx.translate(cx, cy);
        wCtx.rotate(centerAngle + Math.PI / 2);
        wCtx.textAlign = 'center';
        wCtx.textBaseline = 'middle';
        wCtx.font = `900 ${fontSize}px "Segoe UI", sans-serif`;
        wCtx.lineWidth = 3;
        wCtx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        wCtx.strokeText(slice.label, 0, -radius * 0.64);
        wCtx.fillStyle = '#ffffff';
        wCtx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        wCtx.shadowBlur = 4;
        wCtx.fillText(slice.label, 0, -radius * 0.64);
        wCtx.restore();
    });
}

/**
 * ルーレットヘッダー右側に表示する英語風効果テキストを返す
 */
export function getEffectDescriptionBanner(effect: string): string {
    switch (effect) {
        case 'plus1':    return `Get <strong>+1</strong><br>extra shot!`;
        case 'plus50':   return `Get <strong>+50</strong><br>extra shots!`;
        case 'plus100':  return `Get <strong>+100</strong><br>extra shots!`;
        case 'plus150':  return `Get <strong>+150</strong><br>extra shots!`;
        case 'x3':       return `Upgrade gate<br>to <strong>×3</strong>!`;
        case 'x4':       return `Upgrade gate<br>to <strong>×4</strong>!`;
        case 'barrier':  return `Activate<br><strong>SHIELD</strong>!`;
        case 'disabled': return `<strong>STUN</strong><br>enemy cannon!`;
        case 'steal':    return `<strong>STEAL</strong><br>enemy shots!`;
        case 'cross':    return `<strong>CROSS SPEAR!</strong><br>中央十字塗り！`;
        default:         return `Got <strong>${effect}</strong>!`;
    }
}

/**
 * パワーカードの見た目メタデータ（ラベル、アイコン、配色）を返す
 */
export function getCardVisualMeta(effect: string): CardVisualMeta {
    switch (effect) {
        case 'plus1':
            return {
                topLabel: 'SHOTS',
                mainIcon: '+1',
                bottomLabel: 'EXTRA',
                gradient: 'linear-gradient(160deg, #065f46 0%, #047857 100%)',
                border: '#34d399',
                text: '#ecfdf5'
            };
        case 'plus50':
            return {
                topLabel: 'SHOTS',
                mainIcon: '+50',
                bottomLabel: 'EXTRA',
                gradient: 'linear-gradient(160deg, #854d0e 0%, #ca8a04 100%)',
                border: '#fde047',
                text: '#fefce8'
            };
        case 'plus100':
            return {
                topLabel: 'SHOTS',
                mainIcon: '+100',
                bottomLabel: 'MEGA',
                gradient: 'linear-gradient(160deg, #9a3412 0%, #ea580c 100%)',
                border: '#fdba74',
                text: '#fff7ed'
            };
        case 'plus150':
            return {
                topLabel: 'SHOTS',
                mainIcon: '+150',
                bottomLabel: 'ULTRA',
                gradient: 'linear-gradient(160deg, #991b1b 0%, #dc2626 100%)',
                border: '#fca5a5',
                text: '#fef2f2'
            };
        case 'x3':
            return {
                topLabel: 'BOOST',
                mainIcon: '×3',
                bottomLabel: '30 SEC',
                gradient: 'linear-gradient(160deg, #5b21b6 0%, #7c3aed 100%)',
                border: '#c4b5fd',
                text: '#f5f3ff'
            };
        case 'x4':
            return {
                topLabel: 'BOOST',
                mainIcon: '×4',
                bottomLabel: '30 SEC',
                gradient: 'linear-gradient(160deg, #831843 0%, #db2777 100%)',
                border: '#f9a8d4',
                text: '#fdf2f8'
            };
        case 'barrier':
            return {
                topLabel: 'SHIELD',
                mainIcon: '🛡️',
                bottomLabel: 'PROTECT',
                gradient: 'linear-gradient(160deg, #0c4a6e 0%, #0284c7 100%)',
                border: '#38bdf8',
                text: '#f0f9ff'
            };
        case 'disabled':
            return {
                topLabel: 'ATTACK',
                mainIcon: '⚡',
                bottomLabel: 'STUN',
                gradient: 'linear-gradient(160deg, #7f1d1d 0%, #b91c1c 100%)',
                border: '#f87171',
                text: '#fef2f2'
            };
        case 'steal':
            return {
                topLabel: 'STEAL',
                mainIcon: '🧲',
                bottomLabel: 'DRAIN',
                gradient: 'linear-gradient(160deg, #3b0764 0%, #6b21a8 100%)',
                border: '#d8b4fe',
                text: '#faf5ff'
            };
        case 'cross':
            return {
                topLabel: 'SPEAR',
                mainIcon: '✝️',
                bottomLabel: 'CROSS',
                gradient: 'linear-gradient(160deg, #134e4a 0%, #0d9488 100%)',
                border: '#5eead4',
                text: '#f0fdfa'
            };
        default:
            return {
                topLabel: 'POWER',
                mainIcon: effect,
                bottomLabel: 'CARD',
                gradient: 'linear-gradient(160deg, #1e293b 0%, #334155 100%)',
                border: '#94a3b8',
                text: '#ffffff'
            };
    }
}

/**
 * プレイヤーカラーの16進コードを取得（バリア中は少し濃い色に調整）
 */
export function getColorHex(color: PlayerColor, hasBarrier: boolean = false): string {
    if (hasBarrier && color.startsWith('#') && color.length === 7) {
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
