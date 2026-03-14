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
        
        // Stop gameplay-specific loops but keep menu music
        const wind = scene.sound.get('wind');
        if (wind) wind.stop();
        
        scene.sound.play('victory');

        // Darken overlay (Removed by user request)
        // scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.4).setDepth(20);

        // Victory light effect
        const sun = scene.add.image(width / 2, height / 2 - 200, 'sunlight')
            .setDepth(20).setDisplaySize(width * 1.5, width * 1.5).setAlpha(0);

        scene.tweens.add({
            targets: sun,
            alpha: 0.7,
            duration: 800,
            ease: 'Power2'
        });

        scene.tweens.add({
            targets: sun,
            angle: 360,
            duration: 10000,
            repeat: -1
        });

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
        const btn = scene.add.image(width / 2, height / 2 + 250, 'ui_btn_restart')
            .setDepth(21).setInteractive().setScale(1);

        btn.on('pointerout', () => scene.tweens.add({ targets: btn, scale: 1, duration: 100 }));
        btn.on('pointerover', () => scene.tweens.add({ targets: btn, scale: 1.05, duration: 100 }));
        btn.on('pointerdown', () => scene.tweens.add({ targets: btn, scale: 0.95, duration: 100 }));
        btn.on('pointerup', () => {
            scene.scene.stop('HUDScene');
            scene.scene.restart();
        });
    }

    destroy() {
        this._scene.events.off('gameOver', this._onGameOver, this);
    }
}
