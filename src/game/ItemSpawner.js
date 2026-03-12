/**
 * ItemSpawner — Owns the physics group for all game items.
 * Handles spawning logic, wave motion, freeze state, and out-of-bound cleanup.
 *
 * SOLID: Single Responsibility — items only.
 */
export default class ItemSpawner {
    /** @param {Phaser.Scene} scene */
    constructor(scene) {
        this._scene = scene;
        this._cam = scene.cameras.main;

        /** Public — GameScene uses this to set up physics overlap. */
        this.group = scene.physics.add.group();

        // Register BAD animation once
        if (!scene.anims.exists('bad_item_anim')) {
            scene.anims.create({
                key: 'bad_item_anim',
                frames: [{ key: 'item_bad' }, { key: 'item_bad_idle' }],
                frameRate: 4,
                repeat: -1,
            });
        }
    }

    /**
     * Check timing and possibly spawn a new item.
     * @param {number}    time  - Phaser clock ms
     * @param {GameState} state
     */
    trySpawn(time, state) {
        if (!state.isFrozen && time > state.lastSpawnTime + state.currentSpawnRate) {
            state.lastSpawnTime = time;
            this._spawnOne();
        }
    }

    /**
     * Wave motion, freeze physics toggle, out-of-bounds cleanup.
     * @param {GameState} state
     */
    updateItems(state) {
        const { width, height } = this._cam;
        const margin = 100;

        this.group.children.iterate((item) => {
            if (!item) return;

            if (state.isFrozen) {
                item.body.moves = false;
                item.anims.pause();
            } else {
                item.body.moves = true;
                if (item.anims && !item.anims.isPlaying) {
                    item.anims.resume();
                }

                // Wave offset (perpendicular drift)
                item.wavePhase += 0.05;
                const pX = -item.baseVelocityY;
                const pY = item.baseVelocityX;
                const len = Math.sqrt(pX * pX + pY * pY);
                if (len > 0) {
                    const sin = Math.sin(item.wavePhase) * 50;
                    item.setVelocity(
                        item.baseVelocityX + (pX / len) * sin,
                        item.baseVelocityY + (pY / len) * sin
                    );
                }
                if (item.typeData !== 'BAD') item.rotation += 0.02;
            }

            // Out-of-bounds cleanup
            if (item.x < -margin || item.x > width + margin ||
                item.y < -margin || item.y > height + margin) {
                item.destroy();
            }
        });
    }

    /** Apply freeze visual (texture swap). Called by CollisionHandler. */
    applyFreezeTextures() {
        this.group.children.iterate((item) => {
            if (!item || !item.active) return;

            this._scene.tweens.add({
                targets: item,
                scaleX: 0.4,
                scaleY: 0.4,
                duration: 150,
                yoyo: true,
                onYoyo: () => {
                    if (item.active) {
                        if (item.typeData === 'GOOD') item.setTexture('item_good_freeze');
                        else if (item.typeData === 'BAD') item.setTexture('item_bad_freeze');
                    }
                }
            });
        });
    }

    /** Restore normal textures. Called when freeze ends. */
    restoreTextures() {
        this.group.children.iterate((item) => {
            if (!item || !item.active) return;

            this._scene.tweens.add({
                targets: item,
                scaleX: 0.4,
                scaleY: 0.4,
                duration: 150,
                yoyo: true,
                onYoyo: () => {
                    if (item.active) item.setTexture(item.baseTexture);
                }
            });
        });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _spawnOne() {
        const { width, height } = this._cam;
        const rand = Math.random();

        let type, texture;
        if (rand < 0.65) { type = 'GOOD'; texture = 'item_good'; }
        else if (rand < 0.95) { type = 'BAD'; texture = 'item_bad'; }
        else { type = 'FREEZE'; texture = 'freeze'; }

        const MARGIN = 50;
        let startX, startY;
        switch (Phaser.Math.Between(0, 3)) {
            case 0: startX = Phaser.Math.Between(0, width); startY = -MARGIN; break;
            case 1: startX = width + MARGIN; startY = Phaser.Math.Between(0, height); break;
            case 2: startX = Phaser.Math.Between(0, width); startY = height + MARGIN; break;
            case 3: startX = -MARGIN; startY = Phaser.Math.Between(0, height); break;
        }

        const item = this.group.create(startX, startY, texture);
        item.typeData = type;
        item.baseTexture = texture;
        item.setScale(0.7);
        item.setCircle(item.width * 0.4, item.width * 0.1, item.height * 0.1);

        if (type === 'BAD') {
            item.play('bad_item_anim');
            item.rotation = (startX < width / 2) ? 0.2 : -0.2;
        }

        const angle = Phaser.Math.Angle.Between(startX, startY, width / 2, height / 2);
        const speed = Phaser.Math.Between(100, 200);
        this._scene.physics.velocityFromRotation(angle, speed, item.body.velocity);

        item.wavePhase = Math.random() * Math.PI * 2;
        item.baseVelocityX = item.body.velocity.x;
        item.baseVelocityY = item.body.velocity.y;
    }
}
