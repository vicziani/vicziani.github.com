(() => {
    'use strict';

    const COLUMN_HEIGHT = 4;
    const COLUMN_COUNT = 27;
    const SMALL_BOARD_COUNT = 4;

    const EMPTY_CELL = 0;
    const GRAY_GEM = 1;
    const FIRST_COLORED_GEM = 2;

    const COLOR_COUNT = 3;
    const MIDDLE_COLUMN = Math.floor(COLUMN_COUNT / 2);

    const EVENT_STATE = 'state';
    const EVENT_SMALL_BOARD_FULL = 'smallBoardFull';

    const createColumn = (gem) => Array(COLUMN_HEIGHT).fill(gem);
    const createSmallBoard = () => Array.from({ length: COLUMN_HEIGHT }, () => createColumn(GRAY_GEM));

    /**
     * The rules of the game, independent of the browser UI.
     * Boards are arrays of columns: bigBoard[column][row], smallBoards[board][column][row].
     */
    class GameState extends EventTarget {

        #nextInt;

        /** @param nextInt function returning a random integer between 0 (inclusive) and the bound (exclusive) */
        constructor(nextInt = (bound) => Math.floor(Math.random() * bound)) {
            super();
            this.#nextInt = nextInt;
            this.reset();
        }

        reset() {
            this.smallBoards = Array.from({ length: SMALL_BOARD_COUNT }, createSmallBoard);
            this.selectedSmallBoard = 0;
            this.selectedSmallBoardOffset = 0;

            this.bigBoard = Array.from({ length: COLUMN_COUNT }, () => createColumn(EMPTY_CELL));
            this.firstFilledColumn = -1;
            this.lastFilledColumn = -1;

            this.score = 0;
            this.gameOver = false;
            this.#fireStateChanged();
        }

        dropOntoBigBoard() {
            if (this.firstFilledColumn === 0 && this.lastFilledColumn === COLUMN_COUNT - 1) {
                this.gameOver = true;
            } else {
                this.bigBoard[this.#reserveColumn()] = this.#createRandomColumn();
            }
            this.#fireStateChanged();
        }

        dropOntoSmallBoard() {
            if (this.#isBigBoardEmpty() || !this.#canDrop()) {
                return;
            }

            const target = this.#targetColumn();
            this.bigBoard[MIDDLE_COLUMN].forEach((gem, row) => {
                if (gem !== GRAY_GEM) {
                    target[row] = gem;
                    this.score++;
                }
            });
            this.#removeMiddleColumn();

            if (this.#isSelectedSmallBoardFull()) {
                this.smallBoards[this.selectedSmallBoard] = createSmallBoard();
                this.dispatchEvent(new Event(EVENT_SMALL_BOARD_FULL));
            }
            this.#fireStateChanged();
        }

        selectSmallBoard(index) {
            if (this.selectedSmallBoard !== index) {
                this.selectedSmallBoard = index;
                this.#fireStateChanged();
            }
        }

        rotateSmallBoard() {
            const board = this.smallBoards[this.selectedSmallBoard];
            this.smallBoards[this.selectedSmallBoard] = board.map((_, column) =>
                board.map((_, row) => board[row][COLUMN_HEIGHT - 1 - column]));
            this.#fireStateChanged();
        }

        moveSmallBoardLeft() {
            if (this.selectedSmallBoardOffset > 0) {
                this.selectedSmallBoardOffset--;
                this.#fireStateChanged();
            }
        }

        moveSmallBoardRight() {
            if (this.selectedSmallBoardOffset < COLUMN_HEIGHT - 1) {
                this.selectedSmallBoardOffset++;
                this.#fireStateChanged();
            }
        }

        // The middle column must stay filled, so the big board cannot be moved past it.

        moveBigBoardLeft() {
            if (this.firstFilledColumn > 0 && this.lastFilledColumn !== MIDDLE_COLUMN) {
                this.bigBoard.push(this.bigBoard.shift());
                this.firstFilledColumn--;
                this.lastFilledColumn--;
                this.#fireStateChanged();
            }
        }

        moveBigBoardRight() {
            if (!this.#isBigBoardEmpty()
                    && this.lastFilledColumn < COLUMN_COUNT - 1
                    && this.firstFilledColumn !== MIDDLE_COLUMN) {
                this.bigBoard.unshift(this.bigBoard.pop());
                this.firstFilledColumn++;
                this.lastFilledColumn++;
                this.#fireStateChanged();
            }
        }

        #isBigBoardEmpty() {
            return this.firstFilledColumn === -1;
        }

        /** Extends the filled range on its shorter side, and returns the index of the new column. */
        #reserveColumn() {
            if (this.#isBigBoardEmpty()) {
                this.firstFilledColumn = MIDDLE_COLUMN;
                this.lastFilledColumn = MIDDLE_COLUMN;
                return MIDDLE_COLUMN;
            }
            if (MIDDLE_COLUMN - this.firstFilledColumn < this.lastFilledColumn - MIDDLE_COLUMN) {
                return --this.firstFilledColumn;
            }
            return ++this.lastFilledColumn;
        }

        #createRandomColumn() {
            const color = this.#nextInt(COLOR_COUNT) + FIRST_COLORED_GEM;
            const gemCount = this.#nextInt(COLUMN_HEIGHT) + 1;
            const column = createColumn(GRAY_GEM).fill(color, 0, gemCount);

            // Fisher-Yates shuffle
            for (let i = column.length - 1; i > 0; i--) {
                const j = this.#nextInt(i + 1);
                [column[i], column[j]] = [column[j], column[i]];
            }
            return column;
        }

        /** The column of the selected small board which is under the middle column of the big board. */
        #targetColumn() {
            return this.smallBoards[this.selectedSmallBoard][COLUMN_HEIGHT - 1 - this.selectedSmallBoardOffset];
        }

        #canDrop() {
            const target = this.#targetColumn();
            return this.bigBoard[MIDDLE_COLUMN].every((gem, row) => gem === GRAY_GEM || target[row] === GRAY_GEM);
        }

        /** Removes the middle column, and closes the gap from the longer side. */
        #removeMiddleColumn() {
            const { firstFilledColumn: first, lastFilledColumn: last } = this;
            const closeFromRight = MIDDLE_COLUMN - first <= last - MIDDLE_COLUMN;

            this.bigBoard.splice(MIDDLE_COLUMN, 1);
            this.bigBoard.splice(closeFromRight ? last : first, 0, createColumn(EMPTY_CELL));

            if (first === last) {
                this.firstFilledColumn = -1;
                this.lastFilledColumn = -1;
            } else if (closeFromRight) {
                this.lastFilledColumn--;
            } else {
                this.firstFilledColumn++;
            }
        }

        #isSelectedSmallBoardFull() {
            return this.smallBoards[this.selectedSmallBoard].flat().every((gem) => gem !== GRAY_GEM);
        }

        #fireStateChanged() {
            this.dispatchEvent(new Event(EVENT_STATE));
        }
    }

    /** Rectangle on the background image, both corners are inclusive. */
    class GameRectangle {

        static SMALL_BOARDS = [
            new GameRectangle(185, 114, 217, 145),
            new GameRectangle(383, 114, 415, 145),
            new GameRectangle(185, 150, 217, 182),
            new GameRectangle(383, 150, 415, 182),
        ];

        static BIG_BOARD_LEFT = new GameRectangle(64, 20, 84, 84);
        static BIG_BOARD_RIGHT = new GameRectangle(516, 20, 546, 84);

        static SMALL_BOARD_LEFT = new GameRectangle(217, 116, 244, 179);
        static SMALL_BOARD_RIGHT = new GameRectangle(357, 116, 383, 180);

        static ROTATE = new GameRectangle(244, 115, 356, 180);
        static DROP = new GameRectangle(292, 20, 308, 84);

        static BIG_BOARD = new GameRectangle(84, 20, 515, 83);
        static SELECTED_SMALL_BOARD = new GameRectangle(244, 116, 355, 179);

        constructor(x1, y1, x2, y2) {
            Object.assign(this, { x1, y1, x2, y2 });
        }

        contains(x, y) {
            return x >= this.x1 && x <= this.x2 && y >= this.y1 && y <= this.y2;
        }
    }

    const GAME_WIDTH = 600;
    const GAME_HEIGHT = 200;

    const BIG_GEM_SIZE = 16;
    const SMALL_GEM_SIZE = 8;

    const SCORE_X = 10;
    const SCORE_Y = 190;

    const GAME_OVER_MESSAGE = 'You lose!';

    /** Fill, highlight and shadow colors of a raised 3D rectangle. */
    function createPalette(...rgb) {
        const scale = (factor) => `rgb(${rgb.map((c) => Math.min(255, Math.floor(c * factor))).join(', ')})`;
        return { fill: scale(1), light: scale(1 / 0.7), shadow: scale(0.7) };
    }

    const GEM_COLORS = {
        1: { normal: createPalette(200, 200, 200), dark: createPalette(150, 150, 150) },
        2: { normal: createPalette(200, 0, 0), dark: createPalette(150, 0, 0) },
        3: { normal: createPalette(0, 200, 0), dark: createPalette(0, 150, 0) },
        4: { normal: createPalette(0, 0, 200), dark: createPalette(0, 0, 150) },
    };

    class GameRenderer {

        #context;
        #background;

        constructor(canvas, background) {
            this.#background = background;
            this.#context = canvas.getContext('2d');
            // The canvas has a higher resolution than the coordinate system of the game
            this.#context.scale(canvas.width / GAME_WIDTH, canvas.height / GAME_HEIGHT);
            this.#context.imageSmoothingEnabled = false;
        }

        draw(gameState) {
            this.#context.drawImage(this.#background, 0, 0, GAME_WIDTH, GAME_HEIGHT);
            if (gameState.gameOver) {
                this.#drawGameOverMessage();
            } else {
                const { x1, y1 } = GameRectangle.BIG_BOARD;
                this.#drawBoard(gameState.bigBoard, x1, y1, BIG_GEM_SIZE);
            }
            this.#drawSelectedSmallBoard(gameState);
            this.#drawSmallBoards(gameState);
            this.#drawScore(gameState.score);
        }

        #drawSelectedSmallBoard(gameState) {
            const { x1, y1 } = GameRectangle.SELECTED_SMALL_BOARD;
            const x = x1 + gameState.selectedSmallBoardOffset * BIG_GEM_SIZE;
            this.#drawBoard(gameState.smallBoards[gameState.selectedSmallBoard], x, y1, BIG_GEM_SIZE);
        }

        #drawSmallBoards(gameState) {
            gameState.smallBoards.forEach((board, index) => {
                const { x1, y1 } = GameRectangle.SMALL_BOARDS[index];
                const shade = index === gameState.selectedSmallBoard ? 'dark' : 'normal';
                this.#drawBoard(board, x1, y1, SMALL_GEM_SIZE, shade);
            });
        }

        #drawBoard(board, x, y, gemSize, shade = 'normal') {
            board.forEach((column, i) => column.forEach((gem, j) => {
                if (gem !== EMPTY_CELL) {
                    this.#drawGem(x + i * gemSize, y + j * gemSize, gemSize, GEM_COLORS[gem][shade]);
                }
            }));
        }

        #drawGem(x, y, size, { fill, light, shadow }) {
            const context = this.#context;
            context.fillStyle = shadow;
            context.fillRect(x, y, size, size);
            context.fillStyle = light;
            context.fillRect(x, y, size - 1, 1);
            context.fillRect(x, y, 1, size);
            context.fillStyle = fill;
            context.fillRect(x + 1, y + 1, size - 2, size - 2);
        }

        #drawGameOverMessage() {
            const context = this.#context;
            const { x1, y1, x2, y2 } = GameRectangle.BIG_BOARD;
            const x = (x1 + x2 + 1) / 2;
            const y = (y1 + y2 + 1) / 2;

            context.save();
            context.font = 'bold 34px sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = 'rgb(192, 192, 192)';
            context.fillText(GAME_OVER_MESSAGE, x + 2, y + 2);
            context.fillStyle = 'black';
            context.fillText(GAME_OVER_MESSAGE, x, y);
            context.restore();
        }

        #drawScore(score) {
            this.#context.font = '12px sans-serif';
            this.#context.fillStyle = 'white';
            this.#context.fillText(`Score: ${score}`, SCORE_X, SCORE_Y);
        }
    }

    /** Translates key presses and clicks to the user actions of the game. */
    class GameInputController {

        #gameState;
        #restartAction;

        constructor(gameState, restartAction) {
            this.#gameState = gameState;
            this.#restartAction = restartAction;
        }

        /** @returns {boolean} whether the key belongs to the game */
        handleKeyPress({ key, code, shiftKey }) {
            const gameState = this.#gameState;

            if (gameState.gameOver) {
                if (key === 'Enter' || key === ' ') {
                    this.#restartAction();
                    return true;
                }
                return false;
            }

            switch (key) {
                case 'ArrowLeft':
                    shiftKey ? gameState.moveBigBoardLeft() : gameState.moveSmallBoardLeft();
                    return true;
                case 'ArrowRight':
                    shiftKey ? gameState.moveBigBoardRight() : gameState.moveSmallBoardRight();
                    return true;
                case 'ArrowUp':
                    gameState.rotateSmallBoard();
                    return true;
                case 'ArrowDown':
                case ' ':
                    gameState.dropOntoSmallBoard();
                    return true;
            }

            // The code is needed too, as the key is not a digit when Shift is pressed
            const digit = /^[1-4]$/.test(key) ? key : code.match(/^Digit([1-4])$/)?.[1];
            if (digit) {
                gameState.selectSmallBoard(Number(digit) - 1);
                return true;
            }
            return false;
        }

        handleMouseClick(x, y) {
            const gameState = this.#gameState;

            if (gameState.gameOver) {
                this.#restartAction();
                return;
            }

            const smallBoard = GameRectangle.SMALL_BOARDS.findIndex((rectangle) => rectangle.contains(x, y));
            if (smallBoard !== -1) {
                gameState.selectSmallBoard(smallBoard);
            } else if (GameRectangle.BIG_BOARD_LEFT.contains(x, y)) {
                gameState.moveBigBoardLeft();
            } else if (GameRectangle.BIG_BOARD_RIGHT.contains(x, y)) {
                gameState.moveBigBoardRight();
            } else if (GameRectangle.ROTATE.contains(x, y)) {
                gameState.rotateSmallBoard();
            } else if (GameRectangle.SMALL_BOARD_LEFT.contains(x, y)) {
                gameState.moveSmallBoardLeft();
            } else if (GameRectangle.SMALL_BOARD_RIGHT.contains(x, y)) {
                gameState.moveSmallBoardRight();
            } else if (GameRectangle.DROP.contains(x, y)) {
                gameState.dropOntoSmallBoard();
            }
        }
    }

    const INITIAL_DELAY = 4000;
    const DELAY_DECREMENT = 200;
    const SPEED_UP_SCORE_INTERVAL = 50;
    const MINIMUM_DELAY = 200;

    /** Drops a new column onto the big board periodically, faster and faster. */
    class ColumnDropper {

        #gameState;
        #timeoutId;
        #currentDelay = INITIAL_DELAY;
        #onSmallBoardFull = () => this.#speedUp();

        constructor(gameState) {
            this.#gameState = gameState;
        }

        start() {
            this.#gameState.addEventListener(EVENT_SMALL_BOARD_FULL, this.#onSmallBoardFull);
            this.#schedule(0);
        }

        stop() {
            clearTimeout(this.#timeoutId);
            this.#gameState.removeEventListener(EVENT_SMALL_BOARD_FULL, this.#onSmallBoardFull);
        }

        #schedule(delay) {
            this.#timeoutId = setTimeout(() => this.#drop(), delay);
        }

        #drop() {
            this.#gameState.dropOntoBigBoard();
            if (this.#gameState.gameOver) {
                this.stop();
            } else {
                this.#schedule(this.#currentDelay);
            }
        }

        #speedUp() {
            if (this.#gameState.score % SPEED_UP_SCORE_INTERVAL === 0) {
                this.#currentDelay = Math.max(MINIMUM_DELAY, this.#currentDelay - DELAY_DECREMENT);
            }
        }
    }

    function startGame(canvas, background) {
        const gameState = new GameState();
        const gameRenderer = new GameRenderer(canvas, background);
        const gameInputController = new GameInputController(gameState, restartGame);
        let columnDropper = new ColumnDropper(gameState);

        function restartGame() {
            columnDropper.stop();
            gameState.reset();
            columnDropper = new ColumnDropper(gameState);
            columnDropper.start();
        }

        gameState.addEventListener(EVENT_STATE, () => gameRenderer.draw(gameState));

        document.addEventListener('keydown', (event) => {
            // Leave the shortcuts of the browser alone
            if (event.ctrlKey || event.altKey || event.metaKey) {
                return;
            }
            if (gameInputController.handleKeyPress(event)) {
                event.preventDefault();
            }
        });

        canvas.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) {
                return;
            }
            const { left, top, width, height } = canvas.getBoundingClientRect();
            gameInputController.handleMouseClick(
                Math.floor((event.clientX - left) * GAME_WIDTH / width),
                Math.floor((event.clientY - top) * GAME_HEIGHT / height));
        });

        gameRenderer.draw(gameState);
        columnDropper.start();
    }

    const background = new Image();
    background.addEventListener('load', () => startGame(document.getElementById('game'), background));
    // Relative to this script, so the page can be anywhere
    background.src = new URL('GemBack.gif', document.currentScript.src).href;
})();
