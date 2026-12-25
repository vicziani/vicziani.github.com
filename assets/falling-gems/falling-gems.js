(() => {
    'use strict';

    // A képek a szkript mellett vannak, így az bármelyik oldalba beágyazható
    const BASE_URL = document.currentScript.src;

    /** A 9x9-es tábla. A pozíciók {column, row} objektumok, a kövek 1-től számozottak. */
    class Board {

        static SIZE = 9;
        static EMPTY = 0;

        static #LINE_LENGTH = 5;
        static #LINE_DIRECTIONS = [[1, 0], [0, 1], [1, 1], [-1, 1]];

        #cells = Array.from({ length: Board.SIZE }, () => Array(Board.SIZE).fill(Board.EMPTY));

        static contains({ column, row }) {
            return column >= 0 && column < Board.SIZE && row >= 0 && row < Board.SIZE;
        }

        static positions() {
            return Array.from({ length: Board.SIZE * Board.SIZE }, (_, i) => ({
                column: Math.floor(i / Board.SIZE),
                row: i % Board.SIZE,
            }));
        }

        gemAt({ column, row }) {
            return this.#cells[column][row];
        }

        isEmpty(position) {
            return this.gemAt(position) === Board.EMPTY;
        }

        isFull() {
            return this.#cells.every(column => column.every(gem => gem !== Board.EMPTY));
        }

        clear() {
            this.#cells.forEach(column => column.fill(Board.EMPTY));
        }

        placeGem({ column, row }, gem) {
            this.#cells[column][row] = gem;
        }

        moveGem(from, to) {
            const gem = this.gemAt(from);
            this.placeGem(from, Board.EMPTY);
            this.placeGem(to, gem);
        }

        /** Eltávolítja a legalább öt azonos kőből álló sorokat, és visszaadja az eltávolított kövek számát. */
        removeLines() {
            const toRemove = Board.positions()
                .filter(position => !this.isEmpty(position) && this.#isInLine(position));
            toRemove.forEach(position => this.placeGem(position, Board.EMPTY));
            return toRemove.length;
        }

        #isInLine(position) {
            return Board.#LINE_DIRECTIONS.some(([columnStep, rowStep]) =>
                1 + this.#countSameGems(position, columnStep, rowStep)
                  + this.#countSameGems(position, -columnStep, -rowStep) >= Board.#LINE_LENGTH);
        }

        #countSameGems(start, columnStep, rowStep) {
            const gem = this.gemAt(start);
            let count = 0;
            let actual = { column: start.column + columnStep, row: start.row + rowStep };
            while (Board.contains(actual) && this.gemAt(actual) === gem) {
                count++;
                actual = { column: actual.column + columnStep, row: actual.row + rowStep };
            }
            return count;
        }
    }

    const NEIGHBORS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    /**
     * Szélességi bejárással megkeresi a legrövidebb utat üres cellákon keresztül.
     * A visszaadott út a két végpontot is tartalmazza; üres tömb, ha nincs út.
     */
    function findPath(board, from, to) {
        const key = ({ column, row }) => column * Board.SIZE + row;
        const previous = new Map([[key(from), null]]);
        const queue = [from];

        // A ciklus közben bővülő tömböt a for...of végigjárja
        for (const actual of queue) {
            if (key(actual) === key(to)) {
                const path = [];
                for (let position = actual; position !== null; position = previous.get(key(position))) {
                    path.unshift(position);
                }
                return path;
            }
            for (const [columnStep, rowStep] of NEIGHBORS) {
                const neighbor = { column: actual.column + columnStep, row: actual.row + rowStep };
                if (Board.contains(neighbor) && board.isEmpty(neighbor) && !previous.has(key(neighbor))) {
                    previous.set(key(neighbor), actual);
                    queue.push(neighbor);
                }
            }
        }
        return [];
    }

    /** A játék állapota és szabályai, a megjelenítéstől függetlenül. */
    class Game {

        static GEM_COLORS = 7;

        static #GEMS_PER_DROP = 3;

        #board = new Board();
        #random;
        #selected = null;
        #score = 0;
        #gameOver = false;
        #moving = false;

        /** @param random [0, 1) közötti véletlenszámot adó függvény */
        constructor(random = Math.random) {
            this.#random = random;
            this.#dropGems();
        }

        get selected() {
            return this.#selected;
        }

        get score() {
            return this.#score;
        }

        get gameOver() {
            return this.#gameOver;
        }

        get moving() {
            return this.#moving;
        }

        restart() {
            this.#board.clear();
            this.#selected = null;
            this.#score = 0;
            this.#gameOver = false;
            this.#dropGems();
        }

        gemAt(position) {
            return this.#board.gemAt(position);
        }

        isEmpty(position) {
            return this.#board.isEmpty(position);
        }

        select(position) {
            if (this.isEmpty(position)) {
                throw new Error(`Üres cella nem választható ki: ${position.column}, ${position.row}`);
            }
            this.#selected = position;
        }

        clearSelection() {
            this.#selected = null;
        }

        /** Megkezdi a kiválasztott kő mozgatását; üres tömböt ad vissza, ha a cél nem érhető el. */
        startMove(target) {
            if (this.#selected === null) {
                throw new Error('Nincs kiválasztott kő');
            }
            const path = findPath(this.#board, this.#selected, target);
            if (path.length > 0) {
                this.#selected = null;
                this.#moving = true;
            }
            return path;
        }

        moveGem(from, to) {
            this.#board.moveGem(from, to);
        }

        finishMove() {
            const removed = this.#board.removeLines();
            this.#score += removed;
            if (removed === 0) {
                this.#dropGems();
            }
            this.#score += this.#board.removeLines();
            this.#moving = false;
        }

        #dropGems() {
            for (let i = 0; i < Game.#GEMS_PER_DROP && !this.#board.isFull(); i++) {
                this.#board.placeGem(this.#randomEmptyPosition(), this.#randomInt(Game.GEM_COLORS) + 1);
            }
            if (this.#board.isFull()) {
                this.#gameOver = true;
            }
        }

        #randomEmptyPosition() {
            const empty = Board.positions().filter(position => this.isEmpty(position));
            return empty[this.#randomInt(empty.length)];
        }

        #randomInt(bound) {
            return Math.floor(this.#random() * bound);
        }
    }

    /** Kirajzolja a játékot a canvasra, és a képpontokat a tábla celláira képezi le. */
    class GameView {

        static #BOARD_OFFSET = 10;
        static #CELL_SIZE = 20;
        static #BACKGROUND_NAMES = ['GemBack', 'GemBack1', 'GemBack2', 'GemBack3', 'GemBack4'];

        #canvas;
        #context;
        #game;
        #images;
        #backgroundIndex = 0;

        constructor(canvas, game, images) {
            this.#canvas = canvas;
            this.#context = canvas.getContext('2d');
            this.#game = game;
            this.#images = images;
        }

        static async loadImages() {
            const loadAll = names => Promise.all(names.map(GameView.#loadImage));
            const [backgrounds, gems, gameOver] = await Promise.all([
                loadAll(GameView.#BACKGROUND_NAMES),
                loadAll(Array.from({ length: Game.GEM_COLORS }, (_, i) => String(i))),
                GameView.#loadImage('YouLoose'),
            ]);
            return { backgrounds, gems, gameOver };
        }

        static #loadImage(name) {
            return new Promise((resolve, reject) => {
                const image = new Image();
                image.onload = () => resolve(image);
                image.onerror = () => reject(new Error(`Hiányzó kép: ${name}.gif`));
                image.src = new URL(`${name}.gif`, BASE_URL).href;
            });
        }

        /** Az egéresemény alatti cella, vagy null, ha az esemény a táblán kívül történt. */
        positionAt(event) {
            // A canvas a keskeny kijelzőkön kicsinyítve jelenik meg
            const bounds = this.#canvas.getBoundingClientRect();
            const x = (event.clientX - bounds.left) * this.#canvas.width / bounds.width;
            const y = (event.clientY - bounds.top) * this.#canvas.height / bounds.height;
            const position = {
                column: Math.floor((x - GameView.#BOARD_OFFSET) / GameView.#CELL_SIZE),
                row: Math.floor((y - GameView.#BOARD_OFFSET) / GameView.#CELL_SIZE),
            };
            return Board.contains(position) ? position : null;
        }

        nextBackground() {
            this.#backgroundIndex = (this.#backgroundIndex + 1) % this.#images.backgrounds.length;
            this.paint();
        }

        paint() {
            const context = this.#context;
            context.drawImage(this.#images.backgrounds[this.#backgroundIndex], 0, 0);
            if (this.#game.gameOver) {
                context.drawImage(this.#images.gameOver, GameView.#BOARD_OFFSET, GameView.#BOARD_OFFSET);
            } else {
                this.#paintGems();
                this.#paintSelection();
            }
            context.font = 'bold 16px sans-serif';
            context.fillStyle = '#333';
            context.fillText(`Pontszám: ${this.#game.score}`, 220, 180);
        }

        #paintGems() {
            for (const position of Board.positions()) {
                if (!this.#game.isEmpty(position)) {
                    const image = this.#images.gems[this.#game.gemAt(position) - 1];
                    this.#context.drawImage(image,
                        GameView.#toPixel(position.column) + 3, GameView.#toPixel(position.row) + 3);
                }
            }
        }

        #paintSelection() {
            const selected = this.#game.selected;
            if (selected !== null) {
                // A fél képpontos eltolástól lesz éles az egy képpont vastag vonal
                this.#context.strokeStyle = '#333';
                this.#context.strokeRect(
                    GameView.#toPixel(selected.column) + 16.5, GameView.#toPixel(selected.row) + 16.5, 2, 2);
            }
        }

        static #toPixel(index) {
            return GameView.#BOARD_OFFSET + index * GameView.#CELL_SIZE;
        }
    }

    const STEP_DELAY_MS = 50;

    function animateMove(game, view, path) {
        let index = 0;
        const timer = setInterval(() => {
            game.moveGem(path[index], path[index + 1]);
            index++;
            if (index === path.length - 1) {
                clearInterval(timer);
                game.finishMove();
            }
            view.paint();
        }, STEP_DELAY_MS);
    }

    function cellPressed(game, view, position) {
        const selected = game.selected;
        if (selected === null) {
            if (!game.isEmpty(position)) {
                game.select(position);
            }
        } else if (selected.column === position.column && selected.row === position.row) {
            game.clearSelection();
        } else if (game.isEmpty(position)) {
            const path = game.startMove(position);
            if (path.length > 0) {
                animateMove(game, view, path);
            }
        }
        view.paint();
    }

    function boardPressed(game, view, position) {
        if (position === null) {
            view.nextBackground();
        }
        if (game.moving) {
            return;
        }
        if (game.gameOver) {
            game.restart();
            view.paint();
        }
        if (position !== null) {
            cellPressed(game, view, position);
        }
    }

    async function start() {
        const canvas = document.getElementById('game');
        const game = new Game();
        const view = new GameView(canvas, game, await GameView.loadImages());
        canvas.addEventListener('pointerdown', event => boardPressed(game, view, view.positionAt(event)));
        view.paint();
    }

    start();
})();
