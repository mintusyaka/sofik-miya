import GameState from '../game/GameState.js';
import InputManager from '../game/InputManager.js';
import PlayerController from '../game/PlayerController.js';
import ItemSpawner from '../game/ItemSpawner.js';
import CollisionHandler from '../game/CollisionHandler.js';
import FXManager from '../game/FXManager.js';
import VictoryHandler from '../game/VictoryHandler.js';

/**
 * GameScene — Thin coordinator. Delegates all responsibilities to domain systems.
 *
 * Responsibilities of THIS file:
 *   1. Preload assets
 *   2. Instantiate + wire systems together
 *   3. Call system update() hooks each frame
 */
export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    // ── Asset Loading ─────────────────────────────────────────────────────────

    preload() {
        this.load.image('bg_gameplay', 'assets/gameplay/background.webp');
        this.load.image('bg_freeze', 'assets/gameplay/background_freeze.webp');

        this.load.image('character', 'assets/gameplay/character.png');
        this.load.image('character_idle', 'assets/gameplay/character_idle.png');
        this.load.image('character_damage', 'assets/gameplay/character-damage.png');

        this.load.image('item_good', 'assets/gameplay/item_good.png');
        this.load.image('item_good_freeze', 'assets/gameplay/item_good_freeze.png');
        this.load.image('item_bad', 'assets/gameplay/item_bad.png');
        this.load.image('item_bad_idle', 'assets/gameplay/item_bad_idle.png');
        this.load.image('item_bad_freeze', 'assets/gameplay/item_bad_freeze.png');
        this.load.image('freeze', 'assets/gameplay/freeze.png');

        this.load.image('fx_collect_good', 'assets/gameplay/fx_collect_good.png');
        this.load.image('fx_collect_bad', 'assets/gameplay/fx_collect_bad.png');
        this.load.image('fx_sparkle', 'assets/gameplay/fx_sparkle.png');

        this.load.image('slow_icon', 'assets/gameplay/ui_timer_icon_slow.png');
        this.load.image('freeze_icon', 'assets/gameplay/ui_timer_icon_freeze.png');
        this.load.image('ui_progress_bar_bg', 'assets/gameplay/ui_progress_bar_bg.png');
        this.load.image('ui_progress_bar_bg_freeze', 'assets/gameplay/ui_progress_bar_bg_freeze.png');
        this.load.image('ui_btn_pause', 'assets/gameplay/ui_btn_pause.png');
        this.load.image('ui_btn_restart', 'assets/gameplay/ui_btn_restart.png');
        this.load.image('reward', 'assets/gameplay/REWARD.png');
        this.load.image('sunlight', 'assets/fx/light_REWARD.webp');
        this.load.image('ui_btn_play', 'assets/start_menu/ui_btn_play.png');
        this.load.image('ui_btn_exit', 'assets/gameplay/ui_btn_exit.png');

        this.load.audio('bgm', 'assets/audio/bgm.wav');
        this.load.audio('collect_good', 'assets/audio/collect_good.mp3');
        this.load.audio('collect_bad', 'assets/audio/collect_bad.wav');
        this.load.audio('freeze', 'assets/audio/freeze.wav');
        this.load.audio('victory', 'assets/audio/victory.mp3');
        this.load.audio('bees_sound', 'assets/audio/bees_sound.mp3');
        this.load.audio('wind', 'assets/audio/wind.mp3');
        this.load.audio('menu_music', 'assets/audio/menu_music.mp3');
    }

    // ── Setup ─────────────────────────────────────────────────────────────────

    create() {
        const { width, height } = this.cameras.main;

        // Background
        this._bg = this.add.image(width / 2, height / 2, 'bg_gameplay')
            .setDisplaySize(width, height);

        this._bgFreeze = this.add.image(width / 2, height / 2, 'bg_freeze')
            .setDisplaySize(width, height)
            .setAlpha(0);
        this._bgFreeze.baseScaleX = this._bgFreeze.scaleX;

        // Systems — order matters for dependency injection
        this._state = new GameState(this);
        this._input = new InputManager(this);
        this._player = new PlayerController(this, this._state);
        this._spawner = new ItemSpawner(this);
        this._fx = new FXManager(this);

        // CollisionHandler needs player + spawner + bgFreeze to wire overlap + freeze swap
        this._collision = new CollisionHandler(this, this._player, this._spawner, this._bgFreeze);

        // VictoryHandler subscribes to 'gameOver' emitted by GameState
        this._victory = new VictoryHandler(this);

        // Cleanup all systems on scene shutdown (restart also triggers shutdown first)
        this.events.on('shutdown', this._cleanup, this);

        // Ensure Menu Music is playing (Manage persistence)
        const music = this.sound.get('menu_music');
        if (!music || !music.isPlaying) {
            this.sound.play('menu_music', { loop: true, volume: 0.5 });
        }

        // Play BGM (Removed by user request)
        // this.sound.play('bgm', { loop: true, volume: 0.3 });

        // Launch HUD
        this.scene.launch('HUDScene');
    }

    _cleanup() {
        this._state && this._state.destroy();
        this._input && this._input.destroy();
        this._player && this._player.destroy();
        this._collision && this._collision.destroy();
        this._fx && this._fx.destroy();
        this._victory && this._victory.destroy();
        this.sound.stopAll();
    }

    // ── Frame ─────────────────────────────────────────────────────────────────

    update(time, delta) {
        if (this._state.gameOver) return;

        // 1. Tick timers (emits 'freezeEnded', 'damageRecovered', 'gameOver')
        this._state.tickTimers(time);

        // 2. Poll input → emits 'moveDirection'
        this._input.poll(this._player.sprite.x, this._player.sprite.y);

        // 3. Apply movement physics
        this._player.update();

        // 4. Sparkle FX when moving
        const vel = this._player.sprite.body.velocity;
        if (vel.lengthSq() > 100) {
            this._fx.emitSparkle(this._player.sprite.x, this._player.sprite.y);
        }

        // 5. Item spawning + wave motion
        this._spawner.trySpawn(time, this._state);
        this._spawner.updateItems(this._state);
    }
}
