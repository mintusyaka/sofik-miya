export default class TutorialScene extends Phaser.Scene {
    constructor() {
        super('TutorialScene');
    }

    preload() {
        this.load.image('ui_panel', 'assets/tutorial/ui_panel.png');
        this.load.image('tips', 'assets/tutorial/tips.png');
        this.load.image('btn_play', 'assets/start_menu/ui_btn_play.png');
    }

    create() {
        const { width, height } = this.cameras.main;
        const centerX = width / 2;
        const centerY = height / 2;

        // 1. Background (match MenuScene)
        this.add.image(centerX, centerY, 'bg_menu').setDisplaySize(width, height);

        // 2. Logo & Sunlight Fly-Up Transition
        const sunlight = this.add.image(centerX, centerY * 0.69, 'sunlight');
        sunlight.setAlpha(0.6).setDisplaySize(width * 1.2, width * 1.2);

        const logo = this.add.image(centerX, centerY * 0.7, 'logo');
        const maxLogoWidth = width * 0.85;
        if (logo.width > maxLogoWidth) {
            logo.setDisplaySize(maxLogoWidth, logo.height * (maxLogoWidth / logo.width));
        }

        this.tweens.add({
            targets: [logo, sunlight],
            y: -logo.height, // Fly off top
            duration: 700,
            ease: 'Back.easeIn',
            onComplete: () => {
                sunlight.destroy();
                logo.destroy();
                if (this.scene.isActive('MenuScene')) this.scene.stop('MenuScene');
            }
        });

        // 3. UI Panel Pop-in
        const panelY = centerY - 100;
        const panel = this.add.image(centerX, panelY, 'ui_panel');
        // Target width ~90% of screen
        const targetPanelW = width * 0.9;
        const panelScale = targetPanelW / panel.width;
        panel.setScale(0); // Start at 0 for pop-in

        this.tweens.add({
            targets: panel,
            scale: panelScale,
            duration: 400,
            delay: 400, // Wait for logo to start flying up
            ease: 'Back.easeOut'
        });

        // Setup Container for Content
        this.contentContainer = this.add.container(centerX, panelY).setAlpha(0);
        this.tweens.add({
            targets: this.contentContainer,
            alpha: 1,
            duration: 300,
            delay: 700
        });

        const panelActualW = panel.width * panelScale;
        const panelActualH = panel.height * panelScale;

        this.buildContent(panelActualW, panelActualH);

        // Play Button (Below Panel)
        const btnY = panelY + (panelActualH / 2) + 120;
        this.playBtn = this.add.image(centerX, btnY, 'btn_play').setScale(0).setInteractive({ useHandCursor: true });

        this.tweens.add({
            targets: this.playBtn,
            scale: 1,
            duration: 400,
            delay: 800,
            ease: 'Back.easeOut'
        });

        // Button interactions (Smooth, slight animations)
        this.playBtn.on('pointerover', () => {
            this.tweens.add({
                targets: this.playBtn,
                scaleX: 1.05,
                scaleY: 1.05,
                duration: 100,
                ease: 'Power1'
            });
        });

        this.playBtn.on('pointerout', () => {
            this.tweens.add({
                targets: this.playBtn,
                scaleX: 1,
                scaleY: 1,
                duration: 100,
                ease: 'Power1'
            });
        });

        this.playBtn.on('pointerdown', () => {
            this.playBtn.setAlpha(0.8);
        });

        this.playBtn.on('pointerup', () => {
            this.playBtn.setAlpha(1);
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('GameScene');
            });
        });
    }

    buildContent(w, h) {
        // Add the tips image centered in the container (0,0 in container space is panel center)
        const tips = this.add.image(0, 0, 'tips');

        // Scale to fit nicely with some padding (e.g., 85% of panel width/height)
        const scale = Math.min(
            (w * 0.7) / tips.width,
            (h * 0.7) / tips.height
        );
        tips.setScale(scale);

        this.contentContainer.add(tips);
    }
}
