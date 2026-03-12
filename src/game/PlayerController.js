/**
 * PlayerController — Owns the character sprite, physics, animations.
 * Subscribes to 'moveDirection' events emitted by InputManager.
 *
 * SOLID: Single Responsibility — character physics + visuals only.
 */
export default class PlayerController {
    /** @param {Phaser.Scene} scene @param {GameState} state */
    constructor(scene, state) {
        this._scene = scene;
        this._state = state;

        // Pre-allocated direction vector (avoids per-frame allocation)
        this._dir = new Phaser.Math.Vector2();

        const { width, height } = scene.cameras.main;

        // ── Sprite ────────────────────────────────────────────────────────────
        this.sprite = scene.physics.add.sprite(width / 2, height * 0.8, 'character_idle')
            .setDepth(10)
            .setScale(0.5)
            .setCollideWorldBounds(true);

        this.sprite.body.setSize(this.sprite.width * 0.6, this.sprite.height * 0.8);
        this.sprite.body.setOffset(this.sprite.width * 0.2, this.sprite.height * 0.2);

        // ── Animation ─────────────────────────────────────────────────────────
        if (!scene.anims.exists('char_move')) {
            scene.anims.create({
                key: 'char_move',
                frames: [{ key: 'character' }, { key: 'character_idle' }],
                frameRate: 3,
                repeat: -1,
            });
        }
        this.sprite.play('char_move');

        // Breathing tween
        scene.tweens.add({
            targets: this.sprite,
            scaleY: this.sprite.scaleY * 1.03,
            scaleX: this.sprite.scaleX * 0.97,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        // ── Event listeners ───────────────────────────────────────────────────
        scene.events.on('moveDirection', this._onMove, this);
        scene.events.on('damageRecovered', this._onDamageRecover, this);
    }

    // Called by CollisionHandler after a hazard hit
    applyDamageVisual() {
        if (!this.sprite || !this.sprite.active) return;
        this.sprite.setTexture('character_damage');
        if (this.sprite.anims) this.sprite.anims.pause();
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _onMove(dx, dy) {
        this._dir.set(dx, dy);
    }

    _onDamageRecover() {
        if (!this.sprite || !this.sprite.active) return;
        // After setTexture() on a static image, anims may be cleared — always replay safely
        this.sprite.play('char_move');
    }

    /**
     * Must be called every frame by GameScene.update().
     */
    update() {
        const body = this.sprite.body;
        const speedCap = this._state.speedCap;
        const dx = this._dir.x;
        const dy = this._dir.y;

        if (dx !== 0 || dy !== 0) {
            body.velocity.x += dx * 80;
            body.velocity.y += dy * 80;

            const curSpeed = body.velocity.length();
            if (curSpeed > speedCap) {
                body.velocity.normalize().scale(speedCap);
            }
        }

        // Friction
        body.velocity.x *= 0.88;
        body.velocity.y *= 0.88;

        // Sprite flip
        if (body.velocity.x > 10) this.sprite.setFlipX(false);
        else if (body.velocity.x < -10) this.sprite.setFlipX(true);
    }

    destroy() {
        this._scene.events.off('moveDirection', this._onMove, this);
        this._scene.events.off('damageRecovered', this._onDamageRecover, this);
    }
}
