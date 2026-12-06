// ブロックの世界 3D版 🧱 （マインクラフト風・無限ワールド）
import * as THREE from 'three';

// ========================================
// 📦 定数とマスターデータ定義
// ========================================
const CHUNK_SIZE = 8;        // チャンクの横の大きさ
const CHUNK_HEIGHT = 8;      // 地面の高さ基準
const RENDER_DISTANCE = 2;   // 近くだけ表示
const WORLD_DEPTH = 20;      // 地下の深さ

const GRAVITY = -20;         // 重力
const JUMP_FORCE = 8;        // ジャンプの強さ
const PLAYER_HEIGHT = 1.6;   // 目の高さ

const MAX_HP = 10;
const MAX_HUNGER = 10;
const HUNGER_INTERVAL = 30;  // 何秒でおなかが1へるか
const DAMAGE_COOLDOWN = 1;   // 何秒ごとにダメージを受けるか

const HOTBAR_SIZE = 9;       // ホットバースロット数
const MAX_MONSTERS = 15;
const MONSTER_SPAWN_INTERVAL = 4;

// ブロックの色の名前
const COLOR_NAMES = {
    0x8B4513: '土',
    0x228B22: '草',
    0x808080: '石',
    0x8B0000: 'レンガ',
    0x4169E1: '青石',
    0xFFD700: '金',
    0x5D4037: '木',
    0x2E7D32: '葉',
    0x00BCD4: 'ダイヤ',
    0xA0522D: '鉄',
    0x111111: '岩盤',
};

// アイテムの見た目と名前
const ITEM_DEFS = {
    zombie_flesh: { color: 0xC62828, name: '🥩 ゾンビ肉' },
    gunpowder:    { color: 0x757575, name: '💣 火薬' },
    bone:         { color: 0xFFFDE7, name: '🦴 骨' },
    arrow:        { color: 0xA0522D, name: '🏹 矢' },
    slimeball:    { color: 0x66BB6A, name: '🟢 スライムボール' },
    ender_pearl:  { color: 0x7B1FA2, name: '💜 エンダーパール' },
    string:       { color: 0xEEEEEE, name: '🕸️ 糸' },
    beef:         { color: 0xB71C1C, name: '🥩 牛肉' },
    pork:         { color: 0xE91E63, name: '🥩 豚肉' },
    wool:         { color: 0xF5F5F5, name: '🧶 羊毛' },
    mutton:       { color: 0xD32F2F, name: '🥩 羊肉' },
    feather:      { color: 0xF5F5F5, name: '🪶 羽' },
    raw_chicken:  { color: 0xFFCCBC, name: '🍗 生の鶏肉' },
};

// モンスターの種類ごとの設定
const MONSTER_TYPES = {
    // 🌙 夜のモンスター
    zombie:   { color: 0x2E7D32, size: [0.6, 1.8, 0.6], speed: 1.5, hp: 3, damage: 1, score: '🧟', hostile: true,
        drops: [{ item: 'zombie_flesh', min: 1, max: 2 }] },
    creeper:  { color: 0x4CAF50, size: [0.6, 1.6, 0.6], speed: 2.0, hp: 2, damage: 0, score: '💣', hostile: true,
        drops: [{ item: 'gunpowder', min: 1, max: 1 }] },
    skeleton: { color: 0xF5F5F5, size: [0.5, 1.8, 0.5], speed: 1.2, hp: 2, damage: 1, score: '💀', hostile: true,
        drops: [{ item: 'bone', min: 1, max: 2 }, { item: 'arrow', min: 2, max: 3 }] },
    slime:    { color: 0x66BB6A, size: [0.8, 0.8, 0.8], speed: 1.8, hp: 1, damage: 1, score: '🟢', hostile: true,
        drops: [{ item: 'slimeball', min: 2, max: 2 }] },
    enderman: { color: 0x111111, size: [0.5, 2.9, 0.5], speed: 4.0, hp: 5, damage: 2, score: '🖤', hostile: true,
        drops: [{ item: 'ender_pearl', min: 1, max: 1 }] },
    spider:   { color: 0x212121, size: [1.2, 0.6, 1.2], speed: 2.5, hp: 2, damage: 1, score: '🕷️', hostile: true,
        drops: [{ item: 'string', min: 1, max: 2 }] },
    cat:      { color: 0xF57F17, size: [0.5, 0.6, 0.5], speed: 3.0, hp: 1, damage: 0, score: '🐱', hostile: false,
        drops: [{ item: 'string', min: 1, max: 2 }] },
    // ☀️ 昼の動物
    cow:      { color: 0x5D4037, size: [0.8, 1.2, 0.8], speed: 1.0, hp: 3, damage: 0, score: '🐄', hostile: false,
        drops: [{ item: 'beef', min: 1, max: 2 }] },
    pig:      { color: 0xF48FB1, size: [0.7, 0.8, 0.7], speed: 1.2, hp: 2, damage: 0, score: '🐷', hostile: false,
        drops: [{ item: 'pork', min: 1, max: 2 }] },
    sheep:    { color: 0xEEEEEE, size: [0.7, 1.0, 0.7], speed: 1.1, hp: 2, damage: 0, score: '🐑', hostile: false,
        drops: [{ item: 'wool', min: 1, max: 2 }, { item: 'mutton', min: 1, max: 2 }] },
    chicken:  { color: 0xFFFFFF, size: [0.5, 0.7, 0.5], speed: 1.3, hp: 1, damage: 0, score: '🐔', hostile: false,
        drops: [{ item: 'feather', min: 0, max: 2 }, { item: 'raw_chicken', min: 1, max: 1 }] },
};

const colorList = [0x8B4513, 0x228B22, 0x808080, 0x8B0000, 0x4169E1, 0xFFD700];

// ========================================
// 🌐 ゲーム状態変数
// ========================================
const world = {};          // 全ブロック
const chunks = {};         // 生成済みチャンク
const droppedItems = [];   // ドロップアイテム
const monsters = [];       // モンスター
const arrows = [];         // 矢

// プレイヤー状態
const playerPosition = { x: 0, y: 15, z: 0 };
const playerRotation = { yaw: 0, pitch: 0 };
let playerVelocityY = 0;
let isOnGround = false;
let fallStartY = null;

// ゲームモードとサバイバルパラメータ
let gameMode = 'creative'; // 'creative' or 'survival'
let playerHP = MAX_HP;
let playerHunger = MAX_HUNGER;
let hungerTimer = 0;
let damageTimer = 0;
let regenTimer = 0;
let monsterSpawnTimer = 0;

// ホットバー
const hotbar = Array(HOTBAR_SIZE).fill(null).map(() => ({ color: null, count: 0 }));
let selectedSlot = 0;
let selectedColor = 0x8B4513;
let colorIndex = 0;

// 入力
let isMouseLocked = false;
const keys = { w: false, a: false, s: false, d: false, ' ': false };
const prevGpButtons = {};

// ========================================
// 🎬 Three.js シーン・カメラ・レンダラー
// ========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 20, 40);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    200
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('canvas-container').appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
sunLight.position.set(50, 100, 50);
scene.add(sunLight);

// ========================================
// 🌙 昼と夜のシステム
// ========================================
let timeOfDay = 0; // 0〜1（0=昼、0.5=夜）
const DAY_SPEED = 0.0002;

const SKY_COLORS = {
    day:    new THREE.Color(0x87CEEB), // 昼
    sunset: new THREE.Color(0xFF7043), // 夕方
    night:  new THREE.Color(0x0D1B2A), // 夜
};

function updateDayNight(delta) {
    timeOfDay = (timeOfDay + DAY_SPEED * delta * 60) % 1;

    let skyColor, ambientIntensity, sunIntensity;

    if (timeOfDay < 0.25) {
        // 昼
        const t = timeOfDay / 0.25;
        skyColor = SKY_COLORS.day.clone().lerp(SKY_COLORS.sunset, Math.max(0, t - 0.7) * 3);
        ambientIntensity = 0.6;
        sunIntensity = 0.8;
    } else if (timeOfDay < 0.5) {
        // 夕方→夜
        const t = (timeOfDay - 0.25) / 0.25;
        skyColor = SKY_COLORS.sunset.clone().lerp(SKY_COLORS.night, t);
        ambientIntensity = 0.6 - t * 0.5;
        sunIntensity = 0.8 - t * 0.7;
    } else if (timeOfDay < 0.75) {
        // 夜
        skyColor = SKY_COLORS.night.clone();
        ambientIntensity = 0.1;
        sunIntensity = 0.1;
    } else {
        // 夜明け→昼
        const t = (timeOfDay - 0.75) / 0.25;
        skyColor = SKY_COLORS.night.clone().lerp(SKY_COLORS.day, t);
        ambientIntensity = 0.1 + t * 0.5;
        sunIntensity = 0.1 + t * 0.7;
    }

    scene.background = skyColor;
    scene.fog.color = skyColor;
    ambientLight.intensity = ambientIntensity;
    sunLight.intensity = sunIntensity;
}

// ========================================
// 🗺️ 地形・ブロック生成システム
// ========================================
function getKey(x, y, z) {
    return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

function getChunkKey(cx, cz) {
    return `${cx},${cz}`;
}

function getHeight(x, z) {
    const h = Math.sin(x * 0.3) * 2
            + Math.cos(z * 0.2) * 2
            + Math.sin((x + z) * 0.15) * 3
            + Math.sin(x * 0.05) * 5
            + Math.cos(z * 0.07) * 4;
    return Math.floor(h);
}

function createBlock(x, y, z, color) {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshLambertMaterial({ color });
    const cube = new THREE.Mesh(geometry, material);
    cube.position.set(x, y, z);
    return cube;
}

function digCave(solidBlocks, startX, startY, startZ, dirX, dirY, dirZ, length, radius) {
    let wx2 = startX, wy = startY, wz2 = startZ;
    for (let step = 0; step < length; step++) {
        dirX += (Math.random() - 0.5) * 0.4;
        dirY += (Math.random() - 0.5) * 0.2;
        dirZ += (Math.random() - 0.5) * 0.4;

        const len = Math.sqrt(dirX*dirX + dirY*dirY + dirZ*dirZ);
        if (len > 0) { dirX /= len; dirY /= len; dirZ /= len; }

        wx2 += dirX; wy += dirY; wz2 += dirZ;

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = -radius; dy <= radius; dy++) {
                for (let dz = -radius; dz <= radius; dz++) {
                    if (dx*dx + dy*dy + dz*dz <= radius*radius) {
                        delete solidBlocks[getKey(
                            Math.floor(wx2 + dx),
                            Math.floor(wy + dy),
                            Math.floor(wz2 + dz)
                        )];
                    }
                }
            }
        }
    }
}

function spawnTree(x, y, z, chunkBlocks) {
    for (let i = 0; i < 3; i++) {
        const block = createBlock(x, y + i, z, 0x5D4037);
        scene.add(block);
        const k = getKey(x, y + i, z);
        world[k] = block;
        if (chunkBlocks) chunkBlocks[k] = block;
    }
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const block = createBlock(x + dx, y + 3, z + dz, 0x2E7D32);
            scene.add(block);
            const k = getKey(x + dx, y + 3, z + dz);
            world[k] = block;
            if (chunkBlocks) chunkBlocks[k] = block;
        }
    }
    const topBlock = createBlock(x, y + 4, z, 0x2E7D32);
    scene.add(topBlock);
    const tk = getKey(x, y + 4, z);
    world[tk] = topBlock;
    if (chunkBlocks) chunkBlocks[tk] = topBlock;
}

function generateChunk(cx, cz) {
    const key = getChunkKey(cx, cz);
    if (chunks[key]) return;

    const chunkBlocks = {};
    const solidBlocks = {};

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            const wx = cx * CHUNK_SIZE + lx;
            const wz = cz * CHUNK_SIZE + lz;
            const h = getHeight(wx, wz);

            for (let y = h - WORLD_DEPTH; y <= h; y++) {
                solidBlocks[getKey(wx, y, wz)] = true;
            }
        }
    }

    const caveCount = Math.floor(Math.random() * 3);
    for (let c = 0; c < caveCount; c++) {
        const startX = cx * CHUNK_SIZE + Math.floor(Math.random() * CHUNK_SIZE);
        const startZ = cz * CHUNK_SIZE + Math.floor(Math.random() * CHUNK_SIZE);
        const startH = getHeight(startX, startZ);
        const startY = startH - 5 - Math.floor(Math.random() * (WORLD_DEPTH - 8));

        let dirX = (Math.random() - 0.5) * 2;
        let dirY = (Math.random() - 0.5) * 0.5;
        let dirZ = (Math.random() - 0.5) * 2;
        const caveLength = 20 + Math.floor(Math.random() * 30);
        const caveRadius = 1 + Math.floor(Math.random() * 2);

        digCave(solidBlocks, startX, startY, startZ, dirX, dirY, dirZ, caveLength, caveRadius);
    }

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            const wx = cx * CHUNK_SIZE + lx;
            const wz = cz * CHUNK_SIZE + lz;
            const h = getHeight(wx, wz);

            for (let y = h - WORLD_DEPTH; y <= h; y++) {
                const bkey = getKey(wx, y, wz);
                if (!solidBlocks[bkey]) continue;

                const neighbors = [
                    getKey(wx+1, y, wz), getKey(wx-1, y, wz),
                    getKey(wx, y+1, wz), getKey(wx, y-1, wz),
                    getKey(wx, y, wz+1), getKey(wx, y, wz-1),
                ];
                const isVisible = neighbors.some(nk => !solidBlocks[nk]);
                if (!isVisible) continue;

                const depth = h - y;
                let color;
                if (depth === 0) {
                    color = 0x228B22; // 草
                } else if (depth <= 3) {
                    color = 0x8B4513; // 土
                } else if (depth <= 10) {
                    color = 0x808080; // 石
                } else if (depth <= 18) {
                    color = Math.random() < 0.05 ? 0xA0522D : 0x555555;
                } else if (depth < WORLD_DEPTH) {
                    const r = Math.random();
                    if (r < 0.02) color = 0x00BCD4;
                    else if (r < 0.04) color = 0xFFD700;
                    else color = 0x333333;
                } else {
                    color = 0x111111; // 岩盤
                }

                const block = createBlock(wx, y, wz, color);
                scene.add(block);
                world[bkey] = block;
                chunkBlocks[bkey] = block;
            }

            if (solidBlocks[getKey(wx, h, wz)] && Math.random() < 0.05) {
                spawnTree(wx, h + 1, wz, chunkBlocks);
            }
        }
    }

    chunks[key] = chunkBlocks;
}

function removeChunk(cx, cz) {
    const key = getChunkKey(cx, cz);
    if (!chunks[key]) return;

    for (const bkey of Object.keys(chunks[key])) {
        const block = chunks[key][bkey];
        scene.remove(block);
        block.geometry.dispose();
        block.material.dispose();
        delete world[bkey];
    }
    delete chunks[key];
}

function updateChunks() {
    const pcx = Math.floor(playerPosition.x / CHUNK_SIZE);
    const pcz = Math.floor(playerPosition.z / CHUNK_SIZE);

    for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
        for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
            generateChunk(pcx + dx, pcz + dz);
        }
    }

    for (const key of Object.keys(chunks)) {
        const [cx, cz] = key.split(',').map(Number);
        if (Math.abs(cx - pcx) > RENDER_DISTANCE + 1 ||
            Math.abs(cz - pcz) > RENDER_DISTANCE + 1) {
            removeChunk(cx, cz);
        }
    }
}

// ========================================
// 🎮 モード選択とUI・トースト
// ========================================
function showGamepadToast(msg) {
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = [
        'position:fixed', 'bottom:90px', 'left:50%', 'transform:translateX(-50%)',
        'background:rgba(0,0,0,0.8)', 'color:white', 'padding:10px 24px',
        'border-radius:12px', 'font-size:16px', 'z-index:9999', 'pointer-events:none',
        'box-shadow:0 4px 12px rgba(0,0,0,0.4)'
    ].join(';');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
}

function flashRed() {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(255,0,0,0.3);pointer-events:none;z-index:999;';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 300);
}

function updateHUD() {
    if (gameMode !== 'survival') return;
    let hearts = '';
    for (let i = 0; i < MAX_HP; i++) {
        hearts += i < playerHP ? '❤️' : '🖤';
    }
    const hpEl = document.getElementById('hpHearts');
    if (hpEl) hpEl.textContent = hearts;

    let hunger = '';
    for (let i = 0; i < MAX_HUNGER; i++) {
        hunger += i < playerHunger ? '🍖' : '🦴';
    }
    const hungerEl = document.getElementById('hungerIcons');
    if (hungerEl) hungerEl.textContent = hunger;
}

function setMode(mode) {
    gameMode = mode;
    const btnCreative = document.getElementById('modeCreative');
    const btnSurvival = document.getElementById('modeSurvival');
    const hud = document.getElementById('hud');

    if (btnCreative) btnCreative.style.background = mode === 'creative' ? '#4169E1' : '#555';
    if (btnSurvival) btnSurvival.style.background = mode === 'survival' ? '#8B0000' : '#555';
    if (hud) hud.style.display = mode === 'survival' ? 'block' : 'none';

    if (mode === 'survival') {
        playerHP = MAX_HP;
        playerHunger = MAX_HUNGER;
        updateHUD();
    }
    console.log(`🎮 モードを「${mode}」に変えたよ！`);
}
window.setMode = setMode;

function respawn() {
    playerPosition.x = 0;
    playerPosition.z = 0;
    const groundY = getHeight(0, 0);
    playerPosition.y = groundY + PLAYER_HEIGHT + 2;
    playerVelocityY = 0;
    fallStartY = null;
    playerHP = MAX_HP;
    playerHunger = MAX_HUNGER;
    updateHUD();

    const el = document.createElement('div');
    el.textContent = '💀 やられた！リスポーンするよ…';
    el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,0.85);color:white;padding:20px 40px;border-radius:12px;font-size:24px;z-index:9999;pointer-events:none;';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2000);
}

function updateSurvival(delta) {
    if (gameMode !== 'survival') return;

    hungerTimer += delta;
    if (hungerTimer >= HUNGER_INTERVAL) {
        hungerTimer = 0;
        playerHunger = Math.max(0, playerHunger - 1);
        updateHUD();
    }

    if (playerHunger >= 8 && playerHP < MAX_HP) {
        regenTimer += delta;
        if (regenTimer >= 2) {
            regenTimer = 0;
            playerHP = Math.min(MAX_HP, playerHP + 1);
            updateHUD();
        }
    }

    damageTimer += delta;
    if (damageTimer >= DAMAGE_COOLDOWN) {
        for (const m of monsters) {
            const dx = playerPosition.x - m.mesh.position.x;
            const dz = playerPosition.z - m.mesh.position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < 1.5) {
                damageTimer = 0;
                playerHP = Math.max(0, playerHP - (m.damage || 1));
                updateHUD();
                flashRed();
                break;
            }
        }
    }

    if (playerHP <= 0) {
        respawn();
    }
}

// ========================================
// 🎒 ホットバー（インベントリ）
// ========================================
function updateHotbarUI() {
    const el = document.getElementById('hotbar');
    if (!el) return;
    el.innerHTML = '';
    hotbar.forEach((slot, i) => {
        const div = document.createElement('div');
        div.style.cssText = `
            width:52px; height:52px; border:3px solid ${i === selectedSlot ? '#fff' : '#555'};
            border-radius:6px; background:rgba(0,0,0,0.6);
            display:flex; flex-direction:column; align-items:center; justify-content:center;
            color:white; font-size:11px; cursor:pointer; position:relative;
            box-shadow: ${i === selectedSlot ? '0 0 8px #fff' : 'none'};
        `;
        if (slot.color !== null) {
            const colorBox = document.createElement('div');
            colorBox.style.cssText = `width:28px;height:28px;border-radius:3px;background:#${slot.color.toString(16).padStart(6,'0')};`;
            div.appendChild(colorBox);
            const count = document.createElement('span');
            count.textContent = slot.count;
            count.style.cssText = 'font-size:12px;font-weight:bold;margin-top:2px;';
            div.appendChild(count);
        } else {
            div.textContent = (i + 1).toString();
            div.style.color = '#888';
        }
        div.addEventListener('click', () => { selectedSlot = i; updateHotbarUI(); });
        el.appendChild(div);
    });
}

function addToHotbar(color) {
    for (let i = 0; i < HOTBAR_SIZE; i++) {
        if (hotbar[i].color === color) {
            hotbar[i].count++;
            updateHotbarUI();
            return;
        }
    }
    for (let i = 0; i < HOTBAR_SIZE; i++) {
        if (hotbar[i].color === null) {
            hotbar[i].color = color;
            hotbar[i].count = 1;
            updateHotbarUI();
            return;
        }
    }
    showGamepadToast('🎒 ホットバーがいっぱいだよ！');
}

function useSelectedSlot() {
    const slot = hotbar[selectedSlot];
    if (!slot || slot.color === null || slot.count <= 0) return null;
    const color = slot.color;
    slot.count--;
    if (slot.count <= 0) { slot.color = null; slot.count = 0; }
    updateHotbarUI();
    return color;
}

function selectNextColor() {
    colorIndex = (colorIndex + 1) % colorList.length;
    selectedColor = colorList[colorIndex];
    const colorButtons = document.querySelectorAll('.color-button');
    colorButtons.forEach((btn, i) => btn.classList.toggle('selected', i === colorIndex));
}

// ========================================
// 💎 ドロップアイテムシステム
// ========================================
function dropItem(x, y, z, colorOrType) {
    const itemDef = ITEM_DEFS[colorOrType];
    const color = itemDef ? itemDef.color : (typeof colorOrType === 'number' ? colorOrType : 0x8B4513);
    const name  = itemDef ? itemDef.name  : (COLOR_NAMES[colorOrType] || 'ブロック');

    const geometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + 0.5,
        z + (Math.random() - 0.5) * 0.5
    );
    scene.add(mesh);
    droppedItems.push({ mesh, color, itemType: colorOrType, name, velocityY: 3, age: 0 });
}

function dropMonsterLoot(x, y, z, type) {
    const t = MONSTER_TYPES[type];
    if (!t || !t.drops) return;
    for (const drop of t.drops) {
        const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
        for (let i = 0; i < count; i++) {
            dropItem(x, y, z, drop.item);
        }
    }
}

function updateDroppedItems(delta) {
    for (let i = droppedItems.length - 1; i >= 0; i--) {
        const item = droppedItems[i];
        item.age += delta;

        item.mesh.rotation.y += delta * 3;
        item.velocityY += GRAVITY * 0.3 * delta;
        item.mesh.position.y += item.velocityY * delta;

        const fy = Math.floor(item.mesh.position.y - 0.15);
        const fx = Math.floor(item.mesh.position.x);
        const fz = Math.floor(item.mesh.position.z);
        if (world[getKey(fx, fy, fz)]) {
            item.mesh.position.y = fy + 1 + 0.15;
            item.velocityY = 0;
        }

        if (item.age > 0.5) {
            const dx = playerPosition.x - item.mesh.position.x;
            const dy = playerPosition.y - item.mesh.position.y;
            const dz = playerPosition.z - item.mesh.position.z;
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
            if (dist < 1.5) {
                addToHotbar(item.color);
                scene.remove(item.mesh);
                item.mesh.geometry.dispose();
                item.mesh.material.dispose();
                droppedItems.splice(i, 1);
                showGamepadToast(`✨ ${item.name || COLOR_NAMES[item.color] || 'ブロック'} を拾ったよ！`);
                continue;
            }
        }

        if (item.age > 60) {
            scene.remove(item.mesh);
            item.mesh.geometry.dispose();
            item.mesh.material.dispose();
            droppedItems.splice(i, 1);
        }
    }
}

// ========================================
// 👾 モンスターシステム
// ========================================
function createMonster(x, y, z, type) {
    const t = MONSTER_TYPES[type];
    if (!t) return;
    const geometry = new THREE.BoxGeometry(...t.size);
    const material = new THREE.MeshLambertMaterial({ color: t.color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);

    monsters.push({
        mesh, type,
        velocityY: 0,
        isOnGround: false,
        jumpTimer: Math.random() * 2,
        hp: t.hp,
        damage: t.damage,
        attackTimer: 0,
        fuseTimer: 0,
        isFusing: false,
        shootTimer: 2 + Math.random() * 2,
    });
}

function shootArrow(from, toX, toZ) {
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.5);
    const mat = new THREE.MeshLambertMaterial({ color: 0xA0522D });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    scene.add(mesh);
    const dx = toX - from.x;
    const dz = toZ - from.z;
    const len = Math.sqrt(dx*dx + dz*dz);
    if (len > 0) {
        arrows.push({ mesh, vx: (dx/len) * 15, vy: 3, vz: (dz/len) * 15, age: 0 });
    }
}

function updateArrows(delta) {
    for (let i = arrows.length - 1; i >= 0; i--) {
        const a = arrows[i];
        a.vy -= 10 * delta;
        a.mesh.position.x += a.vx * delta;
        a.mesh.position.y += a.vy * delta;
        a.mesh.position.z += a.vz * delta;
        a.age += delta;

        const dx = playerPosition.x - a.mesh.position.x;
        const dy = playerPosition.y - a.mesh.position.y;
        const dz = playerPosition.z - a.mesh.position.z;
        if (Math.sqrt(dx*dx+dy*dy+dz*dz) < 1.0 && gameMode === 'survival') {
            playerHP = Math.max(0, playerHP - 1);
            updateHUD();
            flashRed();
            showGamepadToast('🏹 矢が当たった！ -1❤️');
            scene.remove(a.mesh);
            a.mesh.geometry.dispose();
            a.mesh.material.dispose();
            arrows.splice(i, 1);
            continue;
        }

        const bk = getKey(Math.floor(a.mesh.position.x), Math.floor(a.mesh.position.y), Math.floor(a.mesh.position.z));
        if (world[bk] || a.age > 5) {
            scene.remove(a.mesh);
            a.mesh.geometry.dispose();
            a.mesh.material.dispose();
            arrows.splice(i, 1);
        }
    }
}

function explode(x, y, z) {
    showGamepadToast('💥 クリーパーが爆発した！');
    for (let dx = -3; dx <= 3; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
            for (let dz = -3; dz <= 3; dz++) {
                if (dx*dx+dy*dy+dz*dz <= 9) {
                    const bk = getKey(Math.floor(x+dx), Math.floor(y+dy), Math.floor(z+dz));
                    if (world[bk]) {
                        scene.remove(world[bk]);
                        world[bk].geometry.dispose();
                        world[bk].material.dispose();
                        delete world[bk];
                    }
                }
            }
        }
    }
    const dist = Math.sqrt((playerPosition.x-x)**2 + (playerPosition.y-y)**2 + (playerPosition.z-z)**2);
    if (dist < 5 && gameMode === 'survival') {
        const dmg = Math.floor((5 - dist) * 1.5);
        playerHP = Math.max(0, playerHP - dmg);
        updateHUD();
        flashRed();
    }
}

function updateMonsters(delta) {
    // 夜の敵モンスター
    if (timeOfDay > 0.5 && timeOfDay < 0.75) {
        monsterSpawnTimer += delta;
        if (monsterSpawnTimer > MONSTER_SPAWN_INTERVAL && monsters.length < MAX_MONSTERS) {
            monsterSpawnTimer = 0;
            const angle = Math.random() * Math.PI * 2;
            const dist = 15 + Math.random() * 10;
            const mx = playerPosition.x + Math.cos(angle) * dist;
            const mz = playerPosition.z + Math.sin(angle) * dist;
            const my = getHeight(Math.floor(mx), Math.floor(mz)) + 2;
            const types = ['zombie', 'zombie', 'creeper', 'skeleton', 'slime', 'enderman', 'spider'];
            createMonster(mx, my, mz, types[Math.floor(Math.random() * types.length)]);
        }
    }

    // 昼の動物
    if (timeOfDay < 0.25 || timeOfDay > 0.75) {
        monsterSpawnTimer += delta;
        if (monsterSpawnTimer > MONSTER_SPAWN_INTERVAL * 2 && monsters.length < MAX_MONSTERS) {
            monsterSpawnTimer = 0;
            const angle = Math.random() * Math.PI * 2;
            const dist = 10 + Math.random() * 10;
            const mx = playerPosition.x + Math.cos(angle) * dist;
            const mz = playerPosition.z + Math.sin(angle) * dist;
            const my = getHeight(Math.floor(mx), Math.floor(mz)) + 1;
            const animals = ['cow', 'pig', 'sheep', 'sheep', 'cat', 'chicken', 'chicken'];
            createMonster(mx, my, mz, animals[Math.floor(Math.random() * animals.length)]);
        }
    }

    updateArrows(delta);

    for (let i = monsters.length - 1; i >= 0; i--) {
        const m = monsters[i];
        const t = MONSTER_TYPES[m.type];
        if (!t) continue;

        const dx = playerPosition.x - m.mesh.position.x;
        const dz = playerPosition.z - m.mesh.position.z;
        const dist = Math.sqrt(dx*dx + dz*dz);

        if (dist > 60) {
            scene.remove(m.mesh);
            m.mesh.geometry.dispose();
            m.mesh.material.dispose();
            monsters.splice(i, 1);
            continue;
        }

        if (m.type === 'creeper') {
            if (dist < 3) {
                m.isFusing = true;
                m.fuseTimer += delta;
                m.mesh.material.color.setHex(
                    Math.floor(m.fuseTimer * 10) % 2 === 0 ? 0xFFFFFF : 0x4CAF50
                );
                if (m.fuseTimer >= 1.5) {
                    explode(m.mesh.position.x, m.mesh.position.y, m.mesh.position.z);
                    scene.remove(m.mesh);
                    m.mesh.geometry.dispose();
                    m.mesh.material.dispose();
                    monsters.splice(i, 1);
                    continue;
                }
            } else {
                m.isFusing = false;
                m.fuseTimer = 0;
                m.mesh.material.color.setHex(0x4CAF50);
            }
            if (dist > 2 && dist > 0.01) {
                m.mesh.position.x += (dx/dist) * t.speed * delta;
                m.mesh.position.z += (dz/dist) * t.speed * delta;
            }

        } else if (m.type === 'skeleton') {
            if (dist < 20 && dist > 5) {
                m.shootTimer -= delta;
                if (m.shootTimer <= 0) {
                    m.shootTimer = 2 + Math.random() * 2;
                    shootArrow(m.mesh.position.clone(), playerPosition.x, playerPosition.z);
                }
            }
            if (dist > 0.01) {
                if (dist < 8) {
                    m.mesh.position.x -= (dx/dist) * t.speed * delta;
                    m.mesh.position.z -= (dz/dist) * t.speed * delta;
                } else if (dist > 12) {
                    m.mesh.position.x += (dx/dist) * t.speed * delta;
                    m.mesh.position.z += (dz/dist) * t.speed * delta;
                }
            }

        } else if (m.type === 'enderman') {
            const toMonster = new THREE.Vector3(
                m.mesh.position.x - playerPosition.x,
                m.mesh.position.y - playerPosition.y,
                m.mesh.position.z - playerPosition.z
            ).normalize();
            const camDir = new THREE.Vector3(
                Math.sin(playerRotation.yaw),
                Math.tan(playerRotation.pitch),
                Math.cos(playerRotation.yaw)
            ).normalize();
            const dot = camDir.dot(toMonster);

            if (dot > 0.95 && dist < 20) {
                m.isAngry = true;
                m.mesh.material.color.setHex(0x7B1FA2);
            }

            if (m.isAngry) {
                if (dist > 1.0 && dist > 0.01) {
                    m.mesh.position.x += (dx/dist) * t.speed * delta;
                    m.mesh.position.z += (dz/dist) * t.speed * delta;
                }
                m.attackTimer += delta;
                if (dist < 1.5 && m.attackTimer >= 0.8 && gameMode === 'survival') {
                    m.attackTimer = 0;
                    playerHP = Math.max(0, playerHP - t.damage);
                    updateHUD();
                    flashRed();
                    showGamepadToast('🖤 エンダーマンにやられた！ -2❤️');
                }
                m.teleportTimer = (m.teleportTimer || 0) + delta;
                if (m.teleportTimer > 3) {
                    m.teleportTimer = 0;
                    const angle = Math.random() * Math.PI * 2;
                    const tdist = 2 + Math.random() * 3;
                    m.mesh.position.x = playerPosition.x + Math.cos(angle) * tdist;
                    m.mesh.position.z = playerPosition.z + Math.sin(angle) * tdist;
                    m.mesh.position.y = playerPosition.y + 5;
                    showGamepadToast('✨ エンダーマンがテレポートした！');
                }
            } else {
                m.mesh.material.color.setHex(0x111111);
                m.wanderTimer = (m.wanderTimer || 0) + delta;
                if (m.wanderTimer > 2) {
                    m.wanderTimer = 0;
                    m.wanderDX = (Math.random() - 0.5) * 2;
                    m.wanderDZ = (Math.random() - 0.5) * 2;
                }
                m.mesh.position.x += (m.wanderDX || 0) * 1.0 * delta;
                m.mesh.position.z += (m.wanderDZ || 0) * 1.0 * delta;
            }

        } else if (t.hostile) {
            // ゾンビ・スライム・クモなど敵対
            if (dist > 0.8 && dist > 0.01) {
                m.mesh.position.x += (dx/dist) * t.speed * delta;
                m.mesh.position.z += (dz/dist) * t.speed * delta;
            }
            m.attackTimer += delta;
            if (dist < 1.5 && m.attackTimer >= 1.0 && gameMode === 'survival') {
                m.attackTimer = 0;
                playerHP = Math.max(0, playerHP - t.damage);
                updateHUD();
                flashRed();
            }
        } else {
            // 動物：うろうろ歩く
            m.wanderTimer = (m.wanderTimer || 0) + delta;
            if (m.wanderTimer > 3) {
                m.wanderTimer = 0;
                m.wanderDX = (Math.random() - 0.5) * 1.5;
                m.wanderDZ = (Math.random() - 0.5) * 1.5;
            }
            m.mesh.position.x += (m.wanderDX || 0) * t.speed * 0.5 * delta;
            m.mesh.position.z += (m.wanderDZ || 0) * t.speed * 0.5 * delta;
        }

        // 重力と地面の当たり判定
        m.velocityY += GRAVITY * delta;
        m.mesh.position.y += m.velocityY * delta;

        const fx = Math.floor(m.mesh.position.x);
        const fy = Math.floor(m.mesh.position.y - t.size[1]/2);
        const fz = Math.floor(m.mesh.position.z);
        if (world[getKey(fx, fy, fz)]) {
            m.mesh.position.y = fy + 1 + t.size[1]/2;
            m.velocityY = 0;
            m.isOnGround = true;
        } else {
            m.isOnGround = false;
        }

        if (m.type === 'slime') {
            m.jumpTimer -= delta;
            if (m.jumpTimer <= 0 && m.isOnGround) {
                m.velocityY = JUMP_FORCE * 0.6;
                m.jumpTimer = 1 + Math.random() * 2;
            }
        }

        m.mesh.rotation.y += delta * 1.5;
    }
}

// ========================================
// 🏃 プレイヤー移動とカメラ
// ========================================
function movePlayer(delta) {
    const speed = 5.0;

    const forward = new THREE.Vector3(Math.sin(playerRotation.yaw), 0, Math.cos(playerRotation.yaw));
    const right   = new THREE.Vector3(Math.sin(playerRotation.yaw + Math.PI / 2), 0, Math.cos(playerRotation.yaw + Math.PI / 2));

    if (keys.w) { playerPosition.x += forward.x * speed * delta; playerPosition.z += forward.z * speed * delta; }
    if (keys.s) { playerPosition.x -= forward.x * speed * delta; playerPosition.z -= forward.z * speed * delta; }
    if (keys.a) { playerPosition.x -= right.x * speed * delta;   playerPosition.z -= right.z * speed * delta; }
    if (keys.d) { playerPosition.x += right.x * speed * delta;   playerPosition.z += right.z * speed * delta; }

    if (keys[' '] && isOnGround) {
        playerVelocityY = JUMP_FORCE;
        isOnGround = false;
        fallStartY = null;
    }

    playerVelocityY += GRAVITY * delta;
    playerPosition.y += playerVelocityY * delta;

    if (!isOnGround && playerVelocityY < 0 && fallStartY === null) {
        fallStartY = playerPosition.y;
    }

    const footX = Math.floor(playerPosition.x);
    const footY = Math.floor(playerPosition.y - PLAYER_HEIGHT);
    const footZ = Math.floor(playerPosition.z);

    if (world[getKey(footX, footY, footZ)]) {
        if (!isOnGround && fallStartY !== null) {
            const fallDistance = fallStartY - playerPosition.y;
            const SAFE_FALL = 3;
            if (fallDistance > SAFE_FALL && gameMode === 'survival') {
                const damage = Math.floor(fallDistance - SAFE_FALL);
                playerHP = Math.max(0, playerHP - damage);
                updateHUD();
                flashRed();
                showGamepadToast(`💥 落下ダメージ！ -${damage}❤️`);
            }
            fallStartY = null;
        }
        playerPosition.y = footY + 1 + PLAYER_HEIGHT;
        playerVelocityY = 0;
        isOnGround = true;
    } else {
        isOnGround = false;
    }

    // カメラの更新
    camera.position.set(playerPosition.x, playerPosition.y, playerPosition.z);
    const lookX = playerPosition.x + Math.sin(playerRotation.yaw);
    const lookY = playerPosition.y + Math.tan(playerRotation.pitch);
    const lookZ = playerPosition.z + Math.cos(playerRotation.yaw);
    camera.lookAt(lookX, lookY, lookZ);
}

// ========================================
// 🎮 8BitDo Zero 2 ゲームパッド対応
// ========================================
window.addEventListener('gamepadconnected', () => {
    showGamepadToast('🎮 ゲームパッドがつながったよ！');
});
window.addEventListener('gamepaddisconnected', () => {
    showGamepadToast('🎮 ゲームパッドが外れたよ！');
});

function handleGamepad(delta) {
    const gp = navigator.getGamepads()[0];
    if (!gp) return;

    if (gp.buttons[7]?.pressed && gp.buttons[3]?.pressed && !prevGpButtons[3]) {
        setMode('survival');
        showGamepadToast('⚔️ サバイバルモードに切り替えたよ！');
    }
    if (gp.buttons[7]?.pressed && gp.buttons[4]?.pressed && !prevGpButtons[4]) {
        setMode('creative');
        showGamepadToast('🎨 クリエイティブモードに切り替えたよ！');
    }

    const deadzone = 0.15;
    const moveSpeed = 5.0;
    const lookSpeed = 1.5;

    const lookMode = gp.buttons[0]?.pressed; // Bボタンで視点切替
    const axisX = Math.abs(gp.axes[0]) > deadzone ? gp.axes[0] : 0;
    const axisY = Math.abs(gp.axes[1]) > deadzone ? gp.axes[1] : 0;

    if (lookMode) {
        playerRotation.yaw   -= axisX * lookSpeed * delta;
        playerRotation.pitch += axisY * lookSpeed * delta;
        playerRotation.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, playerRotation.pitch));
    } else {
        const forward = new THREE.Vector3(Math.sin(playerRotation.yaw), 0, Math.cos(playerRotation.yaw));
        const right   = new THREE.Vector3(Math.sin(playerRotation.yaw + Math.PI / 2), 0, Math.cos(playerRotation.yaw + Math.PI / 2));
        playerPosition.x += (-forward.x * axisY + right.x * axisX) * moveSpeed * delta;
        playerPosition.z += (-forward.z * axisY + right.z * axisX) * moveSpeed * delta;
    }

    if (gp.buttons[6]?.pressed) playerRotation.yaw += lookSpeed * delta;
    if (gp.buttons[7]?.pressed) playerRotation.yaw -= lookSpeed * delta;

    // Aボタン: ジャンプ
    if (gp.buttons[1]?.pressed && !prevGpButtons[1] && isOnGround) {
        playerVelocityY = JUMP_FORCE;
        isOnGround = false;
    }

    // Xボタン: ブロックを置く
    if (gp.buttons[3]?.pressed && !prevGpButtons[3]) {
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const hits = raycaster.intersectObjects(Object.values(world));
        if (hits.length > 0) {
            const pos = hits[0].object.position.clone().add(hits[0].face.normal);
            const key = getKey(pos.x, pos.y, pos.z);
            if (!world[key]) {
                let color;
                if (gameMode === 'survival') {
                    color = useSelectedSlot();
                    if (color === null) {
                        showGamepadToast('🎒 ブロックがないよ！');
                    } else {
                        world[key] = createBlock(pos.x, pos.y, pos.z, color);
                        scene.add(world[key]);
                    }
                } else {
                    world[key] = createBlock(pos.x, pos.y, pos.z, selectedColor);
                    scene.add(world[key]);
                }
            }
        }
    }

    // Yボタン: 攻撃 / 壊す
    if (gp.buttons[4]?.pressed && !prevGpButtons[4]) {
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const monsterMeshes = monsters.map(m => m.mesh);
        const mHits = raycaster.intersectObjects(monsterMeshes);
        if (mHits.length > 0 && mHits[0].distance < 5) {
            const hitMesh = mHits[0].object;
            const idx = monsters.findIndex(m => m.mesh === hitMesh);
            if (idx !== -1) {
                monsters[idx].hp--;
                monsters[idx].mesh.material.color.setHex(0xFF0000);
                setTimeout(() => {
                    if (monsters[idx]) {
                        monsters[idx].mesh.material.color.setHex(
                            MONSTER_TYPES[monsters[idx].type].color
                        );
                    }
                }, 150);
                if (monsters[idx].hp <= 0) {
                    const pos = monsters[idx].mesh.position;
                    dropMonsterLoot(pos.x, pos.y, pos.z, monsters[idx].type);
                    showGamepadToast(`⚔️ ${MONSTER_TYPES[monsters[idx].type].score} を倒した！`);
                    scene.remove(monsters[idx].mesh);
                    monsters[idx].mesh.geometry.dispose();
                    monsters[idx].mesh.material.dispose();
                    monsters.splice(idx, 1);
                }
            }
        } else {
            const hits = raycaster.intersectObjects(Object.values(world));
            if (hits.length > 0) {
                const b = hits[0].object;
                const color = b.material.color.getHex();
                const key = getKey(b.position.x, b.position.y, b.position.z);
                scene.remove(b);
                b.geometry.dispose();
                b.material.dispose();
                delete world[key];
                if (gameMode === 'survival') {
                    dropItem(b.position.x, b.position.y, b.position.z, color);
                }
            }
        }
    }

    // 十字キー左右でのスロット切替
    if (!lookMode) {
        const dpadX = gp.axes[0] ?? 0;
        if (dpadX > 0.5 && !prevGpButtons['dpadR']) {
            selectedSlot = (selectedSlot + 1) % HOTBAR_SIZE;
            updateHotbarUI();
        }
        if (dpadX < -0.5 && !prevGpButtons['dpadL']) {
            selectedSlot = (selectedSlot - 1 + HOTBAR_SIZE) % HOTBAR_SIZE;
            updateHotbarUI();
        }
    }
    prevGpButtons['dpadR'] = (gp.axes[0] ?? 0) > 0.5;
    prevGpButtons['dpadL'] = (gp.axes[0] ?? 0) < -0.5;

    if (gp.buttons[7]?.pressed && !prevGpButtons[7]) {
        selectNextColor();
    }

    gp.buttons.forEach((btn, i) => { prevGpButtons[i] = btn.pressed; });
}

// ========================================
// 🖱️ マウス & キーボード イベント
// ========================================
const raycaster = new THREE.Raycaster();
const overlay = document.getElementById('clickToPlayOverlay');

function requestLock() {
    renderer.domElement.requestPointerLock();
}

if (overlay) {
    overlay.addEventListener('click', requestLock);
}
renderer.domElement.addEventListener('click', requestLock);

document.addEventListener('pointerlockchange', () => {
    isMouseLocked = (document.pointerLockElement === renderer.domElement);
    if (overlay) {
        overlay.style.display = isMouseLocked ? 'none' : 'flex';
    }
});

document.addEventListener('mousemove', (e) => {
    if (!isMouseLocked) return;
    playerRotation.yaw   -= e.movementX * 0.002;
    playerRotation.pitch -= e.movementY * 0.002;
    playerRotation.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, playerRotation.pitch));
});

renderer.domElement.addEventListener('mousedown', (e) => {
    if (!isMouseLocked) return;
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

    // 左クリック: モンスター攻撃
    if (e.button === 0) {
        const monsterMeshes = monsters.map(m => m.mesh);
        const mHits = raycaster.intersectObjects(monsterMeshes);
        if (mHits.length > 0 && mHits[0].distance < 5) {
            const hitMesh = mHits[0].object;
            const idx = monsters.findIndex(m => m.mesh === hitMesh);
            if (idx !== -1) {
                monsters[idx].hp--;
                monsters[idx].mesh.material.color.setHex(0xFF0000);
                setTimeout(() => {
                    if (monsters[idx]) {
                        monsters[idx].mesh.material.color.setHex(
                            MONSTER_TYPES[monsters[idx].type].color
                        );
                    }
                }, 150);
                if (monsters[idx].hp <= 0) {
                    const pos = monsters[idx].mesh.position;
                    dropMonsterLoot(pos.x, pos.y, pos.z, monsters[idx].type);
                    showGamepadToast(`⚔️ ${MONSTER_TYPES[monsters[idx].type].score} を倒した！`);
                    scene.remove(monsters[idx].mesh);
                    monsters[idx].mesh.geometry.dispose();
                    monsters[idx].mesh.material.dispose();
                    monsters.splice(idx, 1);
                }
                return;
            }
        }
    }

    const intersects = raycaster.intersectObjects(Object.values(world));
    if (intersects.length === 0) return;

    const intersect = intersects[0];
    const block = intersect.object;

    if (e.button === 2) {
        // 右クリック: ブロック破壊
        const key = getKey(block.position.x, block.position.y, block.position.z);
        const color = block.material.color.getHex();
        scene.remove(block);
        block.geometry.dispose();
        block.material.dispose();
        delete world[key];
        if (gameMode === 'survival') {
            dropItem(block.position.x, block.position.y, block.position.z, color);
        }
    } else if (e.button === 0) {
        // 左クリック: ブロック設置
        const pos = block.position.clone().add(intersect.face.normal);
        const key = getKey(pos.x, pos.y, pos.z);
        if (!world[key]) {
            let color;
            if (gameMode === 'survival') {
                color = useSelectedSlot();
                if (color === null) return;
            } else {
                color = selectedColor;
            }
            const newBlock = createBlock(pos.x, pos.y, pos.z, color);
            scene.add(newBlock);
            world[key] = newBlock;
        }
    }
});
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) {
        keys[key] = true;
        e.preventDefault();
    }
    const num = parseInt(e.key);
    if (num >= 1 && num <= HOTBAR_SIZE) {
        selectedSlot = num - 1;
        updateHotbarUI();
    }
});
document.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) keys[key] = false;
});

// カラーパレットボタン
const colorButtons = document.querySelectorAll('.color-button');
colorButtons.forEach((button, i) => {
    button.addEventListener('click', () => {
        colorButtons.forEach(btn => btn.classList.remove('selected'));
        button.classList.add('selected');
        selectedColor = parseInt(button.getAttribute('data-color'));
        colorIndex = i;
    });
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ========================================
// 🚀 初期化 & メインループ
// ========================================
// プレイヤー初期位置の地形調整
const initialGroundY = getHeight(0, 0);
playerPosition.y = initialGroundY + PLAYER_HEIGHT + 2;

// 初期チャンク生成
updateChunks();
updateHotbarUI();

let lastTime = performance.now();

function animate() {
    requestAnimationFrame(animate);

    const now = performance.now();
    const delta = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    updateChunks();
    handleGamepad(delta);
    movePlayer(delta);
    updateDroppedItems(delta);
    updateMonsters(delta);
    updateSurvival(delta);
    updateDayNight(delta);

    renderer.render(scene, camera);
}

animate();

console.log('🧱 マインクラフト風ブロックの世界へようこそ！');

