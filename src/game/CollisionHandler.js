/**
 * CollisionHandler — Wires physics overlap and emits semantic events.
 * Does NOT mutate state or call FXManager directly.
 *
 * SOLID: Single Responsibility — collision detection + event dispatch.
 *        Dependency Inversion — communicates via scene.events, not hard refs.
 */
export default class CollisionHandler {
    /**
     * @param {Phaser.Scene}      scene
     * @param {PlayerController}  player
     * @param {ItemSpawner}       spawner
     * @param {Phaser.GameObjects.Image} bgFreeze - background image for freeze swap
     */
    constructor(scene, player, spawner, bgFreeze) {
        this._scene = scene;
        this._player = player;
        this._spawner = spawner;
        this._bgFreeze = bgFreeze;

        // Wire physics overlap
        scene.physics.add.overlap(
            player.sprite,
            spawner.group,
            this._onCollide,
            null,
            this
        );

        // Freeze events — CollisionHandler owns the visual world-state swap
        scene.events.on('frozen', this._onFreezeStart, this);
        scene.events.on('freezeEnded', this._onFreezeEnd, this);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _onCollide(_character, item) {
        const time = this._scene.time.now;
        const ix = item.x;
        const iy = item.y;

        switch (item.typeData) {
            case 'GOOD':
                this._scene.events.emit('itemCollected', ix, iy, time);
                break;
            case 'BAD':
                this._scene.events.emit('hazardHit', ix, iy, time);
                this._player.applyDamageVisual();
                break;
            case 'FREEZE':
                this._scene.events.emit('itemCollected', ix, iy, time);
                this._scene.events.emit('frozen', time);
                break;
        }

        // Force synchronous HUD refresh
        if (this._scene.scene.isActive('HUDScene')) {
            this._scene.scene.get('HUDScene').update();
        }

        item.destroy();
    }

    _onFreezeStart() {
        this._scene.tweens.add({
            targets: this._bgFreeze,
            scaleX: { from: this._bgFreeze.baseScaleX * 1.5, to: this._bgFreeze.baseScaleX },
            alpha: { from: 0, to: 1 },
            duration: 800,
            ease: 'Cubic.easeOut'
        });
        this._spawner.applyFreezeTextures();
    }

    _onFreezeEnd() {
        this._scene.tweens.add({
            targets: this._bgFreeze,
            alpha: 0,
            duration: 800
        });
        this._spawner.restoreTextures();
    }

    destroy() {
        this._scene.events.off('frozen', this._onFreezeStart, this);
        this._scene.events.off('freezeEnded', this._onFreezeEnd, this);
    }
}
