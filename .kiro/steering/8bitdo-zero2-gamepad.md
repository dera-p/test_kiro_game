# 8BitDo Zero 2 ゲームパッド対応

このプロジェクトでは 8BitDo Zero 2 ゲームパッドを使います。
新しいゲームを作るときは、かならずゲームパッド対応のコードを追加してください。

## 確認済みのボタン番号

| ボタン | 番号 | 種類 |
|--------|------|------|
| B | 0 | ボタン |
| A | 1 | ボタン |
| X | 3 | ボタン |
| Y | 4 | ボタン |
| L1 | 6 | ボタン |
| R1 | 7 | ボタン |
| Select | 8 | ボタン |
| Start | 9 | ボタン |
| 十字キー上 | 12 | ボタン |
| 十字キー下 | 13 | ボタン |
| 十字キー左右 | 軸0 | 軸（左=-1.00, 右=1.00） |
| 左スティック左右 | 軸0 | 軸（左=-1.00, 右=1.00） |
| 左スティック上下 | 軸1 | 軸（上=-1.00, 下=1.00） |

※ 十字キーの上下はボタン12・13、左右は軸0として認識されます。
※ 左スティックと十字キーは同じ軸を共有しています。

## 新しいゲームを作るときのルール

### 1. かならず追加するコード

ゲームのメインファイル（main.ts や main.js）に以下を追加してください。

```typescript
// ゲームパッドが接続されたとき
window.addEventListener('gamepadconnected', (e: GamepadEvent) => {
    showGamepadToast('🎮 ゲームパッドがつながったよ！');
});

window.addEventListener('gamepaddisconnected', () => {
    showGamepadToast('🎮 ゲームパッドが外れたよ！');
});

// 画面にメッセージをポコっと出す関数
function showGamepadToast(msg: string) {
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = [
        'position:fixed', 'bottom:30px', 'left:50%', 'transform:translateX(-50%)',
        'background:rgba(0,0,0,0.75)', 'color:white', 'padding:10px 24px',
        'border-radius:12px', 'font-size:18px', 'z-index:9999', 'pointer-events:none'
    ].join(';');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}

// 前のフレームでボタンが押されていたか記録する箱
const prevGamepadButtons: Record<number, boolean> = {};

// ゲームパッドを読み取る関数（ゲームループの中で毎フレーム呼ぶ）
function handleGamepad() {
    const gamepads = navigator.getGamepads();
    const gp = gamepads[0];
    if (!gp) return;

    // ここにゲームごとのボタン処理を書く
    // 例: Aボタン（1番）で何かする
    // if (gp.buttons[1]?.pressed && !prevGamepadButtons[1]) { ... }

    // 今のボタンの状態を記録する
    gp.buttons.forEach((btn, i) => {
        prevGamepadButtons[i] = btn.pressed;
    });
}

// スクロール専用ループ（ゲームが止まっていても動く）
function scrollLoop() {
    const gamepads = navigator.getGamepads();
    const gp = gamepads[0];
    if (gp) {
        const deadzone = 0.15;
        // 左スティック・十字キー上下でスクロール
        const ly = gp.axes[1] ?? 0;
        if (Math.abs(ly) > deadzone) window.scrollBy(0, ly * 15);
        if (gp.buttons[12]?.pressed) window.scrollBy(0, -15);
        if (gp.buttons[13]?.pressed) window.scrollBy(0, 15);
    }
    requestAnimationFrame(scrollLoop);
}

// ページが開いたときからスクロールループを動かす
scrollLoop();
```

### 2. ゲームループの中で呼ぶ

```typescript
function gameLoop() {
    // ... ゲームの更新処理 ...
    handleGamepad(); // ← かならず追加する
    // ... 描画処理 ...
    requestAnimationFrame(gameLoop);
}
```

### 3. よく使うボタンの割り当て例

| やること | おすすめのボタン |
|----------|-----------------|
| 決定・発射・ジャンプ | A（1番） |
| キャンセル・戻る | B（0番） |
| アクション1 | X（3番） |
| アクション2 | Y（4番） |
| 視点を左右に回す | L1（6番）・R1（7番） |
| 歩く（前後左右） | 十字キー（軸0・1） |
| 視点を動かす | B押しながら十字キー（軸0・1） |
| ホットバー切り替え | 十字キー左右（Bなし） |
| 画面スクロール上下 | 十字キー上下 / 左スティック上下 |
| サバイバルモード切替 | L1 + A |
| クリエイティブモード切替 | L1 + B |
