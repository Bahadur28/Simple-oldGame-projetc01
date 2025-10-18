class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        this.finalScoreElement = document.getElementById('finalScore');
        this.gameOverScreen = document.getElementById('gameOver');
        
        // Game variables
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        this.snake = [];
        this.food = {};
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.gameRunning = false;
        this.gameSpeed = 150;
        this.soundEnabled = true;
        
        // Initialize game
        this.init();
        this.setupEventListeners();
        this.updateHighScoreDisplay();
    }

    init() {
        // Initialize snake
        this.snake = [
            {x: 10, y: 10},
            {x: 9, y: 10},
            {x: 8, y: 10}
        ];

        // Initialize food
        this.generateFood();

        // Reset direction and score
        this.dx = 1;
        this.dy = 0;
        this.score = 0;
        this.updateScoreDisplay();

        // Draw initial state
        this.draw();
    }

    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', this.handleKeyPress.bind(this));

        // Button event listeners
        document.getElementById('startBtn').addEventListener('click', this.startGame.bind(this));
        document.getElementById('pauseBtn').addEventListener('click', this.pauseGame.bind(this));
        document.getElementById('resetBtn').addEventListener('click', this.resetGame.bind(this));
        document.getElementById('restartBtn').addEventListener('click', this.restartGame.bind(this));
        document.getElementById('soundBtn').addEventListener('click', this.toggleSound.bind(this));

        // Difficulty buttons
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setDifficulty(e.target);
            });
        });

        // Touch controls for mobile
        this.setupTouchControls();
    }

    setupTouchControls() {
        let touchStartX = 0;
        let touchStartY = 0;

        this.canvas.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            e.preventDefault();
        });

        this.canvas.addEventListener('touchmove', (e) => {
            if (!this.gameRunning) return;
            
            const touchEndX = e.touches[0].clientX;
            const touchEndY = e.touches[0].clientY;
            
            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;
            
            if (Math.abs(diffX) > Math.abs(diffY)) {
                // Horizontal swipe
                if (diffX > 0 && this.dx !== -1) {
                    this.dx = 1;
                    this.dy = 0;
                } else if (diffX < 0 && this.dx !== 1) {
                    this.dx = -1;
                    this.dy = 0;
                }
            } else {
                // Vertical swipe
                if (diffY > 0 && this.dy !== -1) {
                    this.dx = 0;
                    this.dy = 1;
                } else if (diffY < 0 && this.dy !== 1) {
                    this.dx = 0;
                    this.dy = -1;
                }
            }
            
            e.preventDefault();
        });
    }

    handleKeyPress(event) {
        if (!this.gameRunning) return;

        const key = event.key;
        const goingUp = this.dy === -1;
        const goingDown = this.dy === 1;
        const goingRight = this.dx === 1;
        const goingLeft = this.dx === -1;

        switch(key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                if (!goingDown) {
                    this.dx = 0;
                    this.dy = -1;
                }
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                if (!goingUp) {
                    this.dx = 0;
                    this.dy = 1;
                }
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                if (!goingRight) {
                    this.dx = -1;
                    this.dy = 0;
                }
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                if (!goingLeft) {
                    this.dx = 1;
                    this.dy = 0;
                }
                break;
        }
    }

    startGame() {
        if (!this.gameRunning) {
            this.gameRunning = true;
            this.gameLoop = setInterval(this.update.bind(this), this.gameSpeed);
            this.playSound('start');
        }
    }

    pauseGame() {
        if (this.gameRunning) {
            this.gameRunning = false;
            clearInterval(this.gameLoop);
            this.playSound('pause');
        }
    }

    resetGame() {
        this.pauseGame();
        this.init();
        this.gameOverScreen.style.display = 'none';
        this.playSound('reset');
    }

    restartGame() {
        this.resetGame();
        this.startGame();
    }

    setDifficulty(button) {
        // Remove active class from all buttons
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Add active class to clicked button
        button.classList.add('active');
        
        // Set game speed
        this.gameSpeed = parseInt(button.getAttribute('data-speed'));
        
        // Restart game with new speed if game is running
        if (this.gameRunning) {
            this.pauseGame();
            this.startGame();
        }
        
        this.playSound('click');
    }

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const soundBtn = document.getElementById('soundBtn');
        const icon = soundBtn.querySelector('i');
        
        if (this.soundEnabled) {
            icon.className = 'fas fa-volume-up';
            soundBtn.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
        } else {
            icon.className = 'fas fa-volume-mute';
            soundBtn.style.background = 'linear-gradient(135deg, #95a5a6, #7f8c8d)';
        }
        
        this.playSound('click');
    }

    playSound(type) {
        if (!this.soundEnabled) return;

        // Create audio context for sound effects
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        switch(type) {
            case 'eat':
                this.createEatSound(audioContext);
                break;
            case 'gameOver':
                this.createGameOverSound(audioContext);
                break;
            case 'start':
                this.createStartSound(audioContext);
                break;
            case 'click':
                this.createClickSound(audioContext);
                break;
        }
    }

    createEatSound(audioContext) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        oscillator.stop(audioContext.currentTime + 0.3);
    }

    createGameOverSound(audioContext) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(220, audioContext.currentTime); // A3
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        
        oscillator.start();
        oscillator.frequency.exponentialRampToValueAtTime(110, audioContext.currentTime + 0.5); // A2
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    createStartSound(audioContext) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(330, audioContext.currentTime); // E4
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        
        oscillator.start();
        oscillator.frequency.exponentialRampToValueAtTime(440, audioContext.currentTime + 0.2); // A4
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        oscillator.stop(audioContext.currentTime + 0.2);
    }

    createClickSound(audioContext) {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
        oscillator.stop(audioContext.currentTime + 0.1);
    }

    update() {
        if (!this.gameRunning) return;

        // Move snake
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        this.snake.unshift(head);

        // Check if snake ate food
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateScoreDisplay();
            this.generateFood();
            this.playSound('eat');
            
            // Add score pop animation
            this.scoreElement.classList.add('score-pop');
            setTimeout(() => {
                this.scoreElement.classList.remove('score-pop');
            }, 300);
        } else {
            this.snake.pop();
        }

        // Check game over conditions
        if (this.checkCollision()) {
            this.gameOver();
            return;
        }

        this.draw();
    }

    checkCollision() {
        const head = this.snake[0];

        // Wall collision
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            return true;
        }

        // Self collision
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }

        return false;
    }

    gameOver() {
        this.gameRunning = false;
        clearInterval(this.gameLoop);
        
        // Update high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.updateHighScoreDisplay();
        }
        
        // Show game over screen
        this.finalScoreElement.textContent = this.score;
        this.gameOverScreen.style.display = 'block';
        
        this.playSound('gameOver');
    }

    generateFood() {
        this.food = {
            x: Math.floor(Math.random() * this.tileCount),
            y: Math.floor(Math.random() * this.tileCount)
        };

        // Make sure food doesn't appear on snake
        for (let segment of this.snake) {
            if (segment.x === this.food.x && segment.y === this.food.y) {
                this.generateFood();
                break;
            }
        }
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#1a252f';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.drawGrid();

        // Draw snake
        this.snake.forEach((segment, index) => {
            if (index === 0) {
                // Snake head
                this.ctx.fillStyle = '#4CAF50';
                this.ctx.fillRect(segment.x * this.gridSize, segment.y * this.gridSize, this.gridSize, this.gridSize);
                
                // Snake head eyes
                this.ctx.fillStyle = '#000';
                const eyeSize = 3;
                this.ctx.fillRect((segment.x * this.gridSize) + 5, (segment.y * this.gridSize) + 5, eyeSize, eyeSize);
                this.ctx.fillRect((segment.x * this.gridSize) + 12, (segment.y * this.gridSize) + 5, eyeSize, eyeSize);
            } else {
                // Snake body
                this.ctx.fillStyle = '#45a049';
                this.ctx.fillRect(segment.x * this.gridSize, segment.y * this.gridSize, this.gridSize, this.gridSize);
                
                // Snake body pattern
                this.ctx.fillStyle = '#387c3c';
                this.ctx.fillRect(segment.x * this.gridSize + 2, segment.y * this.gridSize + 2, this.gridSize - 4, this.gridSize - 4);
            }
        });

        // Draw food
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.beginPath();
        const centerX = this.food.x * this.gridSize + this.gridSize / 2;
        const centerY = this.food.y * this.gridSize + this.gridSize / 2;
        this.ctx.arc(centerX, centerY, this.gridSize / 2 - 2, 0, 2 * Math.PI);
        this.ctx.fill();
        
        // Food highlight
        this.ctx.fillStyle = '#ff7979';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 3, centerY - 3, 3, 0, 2 * Math.PI);
        this.ctx.fill();
    }

    drawGrid() {
        this.ctx.strokeStyle = '#2c3e50';
        this.ctx.lineWidth = 0.5;
        
        for (let i = 0; i < this.tileCount; i++) {
            for (let j = 0; j < this.tileCount; j++) {
                this.ctx.strokeRect(i * this.gridSize, j * this.gridSize, this.gridSize, this.gridSize);
            }
        }
    }

    updateScoreDisplay() {
        this.scoreElement.textContent = this.score;
    }

    updateHighScoreDisplay() {
        this.highScoreElement.textContent = this.highScore;
    }
}

// Initialize the game when page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new SnakeGame();
    
    // Add some initial animations
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease-in-out';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
    
    console.log('সাপের খেলা শুরু হয়েছে! 🐍');
});