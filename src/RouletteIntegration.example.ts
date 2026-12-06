/**
 * Roulette Integration Example
 * 
 * This example demonstrates how to integrate the Roulette system
 * with the Device and Player components in the game.
 */

import { Roulette } from './Roulette';
import { applyRouletteEffect } from './RouletteEffects';
import type { Player } from './interfaces/Player';
import type { DeviceArea } from './types/core';

/**
 * Example: Simple Roulette Integration
 * 
 * This shows the basic flow of detecting spin area entry
 * and applying the roulette effect.
 */
export function simpleRouletteExample(player: Player, deltaTime: number): void {
    const roulette = new Roulette();

    // Update device and check for area entry
    const enteredArea: DeviceArea | null = player.device.update(deltaTime);

    // If small ball entered spin area, activate roulette
    if (enteredArea === "spin") {
        const effect = roulette.spin();
        applyRouletteEffect(effect, player);

        console.log(`🎰 Roulette activated! Effect: ${effect}`);
    }
}

/**
 * Example: Game System with Roulette
 * 
 * This shows how a game system might manage roulette
 * for multiple players.
 */
export class GameSystemWithRoulette {
    private roulette: Roulette;
    private players: Player[];

    constructor(players: Player[]) {
        this.roulette = new Roulette();
        this.players = players;
    }

    /**
     * Update all players and handle device effects
     */
    update(deltaTime: number): void {
        for (const player of this.players) {
            // Skip eliminated players
            if (player.isEliminated) {
                continue;
            }

            // Update device
            const enteredArea = player.device.update(deltaTime);

            if (enteredArea) {
                this.handleDeviceAreaEntry(player, enteredArea);
            }

            // Update timers
            this.updatePlayerTimers(player, deltaTime);
        }
    }

    /**
     * Handle device area entry
     */
    private handleDeviceAreaEntry(player: Player, area: DeviceArea): void {
        switch (area) {
            case "multiplier":
                this.handleMultiplierArea(player);
                break;

            case "auto_fire":
                this.handleAutoFireArea(player);
                break;

            case "spin":
                this.handleSpinArea(player);
                break;
        }
    }

    /**
     * Handle multiplier area entry
     */
    private handleMultiplierArea(player: Player): void {
        const multiplier = player.device.multiplierArea;
        const multiplierValue = multiplier === "x2" ? 2 : multiplier === "x3" ? 3 : 4;

        player.ballCount = Math.min(player.ballCount * multiplierValue, 1_000_000_000_000);

        console.log(`Player ${player.id}: Ball count multiplied by ${multiplierValue}`);
    }

    /**
     * Handle auto fire area entry
     */
    private handleAutoFireArea(player: Player): void {
        player.autoFireActive = true;
        console.log(`Player ${player.id}: Auto fire activated`);
    }

    /**
     * Handle spin area entry (Roulette)
     */
    private handleSpinArea(player: Player): void {
        const effect = this.roulette.spin();
        applyRouletteEffect(effect, player);

        console.log(`🎰 Player ${player.id} got ${effect} effect!`);

        // Log specific effect details
        switch (effect) {
            case "x3":
                console.log(`   Multiplier area changed to ✖️3`);
                break;
            case "x4":
                console.log(`   Multiplier area changed to ✖️4`);
                break;
            case "barrier":
                console.log(`   Barrier activated for 30 seconds`);
                break;
            case "disabled":
                console.log(`   Player disabled for 30 seconds`);
                break;
        }
    }

    /**
     * Update player timers (barrier, disabled)
     */
    private updatePlayerTimers(player: Player, deltaTime: number): void {
        // Update barrier timer
        if (player.barrierTimeRemaining > 0) {
            player.barrierTimeRemaining = Math.max(0, player.barrierTimeRemaining - deltaTime);

            if (player.barrierTimeRemaining === 0) {
                player.barrierActive = false;
                console.log(`Player ${player.id}: Barrier expired`);
            }
        }

        // Update disabled timer
        if (player.disabledTimeRemaining > 0) {
            player.disabledTimeRemaining = Math.max(0, player.disabledTimeRemaining - deltaTime);

            if (player.disabledTimeRemaining === 0) {
                console.log(`Player ${player.id}: No longer disabled`);
            }
        }
    }
}

/**
 * Example: Testing All Roulette Effects
 * 
 * This demonstrates what happens when each effect is applied.
 */
export function testAllRouletteEffects(player: Player): void {
    console.log("Testing all roulette effects...\n");

    // Test x3 effect
    console.log("1. Testing ✖️3 effect:");
    console.log(`   Before: multiplier = ${player.device.multiplierArea}`);
    applyRouletteEffect("x3", player);
    console.log(`   After: multiplier = ${player.device.multiplierArea}\n`);

    // Reset
    player.device.setMultiplierArea("x2");

    // Test x4 effect
    console.log("2. Testing ✖️4 effect:");
    console.log(`   Before: multiplier = ${player.device.multiplierArea}`);
    applyRouletteEffect("x4", player);
    console.log(`   After: multiplier = ${player.device.multiplierArea}\n`);

    // Test barrier effect
    console.log("3. Testing Barrier effect:");
    console.log(`   Before: barrierActive = ${player.barrierActive}, time = ${player.barrierTimeRemaining}`);
    applyRouletteEffect("barrier", player);
    console.log(`   After: barrierActive = ${player.barrierActive}, time = ${player.barrierTimeRemaining}\n`);

    // Test disabled effect
    console.log("4. Testing Disabled effect:");
    console.log(`   Before: disabledTime = ${player.disabledTimeRemaining}`);
    applyRouletteEffect("disabled", player);
    console.log(`   After: disabledTime = ${player.disabledTimeRemaining}\n`);
}

/**
 * Example: Roulette Statistics
 * 
 * This demonstrates the probability distribution of roulette effects.
 */
export function demonstrateRouletteProbability(spins: number = 10000): void {
    const roulette = new Roulette();
    const counts = {
        x3: 0,
        x4: 0,
        barrier: 0,
        disabled: 0,
        plus1: 0,
        plus50: 0,
        plus100: 0,
        plus150: 0,
        steal: 0,
        cross: 0
    };

    // Spin many times
    for (let i = 0; i < spins; i++) {
        const effect = roulette.spin();
        counts[effect]++;
    }

    // Display results
    console.log(`Roulette Statistics (${spins} spins):`);
    console.log(`  ✖️3:      ${counts.x3} (${(counts.x3 / spins * 100).toFixed(2)}%)`);
    console.log(`  ✖️4:      ${counts.x4} (${(counts.x4 / spins * 100).toFixed(2)}%)`);
    console.log(`  バリア:   ${counts.barrier} (${(counts.barrier / spins * 100).toFixed(2)}%)`);
    console.log(`  無効化:   ${counts.disabled} (${(counts.disabled / spins * 100).toFixed(2)}%)`);
    console.log(`  +1:       ${counts.plus1} (${(counts.plus1 / spins * 100).toFixed(2)}%)`);
    console.log(`  +50:      ${counts.plus50} (${(counts.plus50 / spins * 100).toFixed(2)}%)`);
    console.log(`  +100:     ${counts.plus100} (${(counts.plus100 / spins * 100).toFixed(2)}%)`);
    console.log(`  +150:     ${counts.plus150} (${(counts.plus150 / spins * 100).toFixed(2)}%)`);
    console.log(`  奪う:     ${counts.steal} (${(counts.steal / spins * 100).toFixed(2)}%)`);
    console.log(`  クロス:   ${counts.cross} (${(counts.cross / spins * 100).toFixed(2)}%)`);
    console.log(`\nExpected: ~11.1% for each effect`);
}
