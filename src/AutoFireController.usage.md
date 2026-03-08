# AutoFireController 使用ガイド

## 概要

`AutoFireController`は、打つエリアの自動発射機能を管理するクラスです。要件7.1, 7.2, 7.4, 7.5, 7.6に対応しています。

## 主な機能

- **自動発射の開始**: 打つエリアに入ったときに自動発射を開始
- **回転ごとの発射**: キャノンが一定角度回転するごとに玉を1つ発射
- **玉数の管理**: 発射ごとに玉数を減らし、0になったら自動停止
- **装置の無効化**: 自動発射中は装置のエリア進入処理を無効化

## 基本的な使い方

```typescript
import { AutoFireController } from './AutoFireController';
import { CannonImpl } from './Cannon';

// コントローラーとキャノンを作成
const controller = new AutoFireController();
const cannon = new CannonImpl({ x: 0, y: 0 }, 0);
cannon.setBallCount(10);

// 自動発射を開始（打つエリアに入ったとき）
controller.start(cannon);

// ゲームループ内で更新
function gameLoop(deltaTime: number) {
    // キャノンを回転
    cannon.rotate(deltaTime);
    
    // 自動発射の更新（発射された玉の配列を取得）
    const firedBalls = controller.update(cannon);
    
    // 発射された玉を処理
    firedBalls.forEach(ball => {
        // 玉をゲームに追加
        addBallToGame(ball);
    });
    
    // 自動発射が停止したかチェック
    if (!controller.isActive()) {
        console.log('自動発射が停止しました');
        // 装置の通常動作を再開
    }
}
```

## Deviceとの統合例

```typescript
import { Device } from './Device';
import { AutoFireController } from './AutoFireController';
import { CannonImpl } from './Cannon';

class PlayerController {
    private device: Device;
    private cannon: CannonImpl;
    private autoFireController: AutoFireController;
    
    constructor(playerId: number) {
        this.device = new Device(playerId);
        this.cannon = CannonImpl.createAtCorner(playerId);
        this.autoFireController = new AutoFireController();
    }
    
    update(deltaTime: number): Ball[] {
        const firedBalls: Ball[] = [];
        
        // キャノンを回転
        this.cannon.rotate(deltaTime);
        
        // 自動発射中の処理
        if (this.autoFireController.isActive()) {
            // 要件7.2: 回転ごとに発射
            const balls = this.autoFireController.update(this.cannon);
            firedBalls.push(...balls);
            
            // 要件7.3: 自動発射中は装置を無効化
            // （装置のupdateを呼ばない）
        } else {
            // 通常時は装置を更新
            const enteredArea = this.device.update(deltaTime);
            
            if (enteredArea === 'auto_fire') {
                // 要件7.1: 打つエリアに入ったら自動発射開始
                this.autoFireController.start(this.cannon);
            } else if (enteredArea === 'multiplier') {
                // 倍率エリアの処理
                const newBallCount = applyMultiplierEffect(
                    this.cannon.getBallCount(),
                    this.device.multiplierArea
                );
                this.cannon.setBallCount(newBallCount);
            }
            // その他のエリア処理...
        }
        
        return firedBalls;
    }
}
```

## 要件との対応

### 要件7.1: 自動発射の開始
```typescript
// 打つエリアに入ったとき
if (enteredArea === 'auto_fire') {
    controller.start(cannon);
}
```

### 要件7.2: 回転ごとの発射
```typescript
// キャノンを回転させる
cannon.rotate(deltaTime);

// 自動的に回転を検知して発射
const balls = controller.update(cannon);
```

### 要件7.3: 装置の無効化
```typescript
if (controller.isActive()) {
    // 自動発射中は装置のupdateを呼ばない
    const balls = controller.update(cannon);
} else {
    // 通常時のみ装置を更新
    device.update(deltaTime);
}
```

### 要件7.4: 玉数の減少
```typescript
// update()内で自動的に玉数が減る
const balls = controller.update(cannon);
// cannon.getBallCount()が1減っている
```

### 要件7.5, 7.6: 玉数0での停止と装置再開
```typescript
const balls = controller.update(cannon);

if (!controller.isActive()) {
    // 玉数が0になって自動発射が停止
    // 装置の通常動作を再開
    device.update(deltaTime);
}
```

## 状態管理

### 自動発射の状態確認
```typescript
if (controller.isActive()) {
    console.log('自動発射中');
} else {
    console.log('自動発射停止中');
}
```

### 手動停止
```typescript
// 必要に応じて手動で停止することも可能
controller.stop();
```

## 注意事項

1. **回転検知の閾値**: 45度（π/4ラジアン）以上の回転で発射されます
2. **玉数の管理**: `cannon.setBallCount()`で玉数を設定してください
3. **装置の無効化**: 自動発射中は`device.update()`を呼ばないでください
4. **停止条件**: 玉数が0になると自動的に停止します

## テスト

```bash
# AutoFireControllerのテストを実行
npm test -- AutoFireController.test.ts
```

テストでは以下の項目を検証しています：
- 自動発射の開始と停止
- 回転ごとの発射
- 玉数0での停止処理
- 角度の正規化
- エッジケース
