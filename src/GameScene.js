class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        const colors = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        const shapes = ['circle', 'rhombus', 'square'];

        for (const color of colors) {
            for (const shape of shapes) {
                this.load.image(`${color}_${shape}`, `assets/${color}_body_${shape}.png`);
            }
        }

        this.load.image('face_smile_1', 'assets/face_smile_open_eye.png');
        this.load.image('face_smile_2', 'assets/face_smile_closed_eye.png');
        this.load.image('face_smile_3', 'assets/face_smile_open_eye_2.png');
        this.load.image('face_smile_4', 'assets/face_smile_open_eye_3.png');
        this.load.image('face_frown_1', 'assets/face_frown_open_eye.png');
        this.load.image('face_frown_2', 'assets/face_frown_closed_eye.png');
        this.load.image('face_frown_3', 'assets/face_frown_open_eye_2.png');
        this.load.image('face_frown_4', 'assets/face_frown_closed_eye_2.png');
        this.load.image('face_grimace', 'assets/face_grimace_open_eye.png');
    }

    create() {
        this.TOTAL_BODIES = 10;
        this.TIME_LIMIT = 10;
        this.colors = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        this.shapes = ['circle', 'rhombus', 'square'];
        this.expressions = ['smile', 'frown'];

        this.targetExpression = this.expressions[Phaser.Math.Between(0, 1)];
        this.creatures = [];
        this.targetsRemaining = 0;
        this.gameOver = false;

        this.spawnCreatures();
        this.createUI();
        this.startTimer();

        this.input.on('gameobjectdown', (_pointer, gameObject) => {
            if (this.gameOver) return;
            this.handleClick(gameObject);
        });
    }

    spawnCreatures() {
        const positions = this.generatePositions(this.TOTAL_BODIES);

        for (let i = 0; i < this.TOTAL_BODIES; i++) {
            const color = Phaser.Utils.Array.GetRandom(this.colors);
            const shape = Phaser.Utils.Array.GetRandom(this.shapes);
            const expression = Phaser.Utils.Array.GetRandom(this.expressions);
            const variant = Phaser.Math.Between(1, 4);
            const pos = positions[i];

            const container = this.add.container(pos.x, pos.y);

            const body = this.add.image(0, 0, `${color}_${shape}`);
            const faceKey = expression === 'smile' ? `face_smile_${variant}` : `face_frown_${variant}`;
            const face = this.add.image(0, 0, faceKey);

            container.add([body, face]);
            container.setSize(body.width, body.height);
            container.setInteractive();

            container.expression = expression;
            container.color = color;

            if (expression === this.targetExpression) {
                this.targetsRemaining++;
            }

            container.setScale(0);
            this.tweens.add({
                targets: container,
                scale: 1,
                duration: 300,
                delay: i * 60,
                ease: 'Back.easeOut'
            });

            this.creatures.push(container);
        }
    }

    generatePositions(count) {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const margin = 80;
        const topMargin = 100;
        const positions = [];
        const minDist = 120;
        const maxAttempts = 200;

        for (let i = 0; i < count; i++) {
            let placed = false;
            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                const x = Phaser.Math.Between(margin, w - margin);
                const y = Phaser.Math.Between(topMargin, h - margin);
                let tooClose = false;
                for (const pos of positions) {
                    if (Phaser.Math.Distance.Between(x, y, pos.x, pos.y) < minDist) {
                        tooClose = true;
                        break;
                    }
                }
                if (!tooClose) {
                    positions.push({ x, y });
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                positions.push({
                    x: Phaser.Math.Between(margin, w - margin),
                    y: Phaser.Math.Between(topMargin, h - margin)
                });
            }
        }
        return positions;
    }

    createUI() {
        const targetLabel = this.targetExpression === 'smile' ? 'SMILING' : 'FROWNING';
        const targetColor = this.targetExpression === 'smile' ? '#2ecc71' : '#e74c3c';

        this.goalText = this.add.text(400, 20, `Click all the ${targetLabel} faces!`, {
            fontFamily: 'Arial',
            fontSize: '28px',
            fontStyle: 'bold',
            color: targetColor,
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5, 0);

        this.remainingText = this.add.text(400, 58, `Remaining: ${this.targetsRemaining}`, {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#333333'
        }).setOrigin(0.5, 0);

        this.timerText = this.add.text(750, 20, `${this.TIME_LIMIT}`, {
            fontFamily: 'Arial',
            fontSize: '36px',
            fontStyle: 'bold',
            color: '#333333'
        }).setOrigin(0.5, 0);
    }

    startTimer() {
        this.timeLeft = this.TIME_LIMIT;
        this.timerEvent = this.time.addEvent({
            delay: 1000,
            callback: () => {
                this.timeLeft--;
                this.timerText.setText(`${this.timeLeft}`);

                if (this.timeLeft <= 3) {
                    this.timerText.setColor('#e74c3c');
                    this.tweens.add({
                        targets: this.timerText,
                        scale: 1.3,
                        duration: 100,
                        yoyo: true
                    });
                }

                if (this.timeLeft <= 0) {
                    this.timerEvent.remove();
                    this.endGame(false);
                }
            },
            loop: true
        });
    }

    handleClick(gameObject) {
        const container = gameObject;

        if (container.expression === this.targetExpression) {
            this.targetsRemaining--;
            this.remainingText.setText(`Remaining: ${this.targetsRemaining}`);

            this.tweens.add({
                targets: container,
                scaleX: 1.4,
                scaleY: 1.4,
                alpha: 0,
                duration: 250,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    container.destroy();
                }
            });

            if (this.targetsRemaining <= 0) {
                this.timerEvent.remove();
                this.endGame(true);
            }
        } else {
            this.tweens.add({
                targets: container,
                x: container.x - 6,
                duration: 50,
                yoyo: true,
                repeat: 3
            });

            const wrongFlash = this.add.text(container.x, container.y - 50, '✗', {
                fontSize: '32px',
                color: '#e74c3c',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            this.tweens.add({
                targets: wrongFlash,
                y: wrongFlash.y - 30,
                alpha: 0,
                duration: 600,
                onComplete: () => wrongFlash.destroy()
            });
        }
    }

    endGame(won) {
        this.gameOver = true;

        const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6);

        const message = won ? 'YOU WIN!' : 'TIME\'S UP!';
        const color = won ? '#2ecc71' : '#e74c3c';

        const resultText = this.add.text(400, 250, message, {
            fontFamily: 'Arial',
            fontSize: '64px',
            fontStyle: 'bold',
            color: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        resultText.setScale(0);
        this.tweens.add({
            targets: resultText,
            scale: 1,
            duration: 500,
            ease: 'Elastic.easeOut'
        });

        const timeUsed = this.TIME_LIMIT - this.timeLeft;
        const subText = won
            ? `Cleared in ${timeUsed} second${timeUsed !== 1 ? 's' : ''}!`
            : `${this.targetsRemaining} target${this.targetsRemaining !== 1 ? 's' : ''} left`;

        this.add.text(400, 330, subText, {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#cccccc'
        }).setOrigin(0.5);

        const restartBtn = this.add.text(400, 400, '[ Play Again ]', {
            fontFamily: 'Arial',
            fontSize: '28px',
            color: '#ffffff',
            backgroundColor: '#333333',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerover', () => restartBtn.setStyle({ color: '#f1c40f' }));
        restartBtn.on('pointerout', () => restartBtn.setStyle({ color: '#ffffff' }));
        restartBtn.on('pointerdown', () => this.scene.restart());
    }
}
