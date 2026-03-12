/**
 * InputManager — Captures raw keyboard and pointer input.
 * Emits semantic movement events rather than directly mutating anything.
 *
 * SOLID: Single Responsibility — owns only input.
 *        Dependency Inversion — callers depend on emitted events, not this class.
 */
export default class InputManager {
    /** @param {Phaser.Scene} scene */
    constructor(scene) {
        this._scene = scene;

        // Keyboard
        this._cursors = scene.input.keyboard.createCursorKeys();
        this._wasd = {
            up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            down: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        };

        // Touch / Pointer
        this._isDragging = false;
        this._targetX = 0;
        this._targetY = 0;

        scene.input.on('pointerdown', (p) => {
            this._isDragging = true;
            this._targetX = p.x;
            this._targetY = p.y;
        });
        scene.input.on('pointermove', (p) => {
            if (this._isDragging) {
                this._targetX = p.x;
                this._targetY = p.y;
            }
        });
        scene.input.on('pointerup', () => { this._isDragging = false; });
    }

    /**
     * Poll input and emit a 'moveDirection' event on the scene bus.
     * @param {number} charX - current character X (needed for touch delta)
     * @param {number} charY - current character Y
     */
    poll(charX, charY) {
        // Safety catch: if no pointers are physically down, cancel dragging.
        // This prevents the character from being stuck moving after resuming from a pause.
        const pointer = this._scene.input.activePointer;
        const p1 = this._scene.input.pointer1;
        const p2 = this._scene.input.pointer2;
        const isAnyDown = pointer.isDown || (p1 && p1.isDown) || (p2 && p2.isDown);
        if (this._isDragging && !isAnyDown) {
            this._isDragging = false;
        }

        const c = this._cursors;
        const w = this._wasd;

        let dx = 0, dy = 0;
        let active = false;

        if (c.left.isDown || w.left.isDown) { dx = -1; active = true; this._isDragging = false; }
        if (c.right.isDown || w.right.isDown) { dx = 1; active = true; this._isDragging = false; }
        if (c.up.isDown || w.up.isDown) { dy = -1; active = true; this._isDragging = false; }
        if (c.down.isDown || w.down.isDown) { dy = 1; active = true; this._isDragging = false; }

        if (!active && this._isDragging) {
            const dist = Phaser.Math.Distance.Between(charX, charY, this._targetX, this._targetY);
            if (dist > 10) {
                dx = this._targetX - charX;
                dy = this._targetY - charY;
                active = true;
            } else {
                this._isDragging = false;
            }
        }

        if (active) {
            // Normalize
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len > 0) { dx /= len; dy /= len; }
            this._scene.events.emit('moveDirection', dx, dy);
        } else {
            this._scene.events.emit('moveDirection', 0, 0);
        }
    }

    destroy() {
        this._scene.input.off('pointerdown');
        this._scene.input.off('pointermove');
        this._scene.input.off('pointerup');
    }
}
