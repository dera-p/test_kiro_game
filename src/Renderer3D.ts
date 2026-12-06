import * as THREE from 'three';
import type { GameSystemImpl } from './GameSystem';
import type { PlayerImpl } from './Player';
import type { SmallBall } from './SmallBall';

/**
 * 3Dパーティクル（発射炎・煙・着弾・ゲートフラッシュ用）
 */
interface Particle3D {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
}

/**
 * 3Dショックウェーブリング（カード発動・ゲート突入・陣地獲得時の波紋）
 */
interface ShockwaveRing3D {
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    maxScale: number;
}

/**
 * 各プレイヤーの3Dキャノンモデル
 */
interface CannonModel3D {
    root: THREE.Group;
    turret: THREE.Group;
    barrelGroup: THREE.Group;
    barrelMesh: THREE.Mesh;
    shieldMesh: THREE.Mesh;
    disabledRing: THREE.Mesh;
    lastFiredCount: number;
    recoilOffset: number;
    cornerPos: { x: number; y: number };
}

/**
 * 各プレイヤーの3Dパチンコ（ピンボール）装置モデル
 */
interface DeviceModel3D {
    root: THREE.Group;
    smallBallMesh: THREE.Mesh;
    smallBallGlow: THREE.PointLight;
    multGateCanvas: HTMLCanvasElement;
    multGateTexture: THREE.CanvasTexture;
    multGateMesh: THREE.Mesh;
    fireGateMesh: THREE.Mesh;
    spinGateMesh: THREE.Mesh;
    pinMeshes: Array<{ mesh: THREE.Mesh; normX: number; normZ: number; hitAnim: number }>;
    lastMultiplier: string;
    lastBallPos: number;
    lastHorizPos: number;
    boxWidth: number;
    boxLength: number;
}

/**
 * CANNON ROYALE スタイルの3Dレンダラー（強化アニメーション付き）
 */
export class Renderer3D {
    private container: HTMLElement;
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;

    // 50x50 タイル用 InstancedMesh とバウンス状態
    private tileInstancedMesh!: THREE.InstancedMesh;
    private readonly boardSize = 50;
    private lastTileColors: (string | null)[] = new Array(2500).fill(null);
    private tileBounceTimers: Float32Array = new Float32Array(2500);
    private boardInitialized: boolean = false;

    // モデル管理
    private cannonModels: Map<number, CannonModel3D> = new Map();
    private deviceModels: Map<number, DeviceModel3D> = new Map();
    private ballMeshes: THREE.Mesh[] = [];
    private ballTrailMeshes: THREE.Mesh[] = [];
    private particles: Particle3D[] = [];
    private shockwaves: ShockwaveRing3D[] = [];

    // 共通ジオメトリ
    private ballGeometry = new THREE.SphereGeometry(0.42, 16, 16);
    private trailGeometry = new THREE.SphereGeometry(0.24, 8, 8);
    private particleGeometry = new THREE.SphereGeometry(0.22, 8, 8);
    private ringGeometry = new THREE.RingGeometry(0.6, 1.1, 32);

    // 4隅のスクリーン座標投影用アンカー
    private cornerWorldAnchors: THREE.Vector3[] = [
        new THREE.Vector3(-25.5, 2.8, -25.5), // 0: 左上
        new THREE.Vector3(25.5, 2.8, -25.5),  // 1: 右上
        new THREE.Vector3(-25.5, 2.8, 25.5),  // 2: 左下
        new THREE.Vector3(25.5, 2.8, 25.5),   // 3: 右下
    ];

    constructor(container: HTMLElement) {
        this.container = container;
        this.ringGeometry.rotateX(-Math.PI / 2);

        // シーン作成（ダークネイビー空間）
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x070b14);
        this.scene.fog = new THREE.FogExp2(0x070b14, 0.0055);

        // カメラ作成（画像と同じ斜め見下ろし台形パースペクティブ）
        const width = container.clientWidth || 1200;
        const height = container.clientHeight || 800;
        this.camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 300);
        this.camera.position.set(0, 64, 48);
        this.camera.lookAt(0, -1, -1.5);

        // WebGLレンダラー
        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;

        container.innerHTML = '';
        container.appendChild(this.renderer.domElement);

        this.setupLights();
        this.setupBackgroundEnvironment();
        this.setupBoard();

        window.addEventListener('resize', () => this.onResize());
        this.onResize();
    }

    /**
     * ライティング設定
     */
    private setupLights(): void {
        const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
        this.scene.add(ambient);

        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.6);
        hemiLight.position.set(0, 50, 0);
        this.scene.add(hemiLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
        dirLight.position.set(22, 65, 35);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 10;
        dirLight.shadow.camera.far = 150;
        const d = 48;
        dirLight.shadow.camera.left = -d;
        dirLight.shadow.camera.right = d;
        dirLight.shadow.camera.top = d;
        dirLight.shadow.camera.bottom = -d;
        dirLight.shadow.bias = -0.0005;
        this.scene.add(dirLight);
    }

    /**
     * 背景のサイバーグリッド床面を構築
     */
    private setupBackgroundEnvironment(): void {
        const floorGeo = new THREE.PlaneGeometry(300, 300);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0x050811,
            roughness: 0.9,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.5;
        floor.receiveShadow = true;
        this.scene.add(floor);

        const gridHelper = new THREE.GridHelper(240, 60, 0x1e3a5f, 0x112238);
        gridHelper.position.y = -1.45;
        this.scene.add(gridHelper);
    }

    /**
     * 50x50 立体タイルボードと外枠フレームを構築
     */
    private setupBoard(): void {
        const baseGeo = new THREE.BoxGeometry(51.2, 0.8, 51.2);
        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x090d16,
            roughness: 0.8,
            metalness: 0.2
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.y = -0.45;
        baseMesh.receiveShadow = true;
        this.scene.add(baseMesh);

        // ボード外周の立体メタリックベゼル
        const frameGroup = new THREE.Group();
        const frameMat = new THREE.MeshStandardMaterial({
            color: 0x64748b,
            roughness: 0.35,
            metalness: 0.75
        });
        const thickness = 1.3;
        const height = 1.4;
        const outerSpan = 50 + thickness * 2;

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(outerSpan, height, thickness), frameMat);
        topBar.position.set(0, height / 2 - 0.4, -25 - thickness / 2);
        topBar.castShadow = true;
        topBar.receiveShadow = true;
        frameGroup.add(topBar);

        const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(outerSpan, height, thickness), frameMat);
        bottomBar.position.set(0, height / 2 - 0.4, 25 + thickness / 2);
        bottomBar.castShadow = true;
        bottomBar.receiveShadow = true;
        frameGroup.add(bottomBar);

        const leftBar = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, 50), frameMat);
        leftBar.position.set(-25 - thickness / 2, height / 2 - 0.4, 0);
        leftBar.castShadow = true;
        leftBar.receiveShadow = true;
        frameGroup.add(leftBar);

        const rightBar = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, 50), frameMat);
        rightBar.position.set(25 + thickness / 2, height / 2 - 0.4, 0);
        rightBar.castShadow = true;
        rightBar.receiveShadow = true;
        frameGroup.add(rightBar);

        const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(outerSpan + 0.1, height + 0.05, outerSpan + 0.1));
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 });
        const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
        edgeLines.position.y = height / 2 - 0.4;
        frameGroup.add(edgeLines);

        this.scene.add(frameGroup);

        // 50x50 タイル InstancedMesh
        const tileGeo = new THREE.BoxGeometry(0.88, 0.42, 0.88);
        const tileMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.32,
            metalness: 0.15
        });

        const count = this.boardSize * this.boardSize;
        this.tileInstancedMesh = new THREE.InstancedMesh(tileGeo, tileMat, count);
        this.tileInstancedMesh.receiveShadow = true;

        const dummy = new THREE.Object3D();
        const defaultColor = new THREE.Color(0x1e293b);

        let idx = 0;
        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                const wx = x - 24.5;
                const wz = y - 24.5;
                dummy.position.set(wx, 0, wz);
                dummy.updateMatrix();
                this.tileInstancedMesh.setMatrixAt(idx, dummy.matrix);
                this.tileInstancedMesh.setColorAt(idx, defaultColor);
                idx++;
            }
        }
        this.tileInstancedMesh.instanceMatrix.needsUpdate = true;
        if (this.tileInstancedMesh.instanceColor) {
            this.tileInstancedMesh.instanceColor.needsUpdate = true;
        }
        this.scene.add(this.tileInstancedMesh);
    }

    /**
     * ゲーム開始時にプレイヤーごとの3Dキャノンと3Dパチンコ装置を初期化
     */
    public initPlayers(players: PlayerImpl[]): void {
        this.cannonModels.forEach(m => this.scene.remove(m.root));
        this.cannonModels.clear();

        this.deviceModels.forEach(d => this.scene.remove(d.root));
        this.deviceModels.clear();

        this.ballMeshes.forEach(b => this.scene.remove(b));
        this.ballMeshes = [];
        this.ballTrailMeshes.forEach(t => this.scene.remove(t));
        this.ballTrailMeshes = [];

        this.shockwaves.forEach(s => this.scene.remove(s.mesh));
        this.shockwaves = [];

        this.lastTileColors.fill(null);
        this.tileBounceTimers.fill(0);
        this.boardInitialized = false;

        players.forEach(player => {
            const cannonModel = this.createCannonModel(player);
            this.scene.add(cannonModel.root);
            this.cannonModels.set(player.id, cannonModel);

            const deviceModel = this.createDeviceModel(player);
            this.scene.add(deviceModel.root);
            this.deviceModels.set(player.id, deviceModel);
        });
    }

    /**
     * カード発動時などにキャノン位置へ3Dショックウェーブを発生させる
     */
    public triggerPlayerShockwave(playerId: number, colorHex: string): void {
        const cModel = this.cannonModels.get(playerId);
        if (!cModel) return;
        this.spawnShockwave(cModel.root.position.x, 0.5, cModel.root.position.z, colorHex, 14);
        this.spawnBurstParticles(cModel.root.position.x, 1.8, cModel.root.position.z, colorHex, 14);
    }

    /**
     * クロス（スピア）発動時に盤面中央と十字4方向へ3D衝撃波とパーティクルを発生させる
     */
    public triggerCrossSpearEffect(colorHex: string): void {
        const points = [
            { x: 0, y: 0.8, z: 0, scale: 20, particles: 20 },
            { x: -15, y: 0.6, z: 0, scale: 12, particles: 10 },
            { x: 15, y: 0.6, z: 0, scale: 12, particles: 10 },
            { x: 0, y: 0.6, z: -15, scale: 12, particles: 10 },
            { x: 0, y: 0.6, z: 15, scale: 12, particles: 10 },
        ];
        for (const pt of points) {
            this.spawnShockwave(pt.x, pt.y, pt.z, colorHex, pt.scale);
            this.spawnBurstParticles(pt.x, pt.y + 0.6, pt.z, colorHex, pt.particles);
        }
    }

    /**
     * 3Dショックウェーブリングを生成
     */
    private spawnShockwave(x: number, y: number, z: number, colorStr: string, maxScale: number = 8): void {
        const mat = new THREE.MeshBasicMaterial({
            color: colorStr,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(this.ringGeometry, mat);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);

        this.shockwaves.push({
            mesh,
            life: 0.55,
            maxLife: 0.55,
            maxScale
        });
    }

    /**
     * 3Dバーストパーティクルを生成（着弾・ピンヒット・ゲート進入時）
     */
    private spawnBurstParticles(x: number, y: number, z: number, colorStr: string, count: number = 6): void {
        if (this.particles.length > 90) return;

        for (let i = 0; i < count; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: i % 2 === 0 ? 0xffffff : colorStr,
                transparent: true,
                opacity: 0.95
            });
            const mesh = new THREE.Mesh(this.particleGeometry, mat);
            mesh.position.set(x, y, z);
            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 8;
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * speed,
                vy: 3 + Math.random() * 6,
                vz: Math.sin(angle) * speed,
                life: 0.35,
                maxLife: 0.35
            });
        }
    }

    /**
     * 車輪付きの立体3Dキャノンモデルを作成
     */
    private createCannonModel(player: PlayerImpl): CannonModel3D {
        const root = new THREE.Group();
        const wx = player.cannon.position.x - 24.5;
        const wz = player.cannon.position.y - 24.5;
        root.position.set(wx, 0.3, wz);

        const pColor = new THREE.Color(player.color);

        const baseGeo = new THREE.CylinderGeometry(2.1, 2.4, 0.5, 24);
        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x334155,
            roughness: 0.4,
            metalness: 0.7
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.y = 0.25;
        baseMesh.castShadow = true;
        root.add(baseMesh);

        const turret = new THREE.Group();
        turret.position.y = 1.25;
        root.add(turret);

        const barrelGroup = new THREE.Group();
        turret.add(barrelGroup);

        const cannonMat = new THREE.MeshStandardMaterial({
            color: pColor,
            roughness: 0.25,
            metalness: 0.3,
            emissive: pColor.clone().multiplyScalar(0.12)
        });

        const breechGeo = new THREE.SphereGeometry(1.35, 20, 20);
        const breechMesh = new THREE.Mesh(breechGeo, cannonMat);
        breechMesh.position.set(-0.5, 0.2, 0);
        breechMesh.castShadow = true;
        barrelGroup.add(breechMesh);

        const barrelGeo = new THREE.CylinderGeometry(0.95, 1.32, 3.6, 24);
        barrelGeo.rotateZ(-Math.PI / 2);
        const barrelMesh = new THREE.Mesh(barrelGeo, cannonMat);
        barrelMesh.position.set(1.2, 0.28, 0);
        barrelMesh.castShadow = true;
        barrelGroup.add(barrelMesh);

        const muzzleRingGeo = new THREE.TorusGeometry(0.98, 0.22, 12, 24);
        muzzleRingGeo.rotateY(Math.PI / 2);
        const muzzleRing = new THREE.Mesh(muzzleRingGeo, cannonMat);
        muzzleRing.position.set(3.0, 0.28, 0);
        muzzleRing.castShadow = true;
        barrelGroup.add(muzzleRing);

        const holeGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.3, 16);
        holeGeo.rotateZ(-Math.PI / 2);
        const holeMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
        const holeMesh = new THREE.Mesh(holeGeo, holeMat);
        holeMesh.position.set(2.95, 0.28, 0);
        barrelGroup.add(holeMesh);

        const wheelGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.45, 20);
        wheelGeo.rotateX(Math.PI / 2);
        const wheelMat = new THREE.MeshStandardMaterial({
            color: 0x6d4c41,
            roughness: 0.65,
            metalness: 0.2
        });
        const rimMat = new THREE.MeshStandardMaterial({
            color: 0x3e2723,
            roughness: 0.5,
            metalness: 0.5
        });

        [-1.35, 1.35].forEach(zOffset => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            wheel.position.set(-0.1, -0.1, zOffset);
            wheel.castShadow = true;
            turret.add(wheel);

            const hub = new THREE.Mesh(
                new THREE.CylinderGeometry(0.45, 0.45, 0.55, 12).rotateX(Math.PI / 2),
                rimMat
            );
            hub.position.set(-0.1, -0.1, zOffset);
            turret.add(hub);
        });

        const shieldGeo = new THREE.SphereGeometry(3.2, 24, 24);
        const shieldMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.35,
            emissive: 0x0284c7,
            emissiveIntensity: 0.6
        });
        const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
        shieldMesh.position.y = 1.2;
        shieldMesh.visible = false;
        root.add(shieldMesh);

        const disabledGeo = new THREE.TorusGeometry(2.6, 0.18, 12, 32);
        disabledGeo.rotateX(Math.PI / 2);
        const disabledMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const disabledRing = new THREE.Mesh(disabledGeo, disabledMat);
        disabledRing.position.y = 2.8;
        disabledRing.visible = false;
        root.add(disabledRing);

        return {
            root,
            turret,
            barrelGroup,
            barrelMesh,
            shieldMesh,
            disabledRing,
            lastFiredCount: player.firedBallCount,
            recoilOffset: 0,
            cornerPos: { x: player.cannon.position.x, y: player.cannon.position.y }
        };
    }

    /**
     * 左右のネオン枠付き立体パチンコ（ピンボール）装置を作成
     */
    private createDeviceModel(player: PlayerImpl): DeviceModel3D {
        const root = new THREE.Group();
        const pColor = new THREE.Color(player.color);

        const isLeft = player.cannon.position.x === 0;
        const isTop = player.cannon.position.y === 0;

        const posX = isLeft ? -33.5 : 33.5;
        const posZ = isTop ? -12.5 : 12.5;

        root.position.set(posX, 0.5, posZ);
        root.rotation.z = isLeft ? -0.12 : 0.12;
        root.rotation.x = 0.08;

        const boxWidth = 10.5;
        const boxLength = 22.5;

        const backGeo = new THREE.BoxGeometry(boxWidth, 0.5, boxLength);
        const backMat = new THREE.MeshStandardMaterial({
            color: 0x131b2e,
            roughness: 0.7,
            metalness: 0.2
        });
        const backMesh = new THREE.Mesh(backGeo, backMat);
        backMesh.receiveShadow = true;
        root.add(backMesh);

        const wallMat = new THREE.MeshStandardMaterial({
            color: pColor,
            roughness: 0.25,
            metalness: 0.4,
            emissive: pColor.clone().multiplyScalar(0.35)
        });
        const wallHeight = 1.3;
        const wallThick = 0.55;

        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallHeight, boxLength + wallThick), wallMat);
        leftWall.position.set(-boxWidth / 2 - wallThick / 2, wallHeight / 2, 0);
        root.add(leftWall);

        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallHeight, boxLength + wallThick), wallMat);
        rightWall.position.set(boxWidth / 2 + wallThick / 2, wallHeight / 2, 0);
        root.add(rightWall);

        const topWall = new THREE.Mesh(new THREE.BoxGeometry(boxWidth + wallThick * 2, wallHeight, wallThick), wallMat);
        topWall.position.set(0, wallHeight / 2, -boxLength / 2 - wallThick / 2);
        root.add(topWall);

        const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(boxWidth + wallThick * 2, wallHeight, wallThick), wallMat);
        bottomWall.position.set(0, wallHeight / 2, boxLength / 2 + wallThick / 2);
        root.add(bottomWall);

        // 障害物ピン（玉が当たると光って弾むように個別マテリアル化）
        const pinGeo = new THREE.CylinderGeometry(0.26, 0.26, 1.05, 12);
        const pinRows = [
            { row: 0.15, positions: [0.2, 0.4, 0.6, 0.8] },
            { row: 0.30, positions: [0.3, 0.5, 0.7] },
            { row: 0.45, positions: [0.2, 0.4, 0.6, 0.8] },
            { row: 0.60, positions: [0.3, 0.5, 0.7] }
        ];

        const pinMeshes: Array<{ mesh: THREE.Mesh; normX: number; normZ: number; hitAnim: number }> = [];

        for (const pr of pinRows) {
            const lz = -boxLength / 2 + boxLength * pr.row;
            for (const xp of pr.positions) {
                const lx = -boxWidth / 2 + boxWidth * xp;
                const pinMat = new THREE.MeshStandardMaterial({
                    color: 0xe2e8f0,
                    roughness: 0.2,
                    metalness: 0.85,
                    emissive: 0x000000
                });
                const pin = new THREE.Mesh(pinGeo, pinMat);
                pin.position.set(lx, 0.55, lz);
                pin.castShadow = true;
                root.add(pin);
                pinMeshes.push({ mesh: pin, normX: xp, normZ: pr.row, hitAnim: 0 });
            }
        }

        // 下部3つのゲート
        const gateZ = boxLength * 0.38;
        const gateW = boxWidth / 3 - 0.25;
        const gateH = 3.2;

        // 1. 倍率ゲート
        const multGateCanvas = document.createElement('canvas');
        multGateCanvas.width = 128;
        multGateCanvas.height = 128;
        const multGateTexture = new THREE.CanvasTexture(multGateCanvas);
        this.drawGateTexture(multGateCanvas, 'x2', '#22c55e');

        const multGateMesh = new THREE.Mesh(
            new THREE.BoxGeometry(gateW, 0.55, gateH),
            new THREE.MeshBasicMaterial({ map: multGateTexture })
        );
        multGateMesh.position.set(-boxWidth / 3, 0.32, gateZ);
        root.add(multGateMesh);

        // 2. FIRE（打つ）ゲート
        const fireCanvas = document.createElement('canvas');
        fireCanvas.width = 128;
        fireCanvas.height = 128;
        this.drawGateTexture(fireCanvas, 'FIRE', '#f59e0b', '打つ');
        const fireTex = new THREE.CanvasTexture(fireCanvas);
        const fireGateMesh = new THREE.Mesh(
            new THREE.BoxGeometry(gateW, 0.55, gateH),
            new THREE.MeshBasicMaterial({ map: fireTex })
        );
        fireGateMesh.position.set(0, 0.32, gateZ);
        root.add(fireGateMesh);

        // 3. R（スピン）ゲート
        const spinCanvas = document.createElement('canvas');
        spinCanvas.width = 128;
        spinCanvas.height = 128;
        this.drawGateTexture(spinCanvas, 'R', '#3b82f6', 'SPIN');
        const spinTex = new THREE.CanvasTexture(spinCanvas);
        const spinGateMesh = new THREE.Mesh(
            new THREE.BoxGeometry(gateW, 0.55, gateH),
            new THREE.MeshBasicMaterial({ map: spinTex })
        );
        spinGateMesh.position.set(boxWidth / 3, 0.32, gateZ);
        root.add(spinGateMesh);

        // 落下するSmallBall
        const sbGeo = new THREE.SphereGeometry(0.68, 20, 20);
        const sbMat = new THREE.MeshStandardMaterial({
            color: pColor,
            roughness: 0.15,
            metalness: 0.3,
            emissive: pColor,
            emissiveIntensity: 0.75
        });
        const smallBallMesh = new THREE.Mesh(sbGeo, sbMat);
        smallBallMesh.position.set(0, 0.85, -boxLength / 2);
        smallBallMesh.castShadow = true;
        root.add(smallBallMesh);

        const smallBallGlow = new THREE.PointLight(pColor, 2.5, 9);
        smallBallMesh.add(smallBallGlow);

        return {
            root,
            smallBallMesh,
            smallBallGlow,
            multGateCanvas,
            multGateTexture,
            multGateMesh,
            fireGateMesh,
            spinGateMesh,
            pinMeshes,
            lastMultiplier: 'x2',
            lastBallPos: 0,
            lastHorizPos: 0.5,
            boxWidth,
            boxLength
        };
    }

    /**
     * パチンコ下部ゲートのラベルテクスチャを描画
     */
    private drawGateTexture(canvas: HTMLCanvasElement, mainText: string, bgColor: string, subText?: string): void {
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (subText) {
            ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
            ctx.fillText(mainText, canvas.width / 2, canvas.height * 0.4);
            ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
            ctx.fillText(subText, canvas.width / 2, canvas.height * 0.75);
        } else {
            ctx.font = '900 56px "Segoe UI", Arial, sans-serif';
            ctx.fillText(mainText, canvas.width / 2, canvas.height / 2);
        }
    }

    /**
     * 毎フレームの3Dシーン更新とアニメーション描画
     */
    public render(gameSystem: GameSystemImpl, deltaTime: number = 0.016): void {
        const board = gameSystem.getBoard();
        const players = gameSystem.getPlayers();
        const balls = gameSystem.getBalls();

        // 1. 50x50 タイルの色更新 & 塗り替え時の立体ポップバウンスアニメーション
        const tempColor = new THREE.Color();
        const emptyColor = new THREE.Color(0x162032);
        const dummy = new THREE.Object3D();
        let matrixUpdated = false;
        let idx = 0;

        for (let y = 0; y < this.boardSize; y++) {
            for (let x = 0; x < this.boardSize; x++) {
                const tile = board.getTile(x, y);
                const prevColor = this.lastTileColors[idx];

                // タイルが新しく塗られた瞬間を検知
                if (this.boardInitialized && tile.color !== prevColor && tile.color !== null) {
                    this.tileBounceTimers[idx] = 0.32; // 0.32秒間バウンス
                    const wx = x - 24.5;
                    const wz = y - 24.5;
                    this.spawnBurstParticles(wx, 0.5, wz, tile.color, 3);
                }
                this.lastTileColors[idx] = tile.color;

                // バウンスアニメーション更新
                if (this.tileBounceTimers[idx] > 0) {
                    this.tileBounceTimers[idx] = Math.max(0, this.tileBounceTimers[idx] - deltaTime);
                    const progress = 1 - (this.tileBounceTimers[idx] / 0.32);
                    const bounce = Math.sin(progress * Math.PI);
                    const wx = x - 24.5;
                    const wz = y - 24.5;
                    dummy.position.set(wx, bounce * 0.55, wz);
                    dummy.scale.set(1 + bounce * 0.15, 1 + bounce * 1.3, 1 + bounce * 0.15);
                    dummy.updateMatrix();
                    this.tileInstancedMesh.setMatrixAt(idx, dummy.matrix);
                    matrixUpdated = true;
                }

                // タイルの色設定
                if (tile.color) {
                    tempColor.set(tile.color);
                    const owner = players.find(p => p.color === tile.color);
                    if (owner && owner.barrierTimeRemaining > 0) {
                        const pulse = 0.25 + 0.15 * Math.sin(performance.now() * 0.008);
                        tempColor.lerp(new THREE.Color(0xffffff), pulse);
                    }
                    // バウンス中は少し白く輝かせる
                    if (this.tileBounceTimers[idx] > 0.15) {
                        tempColor.lerp(new THREE.Color(0xffffff), 0.45);
                    }
                    this.tileInstancedMesh.setColorAt(idx, tempColor);
                } else {
                    this.tileInstancedMesh.setColorAt(idx, emptyColor);
                }
                idx++;
            }
        }
        this.boardInitialized = true;

        if (matrixUpdated) {
            this.tileInstancedMesh.instanceMatrix.needsUpdate = true;
        }
        if (this.tileInstancedMesh.instanceColor) {
            this.tileInstancedMesh.instanceColor.needsUpdate = true;
        }

        // 2. 各プレイヤーの3Dキャノンと3Dパチンコ装置のアニメーション更新
        players.forEach(player => {
            const cModel = this.cannonModels.get(player.id);
            if (cModel) {
                cModel.turret.rotation.y = -player.cannon.angle;

                if (player.firedBallCount > cModel.lastFiredCount) {
                    cModel.lastFiredCount = player.firedBallCount;
                    cModel.recoilOffset = 0.7;
                    this.spawnMuzzleParticles(cModel, player.cannon.angle, player.color);
                }

                if (cModel.recoilOffset > 0) {
                    cModel.recoilOffset = Math.max(0, cModel.recoilOffset - deltaTime * 6);
                }
                cModel.barrelGroup.position.x = -cModel.recoilOffset;

                cModel.shieldMesh.visible = player.barrierTimeRemaining > 0 && !player.isEliminated;
                if (cModel.shieldMesh.visible) {
                    cModel.shieldMesh.rotation.y += deltaTime * 1.5;
                }

                cModel.disabledRing.visible = player.disabledTimeRemaining > 0 && !player.isEliminated;
                if (cModel.disabledRing.visible) {
                    cModel.disabledRing.scale.setScalar(1 + 0.12 * Math.sin(performance.now() * 0.015));
                }

                const mat = cModel.barrelMesh.material as THREE.MeshStandardMaterial;
                if (player.isEliminated) {
                    mat.color.setHex(0x334155);
                    mat.emissive.setHex(0x000000);
                }
            }

            // パチンコ装置の更新（ピン発光＆ゲート突入ショックウェーブ）
            const dModel = this.deviceModels.get(player.id);
            if (dModel) {
                const sb = player.device.smallBall as SmallBall;
                const hPos = sb.horizontalPosition ?? 0.5;
                const vPos = sb.position;

                // 玉がピンに衝突した瞬間 → 該当ピンを光らせて弾ませる（物理演算連動）
                if (sb.lastCollision && sb.lastCollision.timestamp !== (dModel as any).lastCollisionTime) {
                    (dModel as any).lastCollisionTime = sb.lastCollision.timestamp;
                    let bestPin: any = null;
                    let minDist = 999;
                    for (const pm of dModel.pinMeshes) {
                        const d = Math.hypot(pm.normX - sb.lastCollision.pinX, pm.normZ - sb.lastCollision.pinY);
                        if (d < minDist) {
                            minDist = d;
                            bestPin = pm;
                        }
                    }
                    if (bestPin && minDist < 0.08) {
                        bestPin.hitAnim = sb.lastCollision.strength || 1.0;
                    }
                }

                // 玉が下部ゲートに到達して上部にリセットされた瞬間 → ゲートをジャンプさせ光の波紋を出す
                if (dModel.lastBallPos > 0.65 && vPos < 0.2) {
                    let targetGate = dModel.multGateMesh;
                    let gateColor = '#22c55e';
                    if (dModel.lastHorizPos >= 0.66) {
                        targetGate = dModel.spinGateMesh;
                        gateColor = '#3b82f6';
                    } else if (dModel.lastHorizPos >= 0.33) {
                        targetGate = dModel.fireGateMesh;
                        gateColor = '#f59e0b';
                    }
                    targetGate.scale.set(1.25, 2.2, 1.25);

                    const worldGatePos = new THREE.Vector3();
                    targetGate.getWorldPosition(worldGatePos);
                    this.spawnShockwave(worldGatePos.x, worldGatePos.y + 0.4, worldGatePos.z, gateColor, 6.5);
                    this.spawnBurstParticles(worldGatePos.x, worldGatePos.y + 0.6, worldGatePos.z, gateColor, 8);
                }

                dModel.lastBallPos = vPos;
                dModel.lastHorizPos = hPos;

                // ピンの発光・スケール減衰
                for (const pm of dModel.pinMeshes) {
                    if (pm.hitAnim > 0) {
                        pm.hitAnim = Math.max(0, pm.hitAnim - deltaTime * 3.5);
                        const s = 1 + pm.hitAnim * 0.85;
                        pm.mesh.scale.set(s, 1 + pm.hitAnim * 0.4, s);
                        const mat = pm.mesh.material as THREE.MeshStandardMaterial;
                        mat.emissive.set(player.color).multiplyScalar(pm.hitAnim * 1.5);
                    }
                }

                // ゲートのスケール減衰復元
                [dModel.multGateMesh, dModel.fireGateMesh, dModel.spinGateMesh].forEach(gm => {
                    gm.scale.lerp(new THREE.Vector3(1, 1, 1), deltaTime * 8);
                });

                const lx = -dModel.boxWidth / 2 + dModel.boxWidth * hPos;
                const lz = -dModel.boxLength / 2 + dModel.boxLength * vPos;
                dModel.smallBallMesh.position.set(lx, 0.85, lz);

                if (player.device.multiplierArea !== dModel.lastMultiplier) {
                    dModel.lastMultiplier = player.device.multiplierArea;
                    const bgColor = dModel.lastMultiplier === 'x4' ? '#ec4899' : dModel.lastMultiplier === 'x3' ? '#8b5cf6' : '#22c55e';
                    this.drawGateTexture(dModel.multGateCanvas, dModel.lastMultiplier, bgColor);
                    dModel.multGateTexture.needsUpdate = true;
                }
            }
        });

        // 3. 飛翔する弾丸（Balls）の更新
        while (this.ballMeshes.length < balls.length) {
            const mesh = new THREE.Mesh(
                this.ballGeometry,
                new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.3 })
            );
            mesh.castShadow = true;
            this.scene.add(mesh);
            this.ballMeshes.push(mesh);

            const trail = new THREE.Mesh(
                this.trailGeometry,
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45 })
            );
            this.scene.add(trail);
            this.ballTrailMeshes.push(trail);
        }

        for (let i = 0; i < this.ballMeshes.length; i++) {
            const mesh = this.ballMeshes[i];
            const trail = this.ballTrailMeshes[i];
            if (i < balls.length) {
                const b = balls[i];
                const owner = players.find(p => p.id === b.playerId);
                const colorStr = owner ? owner.color : '#ffffff';

                mesh.visible = true;
                const wx = b.position.x - 24.5;
                const wz = b.position.y - 24.5;
                mesh.position.set(wx, 0.65, wz);

                const mat = mesh.material as THREE.MeshStandardMaterial;
                mat.color.set(colorStr);
                mat.emissive.set(colorStr).multiplyScalar(0.35);

                trail.visible = true;
                const speed = Math.hypot(b.velocity.x, b.velocity.y) || 1;
                trail.position.set(
                    wx - (b.velocity.x / speed) * 0.65,
                    0.58,
                    wz - (b.velocity.y / speed) * 0.65
                );
                (trail.material as THREE.MeshBasicMaterial).color.set(colorStr);
            } else {
                mesh.visible = false;
                trail.visible = false;
            }
        }

        // 4. パーティクルの更新
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= deltaTime;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                (p.mesh.material as THREE.Material).dispose();
                this.particles.splice(i, 1);
                continue;
            }
            p.mesh.position.x += p.vx * deltaTime;
            p.mesh.position.y += p.vy * deltaTime;
            p.mesh.position.z += p.vz * deltaTime;
            const ratio = p.life / p.maxLife;
            p.mesh.scale.setScalar(ratio * 1.4);
            (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
        }

        // 5. ショックウェーブリングの更新
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.life -= deltaTime;
            if (sw.life <= 0) {
                this.scene.remove(sw.mesh);
                (sw.mesh.material as THREE.Material).dispose();
                this.shockwaves.splice(i, 1);
                continue;
            }
            const progress = 1 - sw.life / sw.maxLife;
            const scale = 1 + progress * sw.maxScale;
            sw.mesh.scale.setScalar(scale);
            (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.85;
        }

        this.renderer.render(this.scene, this.camera);
    }

    /**
     * キャノン発射時のマズルフラッシュ・煙パーティクルを生成
     */
    private spawnMuzzleParticles(cModel: CannonModel3D, angle: number, color: string): void {
        if (this.particles.length > 75) return;

        const muzzleX = cModel.root.position.x + Math.cos(angle) * 3.2;
        const muzzleZ = cModel.root.position.z + Math.sin(angle) * 3.2;
        const muzzleY = 1.6;

        for (let i = 0; i < 3; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: i === 0 ? 0xfef08a : color,
                transparent: true,
                opacity: 0.9
            });
            const mesh = new THREE.Mesh(this.particleGeometry, mat);
            mesh.position.set(muzzleX, muzzleY, muzzleZ);
            this.scene.add(mesh);

            const spread = (Math.random() - 0.5) * 0.6;
            const speed = 6 + Math.random() * 6;
            this.particles.push({
                mesh,
                vx: Math.cos(angle + spread) * speed,
                vy: 2 + Math.random() * 3,
                vz: Math.sin(angle + spread) * speed,
                life: 0.22,
                maxLife: 0.22
            });
        }
    }

    public getCornerScreenPositions(): Array<{ x: number; y: number }> {
        const width = this.container.clientWidth || 1200;
        const height = this.container.clientHeight || 800;

        return this.cornerWorldAnchors.map(anchor => {
            const v = anchor.clone().project(this.camera);
            return {
                x: (v.x * 0.5 + 0.5) * width,
                y: (-v.y * 0.5 + 0.5) * height
            };
        });
    }

    public onResize(): void {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = width / height;
        // アスペクト比に応じて盤面と左右パチンコ台が常に美しく収まるようFOVを自動調整
        const targetAspect = 1.75;
        if (this.camera.aspect < targetAspect) {
            this.camera.fov = 40 * (targetAspect / this.camera.aspect);
        } else {
            this.camera.fov = 40;
        }
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }
}
