// ブロックの世界ゲーム 🧱

// キャンバスを取得
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ゲームの設定
const GRID_SIZE = 40; // 1つのブロックの大きさ
const COLS = Math.floor(canvas.width / GRID_SIZE); // 横に何個
const ROWS = Math.floor(canvas.height / GRID_SIZE); // 縦に何個

// ブロックの世界（2次元配列）
// null = 空気（何もない）
// 色 = ブロックがある
const world = [];

// 世界を初期化（最初から地面と草がある）
for (let y = 0; y < ROWS; y++) {
    world[y] = [];
    for (let x = 0; x < COLS; x++) {
        // 下の方は地面にする
        if (y >= ROWS - 3) {
            // 一番下は土（茶色）
            world[y][x] = '#8B4513';
        } else if (y === ROWS - 4) {
            // その上は草（緑）
            world[y][x] = '#228B22';
        } else {
            // 上の方は空気（何もない）
            world[y][x] = null;
        }
    }
}

// ランダムに木を生やす
for (let i = 0; i < 3; i++) {
    const treeX = Math.floor(Math.random() * (COLS - 2)) + 1;
    const treeY = ROWS - 5;
    
    // 木の幹（茶色）
    world[treeY][treeX] = '#8B4513';
    world[treeY - 1][treeX] = '#8B4513';
    
    // 木の葉（緑）
    if (treeY - 2 >= 0) {
        world[treeY - 2][treeX] = '#228B22';
        if (treeX - 1 >= 0) world[treeY - 2][treeX - 1] = '#228B22';
        if (treeX + 1 < COLS) world[treeY - 2][treeX + 1] = '#228B22';
    }
}

// 選ばれている色
let selectedColor = '#8B4513'; // 最初は茶色

// 色ボタンのイベント
const colorButtons = document.querySelectorAll('.color-button');
colorButtons.forEach(button => {
    button.addEventListener('click', () => {
        // 全部のボタンから「選ばれている」を外す
        colorButtons.forEach(btn => btn.classList.remove('selected'));
        
        // クリックされたボタンを「選ばれている」にする
        button.classList.add('selected');
        
        // 色を変える
        selectedColor = button.getAttribute('data-color');
    });
});

// キャンバスをクリックしたとき
canvas.addEventListener('click', (e) => {
    // クリックした場所を取得
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // どのマスをクリックしたか計算
    const gridX = Math.floor(mouseX / GRID_SIZE);
    const gridY = Math.floor(mouseY / GRID_SIZE);
    
    // 範囲チェック
    if (gridX >= 0 && gridX < COLS && gridY >= 0 && gridY < ROWS) {
        // そこにブロックがあるか？
        if (world[gridY][gridX] === null) {
            // 空気なら、ブロックを置く
            world[gridY][gridX] = selectedColor;
        } else {
            // ブロックがあるなら、壊す（空気にする）
            world[gridY][gridX] = null;
        }
        
        // 画面を更新
        draw();
    }
});

// 画面を描く関数
function draw() {
    // 背景を白にする
    ctx.fillStyle = '#E0F7FA';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // グリッド線を描く
    ctx.strokeStyle = '#CCCCCC';
    ctx.lineWidth = 1;
    
    // 縦線
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * GRID_SIZE, 0);
        ctx.lineTo(x * GRID_SIZE, canvas.height);
        ctx.stroke();
    }
    
    // 横線
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * GRID_SIZE);
        ctx.lineTo(canvas.width, y * GRID_SIZE);
        ctx.stroke();
    }
    
    // ブロックを描く
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            const block = world[y][x];
            
            // ブロックがあるなら描く
            if (block !== null) {
                // ブロックの色
                ctx.fillStyle = block;
                ctx.fillRect(
                    x * GRID_SIZE + 2,
                    y * GRID_SIZE + 2,
                    GRID_SIZE - 4,
                    GRID_SIZE - 4
                );
                
                // ブロックの影（立体的に見せる）
                ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                ctx.fillRect(
                    x * GRID_SIZE + 2,
                    y * GRID_SIZE + GRID_SIZE - 8,
                    GRID_SIZE - 4,
                    6
                );
            }
        }
    }
}

// 最初の画面を描く
draw();

console.log('🧱 ブロックの世界へようこそ！');
console.log('クリックでブロックを置いたり壊したりできるよ！');
