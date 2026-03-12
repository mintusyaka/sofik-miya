/**
 * FXManager — Visual-only system. Subscribes to game events and spawns effects.
 * Uses a lightweight object pool for sparkles to avoid GC pressure.
 *
 * SOLID: Single Responsibility — effects only.
 *        Open/Closed — add fx by implementing a new listener, not editing callers.
 */
export default class FXManager {
    // Max live sparkles to cap memory footprint
    static MAX_SPARKLES = 10;

    /** @param {Phaser.Scene} scene */
    constructor(scene) {
        this._scene = scene;
        this._sparkleCount = 0;

        // Subscribe to semantic events
        scene.events.on('itemCollected', this._onGoodCollect, this);
        scene.events.on('hazardHit', this._onBadCollect, this);
    }

    /**
     * Emit sparkles from character position during movement.
     * Called every frame by GameScene when the player is moving.
     */
    emitSparkle(x, y) {
        if (this._sparkleCount >= FXManager.MAX_SPARKLES) return;
        if (Math.random() >= 0.25) return;

        this._sparkleCount++;
        const s = this._scene.add.image(
            x + Phaser.Math.Between(-30, 30),
            y + 40,
            'fx_sparkle'
        ).setDepth(5).setScale(Phaser.Math.FloatBetween(0.3, 0.6));

        this._scene.tweens.add({
            targets: s,
            y: s.y + Phaser.Math.Between(30, 60),
            alpha: 0,
            scale: 0,
            duration: Phaser.Math.Between(500, 800),
            onComplete: () => { s.destroy(); this._sparkleCount--; },
        });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _onGoodCollect(x, y, time) {
        this._showRing(x, y, 'fx_collect_good');
        this._showFloatingText(x, y, '+10 очок', '#00ff00');
    }

    _onBadCollect(x, y, time) {
        this._showRing(x, y, 'fx_collect_bad');
        this._showFloatingText(x, y, '-5', '#ff0000');
        // Add screen shake effect (duration in ms, intensity)
        this._scene.cameras.main.shake(200, 0.015);
    }

    _showRing(x, y, key) {
        const fx = this._scene.add.image(x, y, key).setDepth(15).setScale(0);
        this._scene.tweens.add({
            targets: fx,
            scale: 1.5,
            alpha: 0,
            duration: 200,
            onComplete: () => fx.destroy(),
        });
    }

    _showFloatingText(x, y, msg, color) {
        const t = this._scene.add.text(x, y - 50, msg, {
            fontSize: '48px',
            fontFamily: 'Arial',
            color,
            fontStyle: 'bold',
            stroke: '#ffffff',
            strokeThickness: 6,
        }).setOrigin(0.5).setDepth(16);

        this._scene.tweens.add({
            targets: t,
            y: y - 150,
            alpha: 0,
            duration: 1500,
            ease: 'Power2',
            onComplete: () => t.destroy(),
        });
    }

    destroy() {
        this._scene.events.off('itemCollected', this._onGoodCollect, this);
        this._scene.events.off('hazardHit', this._onBadCollect, this);
    }
}
