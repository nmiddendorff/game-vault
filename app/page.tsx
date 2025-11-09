"use client";

import { useState, useEffect, useCallback, useRef } from "react";

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type Position = { x: number; y: number };
type GameStatus = "playing" | "paused" | "gameOver";

const GRID_SIZE = 20;
const INITIAL_SNAKE: Position[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

const INITIAL_SPEED = 150;
const MIN_SPEED = 50;
const MAX_SPEED = 500;

// Game Over Screen Component
function GameOverScreen({
  score,
  highScore,
  onRestart,
}: {
  score: number;
  highScore: number;
  onRestart: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRestart();
    }, 5000); // Return to main screen after 5 seconds

    return () => clearTimeout(timer);
  }, [onRestart]);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-red-900/90 via-red-800/80 to-black/90 flex items-center justify-center z-50 overflow-hidden">
      {/* Rickroll Video */}
      <div className="absolute inset-0 flex items-center justify-center z-20 px-4">
        <iframe
          width="560"
          height="315"
          src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&loop=1&playlist=dQw4w9WgXcQ&controls=0&modestbranding=1&rel=0"
          title="Rickroll"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full max-w-2xl aspect-video rounded-lg shadow-2xl border-2 border-red-500"
          style={{ maxHeight: "70vh" }}
        ></iframe>
      </div>

      <div className="bg-gradient-to-br from-red-900/95 via-red-800/90 to-red-950/95 backdrop-blur-md border-2 border-red-600 rounded-xl p-8 text-center max-w-md mx-4 shadow-2xl relative z-10">
        <h2 className="text-4xl font-bold text-red-200 mb-4">GAME OVER</h2>
        <p className="text-xl text-red-100 mb-2">
          Final Score: <span className="font-bold text-red-300">{score}</span>
        </p>
        {score === highScore && score > 0 && (
          <p className="text-yellow-300 font-bold mb-4 animate-pulse">
            🏆 NEW HIGH SCORE! 🏆
          </p>
        )}
        <p className="text-sm text-red-200 mt-4">
          Returning to main screen in 5 seconds...
        </p>
        <button
          onClick={onRestart}
          className="mt-6 px-8 py-3 bg-gradient-to-r from-red-700 to-red-800 hover:from-red-800 hover:to-red-900 text-white font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg border-2 border-red-600"
        >
          RESTART NOW
        </button>
      </div>
    </div>
  );
}

// Random emojis for food
const FOOD_EMOJIS = [
  "🍗",
  "🍔",
  "🍕",
  "🌮",
  "🌯",
  "🍟",
  "🍖",
  "🥩",
  "🍣",
  "🍱",
  "🍝",
  "🍜",
  "🍲",
  "🍛",
  "🍙",
  "🍘",
  "🍥",
  "🥟",
  "🥠",
  "🥡",
  "🍤",
  "🍳",
  "🥞",
  "🧇",
  "🥓",
  "🥨",
  "🥯",
  "🥐",
  "🍞",
  "🥖",
  "🧀",
  "🥚",
  "🍳",
  "🥘",
  "🍲",
  "🥗",
  "🥙",
  "🥪",
  "🌭",
  "🍿",
];

export default function Home() {
  const [snake, setSnake] = useState<Position[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Position>({ x: 15, y: 15 });
  const [foodEmoji, setFoodEmoji] = useState<string>(FOOD_EMOJIS[0]);
  const [direction, setDirection] = useState<Direction>("UP");
  const [nextDirection, setNextDirection] = useState<Direction>("UP");
  const [gameStatus, setGameStatus] = useState<GameStatus>("paused");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [showVictoryRoyale, setShowVictoryRoyale] = useState(false);
  const [blockedCells, setBlockedCells] = useState<Position[]>([]);
  const [showJumpscare, setShowJumpscare] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const blockedCellsRef = useRef<Position[]>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Sync blockedCells ref with state
  useEffect(() => {
    blockedCellsRef.current = blockedCells;
  }, [blockedCells]);

  // Load high score from localStorage on mount and initialize food emoji
  useEffect(() => {
    const savedHighScore = localStorage.getItem("snakeHighScore");
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
    // Initialize food emoji
    const randomEmoji =
      FOOD_EMOJIS[Math.floor(Math.random() * FOOD_EMOJIS.length)];
    setFoodEmoji(randomEmoji);
  }, []);

  // Generate random food position and emoji
  const generateFood = useCallback((): {
    position: Position;
    emoji: string;
  } => {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (
      snake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      ) ||
      blockedCells.some(
        (blocked) => blocked.x === newFood.x && blocked.y === newFood.y
      )
    );
    const randomEmoji =
      FOOD_EMOJIS[Math.floor(Math.random() * FOOD_EMOJIS.length)];
    return { position: newFood, emoji: randomEmoji };
  }, [snake, blockedCells]);

  // Check collisions (self-collision and blocked cells, walls wrap around)
  const checkCollision = useCallback(
    (
      head: Position,
      body: Position[],
      blocked: Position[]
    ): { collision: boolean; isBlockedCell: boolean } => {
      // Self collision
      if (
        body.some((segment) => segment.x === head.x && segment.y === head.y)
      ) {
        return { collision: true, isBlockedCell: false };
      }
      // Blocked cell collision
      if (
        blocked.some((blocked) => blocked.x === head.x && blocked.y === head.y)
      ) {
        return { collision: true, isBlockedCell: true };
      }
      return { collision: false, isBlockedCell: false };
    },
    []
  );

  // Wrap position around grid boundaries
  const wrapPosition = useCallback((pos: Position): Position => {
    return {
      x: ((pos.x % GRID_SIZE) + GRID_SIZE) % GRID_SIZE,
      y: ((pos.y % GRID_SIZE) + GRID_SIZE) % GRID_SIZE,
    };
  }, []);

  // Game loop
  useEffect(() => {
    if (gameStatus !== "playing" || showJumpscare) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }

    gameLoopRef.current = setInterval(() => {
      setSnake((prevSnake) => {
        setDirection(nextDirection);
        const head = prevSnake[0];
        let newHead: Position;

        switch (nextDirection) {
          case "UP":
            newHead = { x: head.x, y: head.y - 1 };
            break;
          case "DOWN":
            newHead = { x: head.x, y: head.y + 1 };
            break;
          case "LEFT":
            newHead = { x: head.x - 1, y: head.y };
            break;
          case "RIGHT":
            newHead = { x: head.x + 1, y: head.y };
            break;
        }

        // Wrap around walls
        newHead = wrapPosition(newHead);

        // Check collision (self and blocked cells) using ref for current value
        const collisionResult = checkCollision(
          newHead,
          prevSnake,
          blockedCellsRef.current
        );
        if (collisionResult.collision) {
          if (collisionResult.isBlockedCell) {
            // Show jumpscare for blocked cell collision
            setShowJumpscare(true);
            setTimeout(() => {
              setShowJumpscare(false);
              restartGame();
            }, 5000); // Show rickroll for 5 seconds, then return to main screen
          } else {
            // Regular self-collision, show game over
            setGameStatus("gameOver");
          }
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check if food is eaten
        if (newHead.x === food.x && newHead.y === food.y) {
          const newFoodData = generateFood();
          setFood(newFoodData.position);
          setFoodEmoji(newFoodData.emoji);

          // Block a random cell
          setBlockedCells((prevBlocked) => {
            // Use current snake and food state for generating blocked cell
            const availableCells: Position[] = [];
            for (let x = 0; x < GRID_SIZE; x++) {
              for (let y = 0; y < GRID_SIZE; y++) {
                const pos = { x, y };
                const isSnake = newSnake.some(
                  (segment) => segment.x === pos.x && segment.y === pos.y
                );
                const isFood =
                  newFoodData.position.x === pos.x &&
                  newFoodData.position.y === pos.y;
                const isBlocked = prevBlocked.some(
                  (blocked) => blocked.x === pos.x && blocked.y === pos.y
                );

                if (!isSnake && !isFood && !isBlocked) {
                  availableCells.push(pos);
                }
              }
            }

            if (availableCells.length === 0) {
              return prevBlocked; // No available cells to block
            }

            const newBlockedCell =
              availableCells[Math.floor(Math.random() * availableCells.length)];
            return [...prevBlocked, newBlockedCell];
          });

          setScore((prevScore) => {
            const newScore = prevScore + 1;
            if (newScore > highScore) {
              const newHighScore = newScore;
              setHighScore(newHighScore);
              localStorage.setItem("snakeHighScore", newHighScore.toString());
              // Show Victory Royale message
              setShowVictoryRoyale(true);
              // Hide after 3 seconds
              setTimeout(() => {
                setShowVictoryRoyale(false);
              }, 3000);
            }
            return newScore;
          });
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }, speed);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };
  }, [
    gameStatus,
    nextDirection,
    food,
    speed,
    checkCollision,
    generateFood,
    highScore,
    wrapPosition,
    showJumpscare,
  ]);

  // Handle direction change (used by both keyboard and swipe)
  const handleDirectionChange = useCallback(
    (newDirection: Direction) => {
      if (gameStatus === "gameOver") return;

      // Prevent reversing into itself
      if (
        (newDirection === "UP" && direction === "DOWN") ||
        (newDirection === "DOWN" && direction === "UP") ||
        (newDirection === "LEFT" && direction === "RIGHT") ||
        (newDirection === "RIGHT" && direction === "LEFT")
      ) {
        return;
      }

      setNextDirection(newDirection);
      if (gameStatus === "paused") setGameStatus("playing");
    },
    [direction, gameStatus]
  );

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          handleDirectionChange("UP");
          break;
        case "ArrowDown":
          handleDirectionChange("DOWN");
          break;
        case "ArrowLeft":
          handleDirectionChange("LEFT");
          break;
        case "ArrowRight":
          handleDirectionChange("RIGHT");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [handleDirectionChange]);

  // Touch/swipe handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStartRef.current) return;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const minSwipeDistance = 30; // Minimum distance in pixels to register a swipe

      // Check if swipe distance is sufficient
      if (Math.abs(deltaX) < minSwipeDistance && Math.abs(deltaY) < minSwipeDistance) {
        touchStartRef.current = null;
        return;
      }

      // Determine swipe direction based on which axis has the larger movement
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (deltaX > 0) {
          handleDirectionChange("RIGHT");
        } else {
          handleDirectionChange("LEFT");
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          handleDirectionChange("DOWN");
        } else {
          handleDirectionChange("UP");
        }
      }

      touchStartRef.current = null;
    },
    [handleDirectionChange]
  );

  // Restart game
  const restartGame = () => {
    setSnake(INITIAL_SNAKE);
    setBlockedCells([]);
    blockedCellsRef.current = [];
    const newFoodData = generateFood();
    setFood(newFoodData.position);
    setFoodEmoji(newFoodData.emoji);
    setDirection("UP");
    setNextDirection("UP");
    setGameStatus("paused");
    setScore(0);
    setShowVictoryRoyale(false);
    setShowJumpscare(false);
  };

  // Speed change handler
  const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSpeed = MAX_SPEED - parseInt(e.target.value, 10) + MIN_SPEED;
    setSpeed(newSpeed);
  };

  const speedSliderValue = MAX_SPEED - speed + MIN_SPEED;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A1A2E] via-[#16213E] to-[#0F3460] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Victory Royale Banner */}
        {showVictoryRoyale && (
          <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-8 animate-bounce">
            <div className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 text-black px-8 py-4 rounded-lg shadow-2xl border-4 border-yellow-300 transform rotate-[-2deg]">
              <h2 className="text-4xl md:text-5xl font-black tracking-wider uppercase">
                🏆 VICTORY ROYALE! 🏆
              </h2>
            </div>
          </div>
        )}

        {/* Jumpscare Overlay */}
        {showJumpscare && (
          <div className="fixed inset-0 z-[100] bg-gradient-to-br from-red-900/90 via-red-800/80 to-black/90 flex items-center justify-center overflow-hidden">
            {/* Rickroll Video */}
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <iframe
                width="560"
                height="315"
                src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&loop=1&playlist=dQw4w9WgXcQ&controls=0&modestbranding=1&rel=0"
                title="Rickroll"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full max-w-2xl aspect-video rounded-lg shadow-2xl border-2 border-red-500"
                style={{ maxHeight: "70vh" }}
              ></iframe>
            </div>

            <div className="text-center relative z-10">
              <h1 className="text-5xl md:text-6xl font-black text-red-400 uppercase tracking-wider mb-4">
                ELIMINATED!
              </h1>
              <p className="text-2xl md:text-3xl text-red-300 font-bold">
                BLOCKED CELL HIT!
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-purple-500 via-blue-500 to-orange-500 bg-clip-text text-transparent">
            FORTNITE SNAKE
          </h1>
          <p className="text-gray-300 text-sm">Battle Royale Edition</p>
        </div>

        {/* Score Panel */}
        <div className="flex justify-between mb-4 gap-4">
          <div className="bg-gradient-to-r from-purple-600/30 to-blue-600/30 backdrop-blur-sm border border-purple-500/30 rounded-lg px-6 py-3 flex-1">
            <div className="text-purple-300 text-xs uppercase tracking-wider mb-1">
              Score
            </div>
            <div className="text-3xl font-bold text-white">{score}</div>
          </div>
          <div className="bg-gradient-to-r from-orange-600/30 to-red-600/30 backdrop-blur-sm border border-orange-500/30 rounded-lg px-6 py-3 flex-1">
            <div className="text-orange-300 text-xs uppercase tracking-wider mb-1">
              High Score
            </div>
            <div className="text-3xl font-bold text-white">{highScore}</div>
          </div>
        </div>

        {/* Game Board */}
        <div className="bg-black/40 backdrop-blur-sm border-2 border-purple-500/50 rounded-lg p-4 mb-4 shadow-2xl">
          <div
            className="grid mx-auto touch-none select-none"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: "100%",
              aspectRatio: "1",
              maxWidth: "600px",
              gap: "0",
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchMove={(e) => e.preventDefault()} // Prevent scrolling while swiping
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => {
              const x = index % GRID_SIZE;
              const y = Math.floor(index / GRID_SIZE);
              const isSnakeHead = snake[0]?.x === x && snake[0]?.y === y;
              const isSnakeBody = snake
                .slice(1)
                .some((s) => s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;
              const isBlocked = blockedCells.some(
                (blocked) => blocked.x === x && blocked.y === y
              );

              const isLastColumn = x === GRID_SIZE - 1;
              const isLastRow = y === GRID_SIZE - 1;

              return (
                <div
                  key={index}
                  className={`aspect-square ${
                    isSnakeHead
                      ? "bg-gradient-to-br from-purple-500 to-blue-500 shadow-lg shadow-purple-500/50"
                      : isSnakeBody
                      ? "bg-gradient-to-br from-purple-600/80 to-blue-600/80"
                      : isFood
                      ? "bg-orange-500/20 flex items-center justify-center text-2xl animate-pulse"
                      : isBlocked
                      ? "bg-red-900/60 border-2 border-red-700/50"
                      : "bg-gray-900/50"
                  }`}
                  style={{
                    borderRight: isLastColumn
                      ? "none"
                      : "1px solid rgba(128, 128, 128, 0.2)",
                    borderBottom: isLastRow
                      ? "none"
                      : "1px solid rgba(128, 128, 128, 0.2)",
                  }}
                >
                  {isFood && <span className="text-3xl">{foodEmoji}</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Speed Control */}
        <div className="bg-black/40 backdrop-blur-sm border border-blue-500/30 rounded-lg p-4 mb-4">
          <label className="block text-blue-300 text-sm font-semibold mb-2 uppercase tracking-wider">
            Speed:{" "}
            {Math.round(
              ((MAX_SPEED - speed + MIN_SPEED) /
                (MAX_SPEED - MIN_SPEED + MIN_SPEED)) *
                100
            )}
            %
          </label>
          <input
            type="range"
            min={MIN_SPEED}
            max={MAX_SPEED}
            value={speedSliderValue}
            onChange={handleSpeedChange}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            style={{
              background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${
                ((speedSliderValue - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 100
              }%, #374151 ${
                ((speedSliderValue - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 100
              }%, #374151 100%)`,
            }}
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Slow</span>
            <span>Fast</span>
          </div>
        </div>

        {/* Game Over Overlay */}
        {gameStatus === "gameOver" && (
          <GameOverScreen
            score={score}
            highScore={highScore}
            onRestart={restartGame}
          />
        )}

        {/* Start Message */}
        {gameStatus === "paused" && score === 0 && (
          <div className="text-center mt-4">
            <p className="text-purple-300 text-lg font-semibold">
              Press any arrow key or swipe to start!
            </p>
          </div>
        )}

        {/* Instructions */}
        <div className="text-center mt-6 text-gray-400 text-sm">
          <p>Use arrow keys or swipe on the grid to control the snake</p>
          <p className="mt-1">Eat food emojis to grow and score!</p>
        </div>
      </div>
    </div>
  );
}
