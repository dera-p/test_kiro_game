# DeviceEffects Usage Guide

## Overview

The `DeviceEffects` module provides the implementation for the ✖️2 area effect (Requirements 6.1, 6.2, 6.3).

## Key Features

- Multiplies ball count by 2, 3, or 4 depending on the multiplier type
- Enforces a maximum ball count of 1 trillion (1,000,000,000,000)
- Prevents overflow by capping at the maximum value

## Usage Example

### Basic Usage with Device

```typescript
import { Device } from './Device';
import { applyMultiplierEffect } from './DeviceEffects';
import { Cannon } from './Cannon';

// Create a device and cannon for a player
const device = new Device(1); // Player ID 1
const cannon = new Cannon({ x: 0, y: 0 }, 0, 1);

// Game loop
function update(deltaTime: number) {
    // Update the device
    const enteredArea = device.update(deltaTime);
    
    // Check if SmallBall entered the multiplier area
    if (enteredArea === 'multiplier') {
        // Get current ball count
        const currentBallCount = cannon.getBallCount();
        
        // Apply the multiplier effect
        const newBallCount = applyMultiplierEffect(
            currentBallCount,
            device.multiplierArea
        );
        
        // Update the cannon's ball count
        cannon.setBallCount(newBallCount);
        
        console.log(`Ball count: ${currentBallCount} → ${newBallCount}`);
    }
}
```

### With Player Class (Future Implementation)

```typescript
import { Player } from './Player';
import { applyMultiplierEffect } from './DeviceEffects';

function handleDeviceUpdate(player: Player, deltaTime: number) {
    const enteredArea = player.device.update(deltaTime);
    
    if (enteredArea === 'multiplier') {
        // Apply multiplier effect to player's ball count
        player.ballCount = applyMultiplierEffect(
            player.ballCount,
            player.device.multiplierArea
        );
    }
}
```

## API Reference

### `applyMultiplierEffect(currentBallCount, multiplier)`

Applies the multiplier effect to the ball count with a 1 trillion cap.

**Parameters:**
- `currentBallCount` (number): The current ball count
- `multiplier` (MultiplierType): The multiplier type ('x2', 'x3', or 'x4')

**Returns:**
- (number): The new ball count, capped at 1 trillion

**Examples:**

```typescript
// Basic multiplication
applyMultiplierEffect(5, 'x2');  // Returns: 10
applyMultiplierEffect(10, 'x3'); // Returns: 30
applyMultiplierEffect(10, 'x4'); // Returns: 40

// With cap enforcement
applyMultiplierEffect(600_000_000_000, 'x2'); // Returns: 1_000_000_000_000 (capped)
applyMultiplierEffect(1_000_000_000_000, 'x2'); // Returns: 1_000_000_000_000 (already at cap)
```

### `MAX_BALL_COUNT`

A constant representing the maximum ball count (1 trillion).

```typescript
import { MAX_BALL_COUNT } from './DeviceEffects';

console.log(MAX_BALL_COUNT); // 1000000000000
```

## Requirements Validation

This implementation validates the following requirements:

- **Requirement 6.1**: When SmallBall enters the "✖️2" area, multiply the player's ball count by 2
- **Requirement 6.2**: Enforce a maximum ball count of 1 trillion
- **Requirement 6.3**: If multiplying would exceed 1 trillion, set the ball count to 1 trillion

## Testing

The implementation includes comprehensive unit tests covering:

- Basic multiplication for x2, x3, and x4
- Cap enforcement at 1 trillion
- Edge cases (zero, very small values, very large values)

Run tests with:

```bash
npm test -- DeviceEffects.test.ts
```
