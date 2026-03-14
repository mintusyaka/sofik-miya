/**
 * GameState — Single source of truth for all mutable game data.
 * Subscribes to scene events to update itself. Never imported by FX or UI.
 *
 * SOLID: Single Responsibility — owns only data + derived getters.
 *        Open/Closed — add new debuffs by adding a new method, not editing callers.
 */
export default class GameState {
    /** @param {Phaser.Scene} scene */
    constructor(scene) {
        this._scene = scene;

        // ── Core ──────────────────────────────────────────────────────────────
        this.score = 0;
        this.gameOver = false;

        // ── Debuffs ──────────────────────────────────────────────────────────
        this.isSlowed = false;
        this.isFrozen = false;
        this.slowEndTime = 0;
        this.freezeEndTime = 0;
        this.damageEndTime = 0;

        // ── Difficulty ───────────────────────────────────────────────────────
        this.baseSpeed = 500;
        this.currentSpawnRate = 1200;
        this.lastSpawnTime = 0;

        // ── Audio ────────────────────────────────────────────────────────────
        this._windSound = null;

        // ── Event listeners ───────────────────────────────────────────────────
        scene.events.on('itemCollected', this._onItemCollected, this);
        scene.events.on('hazardHit', this._onHazardHit, this);
        scene.events.on('frozen', this._onFrozen, this);
    }

    // ── Computed getters ──────────────────────────────────────────────────────

    get speedCap() {
        return this.isSlowed ? this.baseSpeed * 0.5 : this.baseSpeed;
    }

    // ── Tick — called every frame by GameScene ────────────────────────────────

    /** @param {number} time - Phaser game clock (ms) */
    tickTimers(time) {
        if (this.isSlowed && time > this.slowEndTime) {
            this.isSlowed = false;
        }
        if (this.isFrozen && time > this.freezeEndTime) {
            this.isFrozen = false;
            if (this._windSound) {
                const soundToFade = this._windSound;
                this._windSound = null; // Clear ref immediately to prevent double-fading if re-triggered
                this._scene.tweens.add({
                    targets: soundToFade,
                    volume: 0,
                    duration: 800,
                    onComplete: () => soundToFade.stop()
                });
            }
            this._scene.events.emit('freezeEnded');
        }
        if (this.damageEndTime > 0 && time > this.damageEndTime) {
            this.damageEndTime = 0;
            this._scene.events.emit('damageRecovered');
        }
        // Score-based difficulty ramp
        if (this.score >= 100 && this.currentSpawnRate > 800) {
            this.currentSpawnRate = 800;
        }
        // Victory
        if (this.score >= 300 && !this.gameOver) {
            this.gameOver = true;
            this._scene.events.emit('gameOver');
        }
    }

    // ── Private event handlers ────────────────────────────────────────────────

    _onItemCollected() {
        this.score += 10;
        this._scene.sound.play('collect_good');
    }

    _onHazardHit(x, y, time) {
        this.score = Math.max(0, this.score - 5);
        this.isSlowed = true;
        this.slowEndTime = time + 2000;
        this.damageEndTime = time + 500;
        this._scene.sound.play('collect_bad', { volume: 0.4 });

        // Play bees_sound with 50ms fade in and 50ms fade out
        const bees = this._scene.sound.add('bees_sound', { volume: 0 });
        bees.play();
        this._scene.tweens.add({
            targets: bees,
            volume: 1,
            duration: 50,
            onComplete: () => {
                this._scene.tweens.add({
                    targets: bees,
                    volume: 0,
                    duration: 50,
                    onComplete: () => bees.destroy()
                });
            }
        });
    }

    _onFrozen(time) {
        this.isFrozen = true;
        this.freezeEndTime = time + 5000;
        this._scene.sound.play('freeze');

        // Start looping wind sound with fade-in
        if (!this._windSound) {
            this._windSound = this._scene.sound.add('wind', { loop: true, volume: 0 });
            this._windSound.play();
            this._scene.tweens.add({
                targets: this._windSound,
                volume: 0.5,
                duration: 800
            });
        }
    }

    destroy() {
        if (this._windSound) {
            this._windSound.stop();
            this._windSound = null;
        }
        this._scene.events.off('itemCollected', this._onItemCollected, this);
        this._scene.events.off('hazardHit', this._onHazardHit, this);
        this._scene.events.off('frozen', this._onFrozen, this);
    }
}
