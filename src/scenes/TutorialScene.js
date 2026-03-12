export default class TutorialScene extends Phaser.Scene {
    constructor() {
        super('TutorialScene');
    }

    preload() {
        this.load.image('ui_panel', 'assets/tutorial/ui_panel.png');
        this.load.image('item_good', 'assets/gameplay/item_good.png');
        this.load.image('item_bad', 'assets/gameplay/item_bad.png');
        this.load.image('slow_icon', 'assets/gameplay/ui_timer_icon_slow.png');
        this.load.image('freeze', 'assets/gameplay/freeze.png');
        this.load.image('freeze_icon', 'assets/gameplay/ui_timer_icon_freeze.png');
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
        // Layout 3 items vertically
        const startY = -h * 0.25;
        const spacingY = h * 0.25;

        // Base text style: #4A2B11 would look like ink on parchment, but we can stick to white/yellow depending on panel color. The panel is likely wooden or parchment. Let's use white with stroke for readability.
        const textStyle = {
            fontSize: '40px',
            color: '#fff',
            stroke: '#000',
            strokeThickness: 5,
            fontFamily: 'sans-serif',
            fontStyle: 'bold',
            align: 'left',
            wordWrap: { width: w * 0.3 }
        };

        // Item 1: Good (+10 points)
        const item1 = this.add.image(-w * 0.25, startY, 'item_good').setScale(1);
        const text1 = this.add.text(-w * 0.05, startY, '+10 очок', textStyle).setOrigin(0, 0.5);

        // Item 2: Bad (slow down)
        const item2 = this.add.image(-w * 0.25, startY + spacingY, 'item_bad').setScale(1);
        const icon2 = this.add.image(item2.x + 100, item2.y - 100, 'slow_icon').setScale(0.5);
        const text2 = this.add.text(-w * 0.05, startY + spacingY, 'сповільнює персонажа', textStyle).setOrigin(0, 0.5);

        // Item 3: Freeze (freeze all items 5s)
        const item3 = this.add.image(-w * 0.25, startY + spacingY * 2, 'freeze').setScale(1);
        const icon3 = this.add.image(item3.x + 100, item3.y - 100, 'freeze_icon').setScale(0.5);
        const text3 = this.add.text(-w * 0.05, startY + spacingY * 2, 'зупиняє всі предмети на 5 секунд', textStyle).setOrigin(0, 0.5);

        this.contentContainer.add([item1, text1, item2, icon2, text2, item3, icon3, text3]);
    }
}
