/**
 * VictoryHandler — Subscribes to 'gameOver' and shows the end screen.
 * Self-contained. Holds no persistent references after show() completes.
 *
 * SOLID: Single Responsibility — end-game UI only.
 */
export default class VictoryHandler {
    /** @param {Phaser.Scene} scene */
    constructor(scene) {
        this._scene = scene;
        scene.events.on('gameOver', this._onGameOver, this);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _onGameOver() {
        const scene = this._scene;
        const { width, height } = scene.cameras.main;

        // Halt world
        scene.physics.pause();
        scene.anims.pauseAll();
        scene.sound.stopAll();
        scene.sound.play('victory');

        // Darken overlay
        scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.4).setDepth(20);

        // Reward banner
        const rewardImg = scene.add.image(width / 2, height / 2 - 200, 'reward')
            .setDepth(21).setScale(0.1).setAlpha(0);

        scene.tweens.add({
            targets: rewardImg,
            alpha: 1,
            scale: 1,
            ease: 'Back.out',
            duration: 800,
        });

        // Play again button
        const btn = scene.add.image(width / 2, height / 2 + 200, 'item_good')
            .setDepth(21).setInteractive().setScale(1.5);

        scene.add.text(width / 2, height / 2 + 300, 'ЗІГРАТИ ЩЕ', {
            fontSize: '48px', fontFamily: 'Arial', color: '#fff', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(21);

        btn.on('pointerout', () => scene.tweens.add({ targets: btn, scale: 1.5, duration: 100 }));
        btn.on('pointerover', () => scene.tweens.add({ targets: btn, scale: 1.6, duration: 100 }));
        btn.on('pointerdown', () => scene.tweens.add({ targets: btn, scale: 1.4, duration: 100 }));
        btn.on('pointerup', () => {
            scene.scene.stop('HUDScene');
            scene.scene.restart();
        });
    }

    destroy() {
        this._scene.events.off('gameOver', this._onGameOver, this);
    }
}
