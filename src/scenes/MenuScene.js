export default class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    preload() {
        this.load.image('bg_menu', 'assets/start_menu/background_menu.webp');
        this.load.image('btn_play', 'assets/start_menu/ui_btn_play.png');
        this.load.image('logo', 'assets/start_menu/Main_Name.png');
        this.load.image('sunlight', 'assets/fx/light_REWARD.webp');
        this.load.image('fx_sparkle', 'assets/gameplay/fx_sparkle.png');

        this.load.audio('menu_music', 'assets/audio/menu_music.mp3');
    }

    create() {
        // Start menu music on first user interaction to satisfy autoplay policies
        this.input.once('pointerdown', () => {
            if (!this.sound.get('menu_music')) {
                this.sound.play('menu_music', { loop: true, volume: 0.5 });
            } else if (!this.sound.get('menu_music').isPlaying) {
                this.sound.play('menu_music', { loop: true, volume: 0.5 });
            }
        });

        const { width, height } = this.cameras.main;
        const centerX = width / 2;
        const centerY = height / 2;

        // 1. Background
        const bg = this.add.image(centerX, centerY, 'bg_menu');
        bg.setDisplaySize(width, height);

        // 2. Sunlight FX (Behind Logo)
        const sunlight = this.add.image(centerX, centerY * 0.69, 'sunlight');
        sunlight.setAlpha(0.6);
        sunlight.setDisplaySize(width * 2.5, width * 2.5); // Bigger sunlight

        // Rotation tween for sunlight
        this.tweens.add({
            targets: sunlight,
            angle: 360,
            duration: 10000,
            repeat: -1
        });

        // 2b. Sparkles (Behind Logo)
        const particles = this.add.particles(centerX, centerY * 0.7, 'fx_sparkle', {
            speed: { min: 50, max: 150 },
            scale: { start: 0.6, end: 0 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 2000,
            blendMode: 'ADD',
            frequency: 100,
            quantity: 2,
            gravityY: 0
        });

        // 3. Logo
        const logo = this.add.image(centerX, centerY * 0.7, 'logo');
        // Scale logo if it's too wide (max width ~85% of screen)
        const maxLogoWidth = width * 0.85;
        if (logo.width > maxLogoWidth) {
            logo.setDisplaySize(maxLogoWidth, logo.height * (maxLogoWidth / logo.width));
        }

        // 4. Play Button
        // 4. Play Button
        const btn = this.add.image(centerX, height * 0.8, 'btn_play')
            .setInteractive({ useHandCursor: true });

        // Target button width ~45% of screen
        const targetBtnWidth = width * 0.45;
        const btnScale = targetBtnWidth / btn.width;
        btn.setScale(btnScale);

        // Button interactions (Smooth, slight animations)
        btn.on('pointerover', () => {
            this.tweens.add({
                targets: btn,
                scaleX: btnScale * 1.05, // Slightly bigger
                scaleY: btnScale * 1.05,
                duration: 100,           // 100ms makes it quick but smooth
                ease: 'Power1'
            });
        });

        btn.on('pointerout', () => {
            this.tweens.add({
                targets: btn,
                scaleX: btnScale,        // Back to normal size
                scaleY: btnScale,
                duration: 100,
                ease: 'Power1'
            });
        });

        btn.on('pointerdown', () => {
            btn.setAlpha(0.8);
        });

        btn.on('pointerup', () => {
            btn.setAlpha(1);

            // Start fade out transition
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('TutorialScene');
            });
        });

        // Logo idle animation (floating)
        this.tweens.add({
            targets: [logo, sunlight],
            y: logo.y - 20,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });
    }
}
