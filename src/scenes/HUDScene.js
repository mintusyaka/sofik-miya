export default class HUDScene extends Phaser.Scene {
    constructor() {
        super('HUDScene');
    }

    create() {
        // Will be layered on top of GameScene
        const { width } = this.cameras.main;

        // 1. Pause Button (Top Right)
        this.pauseBtn = this.add.image(width - 60, 60, 'ui_btn_pause')
            .setInteractive({ useHandCursor: true })
            .setScale(0.8);

        this.pauseBtn.on('pointerdown', () => this.pauseBtn.setScale(0.7));
        this.pauseBtn.on('pointerout', () => this.pauseBtn.setScale(0.8));
        this.pauseBtn.on('pointerup', () => {
            this.pauseBtn.setScale(0.8);
            console.log("Pause triggered");
            this.togglePause();
        });

        // 2. Score Panel (Top Center)
        this.scoreBg = this.add.image(width / 2, 120, 'ui_progress_bar_bg').setScale(0.8);
        this.scoreIconBorder = this.add.image(width / 2 - 150, 80, 'item_good').setScale(0.6); // neatly beside

        // Score Text (centered on progress bar)
        this.scoreText = this.add.text(width / 2 + 10, 80, '0 / 300', {
            fontSize: '40px',
            color: '#fff',
            stroke: '#000',
            strokeThickness: 4,
            fontFamily: 'sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);


        // 4. Status Effects Container (Center of screen, below HUD)
        // Positioned at Y = 250, directly below the HUD grouping
        this.statusContainer = this.add.container(width / 2, 270);

        // Group them in a simple layout. We will dynamically arrange them in updateStatusHUD
        this.slowIcon = this.add.image(0, 0, 'slow_icon').setScale(0.6).setVisible(false);
        this.freezeIcon = this.add.image(0, 0, 'freeze_icon').setScale(0.6).setVisible(false);

        this.statusContainer.add([this.slowIcon, this.freezeIcon]);

        // Get a reference to the main GameScene so we can read its state
        this.gameScene = this.scene.get('GameScene');

        // Convenience shortcut — this is what actually holds the data now
        // We defer binding until the first update() call since GameScene.create()
        // runs after HUDScene.create() in some Phaser execution orders.
        this._state = null;

        this.isPaused = false;
        this.createPauseMenu();
    }

    createPauseMenu() {
        const { width, height } = this.cameras.main;

        this.pauseContainer = this.add.container(0, 0);
        this.pauseContainer.setDepth(100); // Ensure it's above everything in HUD
        this.pauseContainer.setVisible(false);

        // Dark background
        const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
        bg.setInteractive(); // Block clicks to the game behind it

        // Title
        const titleText = this.add.text(width / 2, height * 0.3, 'ПАУЗА', {
            fontSize: '80px',
            color: '#fff',
            stroke: '#000',
            strokeThickness: 8,
            fontFamily: 'sans-serif',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Resume Button
        const resumeBtn = this.add.image(width / 2, height * 0.5, 'ui_btn_play')
            .setInteractive({ useHandCursor: true })
            .setScale(1.2);

        const baseScale = 1.2;

        resumeBtn.on('pointerover', () => {
            this.tweens.add({
                targets: resumeBtn,
                scaleX: baseScale * 1.05,
                scaleY: baseScale * 1.05,
                duration: 100,
                ease: 'Power1'
            });
        });

        resumeBtn.on('pointerout', () => {
            this.tweens.add({
                targets: resumeBtn,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: 100,
                ease: 'Power1'
            });
        });

        resumeBtn.on('pointerdown', () => {
            resumeBtn.setAlpha(0.8);
        });

        resumeBtn.on('pointerup', () => {
            resumeBtn.setAlpha(1);
            this.togglePause();
        });

        // Menu Button
        const menuBtn = this.add.image(width / 2, height * 0.65, 'ui_btn_exit')
            .setInteractive({ useHandCursor: true })
            .setScale(1.2);

        menuBtn.on('pointerover', () => {
            this.tweens.add({
                targets: menuBtn,
                scaleX: baseScale * 1.05,
                scaleY: baseScale * 1.05,
                duration: 100,
                ease: 'Power1'
            });
        });

        menuBtn.on('pointerout', () => {
            this.tweens.add({
                targets: menuBtn,
                scaleX: baseScale,
                scaleY: baseScale,
                duration: 100,
                ease: 'Power1'
            });
        });

        menuBtn.on('pointerdown', () => {
            menuBtn.setAlpha(0.8);
        });

        menuBtn.on('pointerup', () => {
            menuBtn.setAlpha(1);
            this.quitToMenu();
        });

        this.pauseContainer.add([bg, titleText, resumeBtn, menuBtn]);
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            this.scene.pause('GameScene');
            this.gameScene.sound.pauseAll();
            this.pauseContainer.setVisible(true);
            this.pauseBtn.setVisible(false); // Hide the pause button itself
        } else {
            this.scene.resume('GameScene');
            this.gameScene.sound.resumeAll();
            this.pauseContainer.setVisible(false);
            this.pauseBtn.setVisible(true);
        }
    }

    quitToMenu() {
        // Resume GameScene before stopping so it's in a clean state next time
        this.gameScene.scene.resume();
        this.gameScene.scene.stop();
        this.scene.stop(); // Stop HUDScene
        this.scene.start('MenuScene');
    }

    update() {
        const s = this._resolveState();
        if (!s) return;

        // 1. Update Score
        this.scoreText.setText(`${s.score} / 300`);

        // Handle freeze color override for the score panel
        if (s.isFrozen && this.scoreBg.texture.key !== 'ui_progress_bar_bg_freeze') {
            this.scoreBg.setTexture('ui_progress_bar_bg_freeze');
            this.scoreIconBorder.setTexture('item_good_freeze');
        } else if (!s.isFrozen && this.scoreBg.texture.key === 'ui_progress_bar_bg_freeze') {
            this.scoreBg.setTexture('ui_progress_bar_bg');
            this.scoreIconBorder.setTexture('item_good');
        }

        // 3. Update Status Banner layout (horizontally centered)
        this.updateStatusHUD(s.isSlowed, s.isFrozen);
    }

    /** Lazily resolves GameState — handles both pre- and post-refactor GameScene. */
    _resolveState() {
        if (!this._state) {
            const gs = this.gameScene;
            if (!gs) return null;
            // New SOLID architecture: state lives at gs._state
            // Fallback: old monolithic scene had score/timeRemaining directly
            this._state = gs._state || gs;
        }
        return this._state;
    }

    updateStatusHUD(isSlowed, isFrozen) {
        // Toggle visibilities
        this.slowIcon.setVisible(isSlowed);
        this.freezeIcon.setVisible(isFrozen);

        // Dynamically align them on one horizontal line if both are active
        if (isSlowed && isFrozen) {
            this.slowIcon.setX(-100);
            this.freezeIcon.setX(100);
        } else if (isSlowed) {
            this.slowIcon.setX(0);
        } else if (isFrozen) {
            this.freezeIcon.setX(0);
        }
    }
}
