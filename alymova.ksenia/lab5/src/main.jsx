import React, {useState, useEffect, useRef} from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const SPEED = 120;

const INITIAL_SNAKE = [
  {x: 10, y: 10},
  {x: 9, y: 10},
  {x: 8, y: 10},
];

const INITIAL_DIRECTION = {x: 1, y: 0};

function createFood(snake) {
  const freeCells = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!snake.some((segment) => segment.x === x && segment.y === y)) {
        freeCells.push({x, y});
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  return freeCells[Math.floor(Math.random() * freeCells.length)];
}

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState(() => createFood(INITIAL_SNAKE));
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const snakeRef = useRef(INITIAL_SNAKE);
  const foodRef = useRef(food);
  const directionRef = useRef(INITIAL_DIRECTION);
  const gameOverRef = useRef(false);

  function restartGame() {
    const newSnake = INITIAL_SNAKE.map((segment) => ({...segment}));

    snakeRef.current = newSnake;
    directionRef.current = INITIAL_DIRECTION;
    foodRef.current = createFood(newSnake);
    gameOverRef.current = false;

    setSnake(newSnake);
    setFood(foodRef.current);
    setScore(0);
    setGameOver(false);
  }

  useEffect(() => {
    function handleKeyDown(event) {
      const key = event.key.toLowerCase();

      const directions = {
        arrowup: {x: 0, y: -1},
        w: {x: 0, y: -1},
        arrowdown: {x: 0, y: 1},
        s: {x: 0, y: 1},
        arrowleft: {x: -1, y: 0},
        a: {x: -1, y: 0},
        arrowright: {x: 1, y: 0},
        d: {x: 1, y: 0},
      };

      const newDirection = directions[key];

      if (!newDirection || gameOverRef.current) {
        return;
      }
      if (key.startsWith('arrow')) {
        event.preventDefault();
      }

      const current = directionRef.current;

      if (newDirection.x === -current.x && newDirection.y === -current.y) {
        return;
      }

      directionRef.current = newDirection;
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (gameOver) {
      return;
    }

    const interval = setInterval(() => {
      const currentSnake = snakeRef.current;
      const direction = directionRef.current;
      const currentFood = foodRef.current;

      const head = currentSnake[0];

      const newHead = {
        x: head.x + direction.x,
        y: head.y + direction.y,
      };

      const ateFood =
        currentFood &&
        newHead.x === currentFood.x &&
        newHead.y === currentFood.y;

      const hitWall =
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE;

      const bodyToCheck = ateFood
        ? currentSnake
        : currentSnake.slice(0, currentSnake.length - 1);

      const hitSelf = bodyToCheck.some((segment) => {
        return segment.x === newHead.x && segment.y === newHead.y;
      });

      if (hitWall || hitSelf) {
        gameOverRef.current = true;
        setGameOver(true);
        return;
      }

      const newSnake = [newHead, ...currentSnake];

      if (!ateFood) {
        newSnake.pop();
      } else {
        setScore((prev) => prev + 10);

        const newFood = createFood(newSnake);
        foodRef.current = newFood;
        setFood(newFood);

        if (!newFood) {
          gameOverRef.current = true;
          setGameOver(true);
        }
      }

      snakeRef.current = newSnake;
      setSnake(newSnake);
    }, SPEED);

    return () => clearInterval(interval);
  }, [gameOver]);

  return (
    <div className="game-container">
      <h1>Змейка</h1>

      <div className="game-info">
        <div data-testid="game-score" className="score">
          Счёт: <span>{score}</span>
        </div>

        <div className="length">
          Длина: <span>{snake.length}</span>
        </div>
      </div>

      <div
        data-testid="game-board"
        className="game-board"
        style={{
          width: GRID_SIZE * CELL_SIZE,
          height: GRID_SIZE * CELL_SIZE,
          gridTemplateColumns: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
          gridTemplateRows: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
        }}
      >
        {snake.map((segment, index) => (
          <div
            key={`${segment.x}-${segment.y}`}
            className={`snake-segment ${index === 0 ? 'snake-head' : ''}`}
            style={{
              gridColumn: segment.x + 1,
              gridRow: segment.y + 1,
            }}
          />
        ))}

        {food && (
          <div
            className="food"
            style={{
              gridColumn: food.x + 1,
              gridRow: food.y + 1,
            }}
          />
        )}

        {gameOver && (
          <div className="game-over">
            <h2>{food === null ? 'Победа!' : 'Игра окончена!'}</h2>
            <p>Ваш счёт: {score}</p>
          </div>
        )}
      </div>

      <button
        data-testid="game-restart"
        className="restart-button"
        onClick={restartGame}
      >
        Новая игра
      </button>

      <div className="controls">
        <p>Управление: WASD или стрелки</p>
        <p>Собирайте еду и избегайте столкновений!</p>
      </div>
    </div>
  );
}

const rootElement = document.querySelector('[data-testid="app"]');

if (!rootElement) {
  throw new Error('Root element was not found');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
