# Roulette Usage Guide

## Overview

The Roulette system provides random effects when a player's small ball enters the "spin" area of their device. It randomly selects one of four effects and applies it to the player.

## Requirements Implemented

- **8.1**: Roulette activates when small ball enters spin area
- **8.2**: Randomly selects one of four effects
- **8.3**: ✖️3 effect changes multiplier area to x3
- **8.4**: ✖️4 effect changes multiplier area to x4
- **8.5**: Barrier effect activates 30-second protection
- **8.6**: Disabled effect disables player controls for 30 seconds

## Basic Usage

### 1. Creating a Roulette Instance

```typescript
import { Roulette } from './Roulette';

const roulette = new Roulette();
```

### 2. Spinning the Roulette

```typescript
const effect = roulette.spin();
// Returns one of: "x3", "x4", "barrier", "disabled"
```

### 3. Applying the Effect

```typescript
import { applyRouletteEffect } from './RouletteEffects';
import type { Player } from './interfaces/Player';

// When small ball enters spin area
const effect = roulette.spin();
applyRouletteEffect(effect, player);
```

## Integration Example

Here's how to integrate the Roulette system with the Device:

```typescript
import { Device } from './Device';
import { Roulette } from './Roulette';
import { applyRouletteEffect } from './RouletteEffects';
import type { Player } from './interfaces/Player';

class GameSystem {
    private roulette: Roulette;
    
    constructor() {
        this.roulette = new Roulette();
    }
    
    update(deltaTime: number, player: Player): void {
        // Update device and check for area entry
        const enteredArea = player.device.update(deltaTime);
        
        if (enteredArea === "spin") {
            // Spin the roulette and apply effect
            const effect = this.roulette.spin();
            applyRouletteEffect(effect, player);
            
            console.log(`Player ${player.id} got ${effect} effect!`);
        }
    }
}
```

## Effect Details

### ✖️3 Effect
- Changes the device's multiplier area from ✖️2 to ✖️3
- Future multiplier area entries will triple ball count instead of doubling

### ✖️4 Effect
- Changes the device's multiplier area from ✖️2 to ✖️4
- Future multiplier area entries will quadruple ball count instead of doubling

### Barrier Effect
- Activates barrier for 30 seconds
- Sets `player.barrierActive = true`
- Sets `player.barrierTimeRemaining = 30`
- While active, prevents tiles of player's color from changing to other colors

### Disabled Effect
- Disables all player controls for 30 seconds
- Sets `player.disabledTimeRemaining = 30`
- Player cannot fire or interact, but cannon continues rotating (Requirement 8.7)

## Constants

```typescript
import { BARRIER_DURATION, DISABLED_DURATION } from './RouletteEffects';

console.log(BARRIER_DURATION);  // 30 seconds
console.log(DISABLED_DURATION); // 30 seconds
```

## Testing

The Roulette system includes comprehensive tests:

```bash
# Run Roulette tests
npm test -- Roulette.test.ts

# Run RouletteEffects tests
npm test -- RouletteEffects.test.ts
```

## Notes

- The Roulette uses `Math.random()` for effect selection, providing equal probability for each effect (25% each)
- Effects are applied immediately when the small ball enters the spin area
- Multiple effects can be active simultaneously (e.g., barrier + x3 multiplier)
- The disabled effect does not stop cannon rotation (as per Requirement 8.7)
