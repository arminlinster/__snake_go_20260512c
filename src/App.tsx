/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Trophy, Play, RotateCcw, Pause, Github } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Point, Direction, GameStatus, GameState } from './types';
import { 
  GRID_SIZE, 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  INITIAL_SNAKE, 
  INITIAL_DIRECTION, 
  GAME_SPEED, 
  SPEED_INCREMENT,
  MIN_SPEED
} from './constants';

const App = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>({
    snake: INITIAL_SNAKE,
    food: { x: 15, y: 10 },
    direction: INITIAL_DIRECTION,
    score: 0,
    highScore: parseInt(localStorage.getItem('snake-high-score') || '0'),
    status: 'IDLE',
  });
  
  const [speed, setSpeed] = useState(GAME_SPEED);
  const nextDirection = useRef<Direction>(INITIAL_DIRECTION);
  const gameLoopId = useRef<number | null>(null);
  const lastMoveTime = useRef<number>(0);

  const getRandomFood = useCallback((snake: Point[]): Point => {
    const cols = CANVAS_WIDTH / GRID_SIZE;
    const rows = CANVAS_HEIGHT / GRID_SIZE;
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
      if (!snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setGameState(prev => ({
      ...prev,
      snake: INITIAL_SNAKE,
      food: getRandomFood(INITIAL_SNAKE),
      direction: INITIAL_DIRECTION,
      score: 0,
      status: 'PLAYING',
    }));
    nextDirection.current = INITIAL_DIRECTION;
    setSpeed(GAME_SPEED);
  };

  const togglePause = () => {
    setGameState(prev => ({
      ...prev,
      status: prev.status === 'PLAYING' ? 'PAUSED' : 'PLAYING'
    }));
  };

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
        if (gameState.direction !== 'DOWN') nextDirection.current = 'UP';
        break;
      case 'ArrowDown':
        if (gameState.direction !== 'UP') nextDirection.current = 'DOWN';
        break;
      case 'ArrowLeft':
        if (gameState.direction !== 'RIGHT') nextDirection.current = 'LEFT';
        break;
      case 'ArrowRight':
        if (gameState.direction !== 'LEFT') nextDirection.current = 'RIGHT';
        break;
      case ' ':
        if (gameState.status === 'PLAYING') togglePause();
        else if (gameState.status === 'IDLE' || gameState.status === 'GAME_OVER') resetGame();
        break;
    }
  }, [gameState.direction, gameState.status]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  const moveSnake = useCallback(() => {
    setGameState(prev => {
      const head = prev.snake[0];
      const dir = nextDirection.current;
      const newHead = { ...head };

      if (dir === 'UP') newHead.y -= 1;
      if (dir === 'DOWN') newHead.y += 1;
      if (dir === 'LEFT') newHead.x -= 1;
      if (dir === 'RIGHT') newHead.x += 1;

      // Check collision with walls
      if (
        newHead.x < 0 || 
        newHead.x >= CANVAS_WIDTH / GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= CANVAS_HEIGHT / GRID_SIZE
      ) {
        if (prev.score > prev.highScore) {
          localStorage.setItem('snake-high-score', prev.score.toString());
        }
        return { ...prev, status: 'GAME_OVER', highScore: Math.max(prev.score, prev.highScore) };
      }

      // Check collision with self
      if (prev.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        if (prev.score > prev.highScore) {
          localStorage.setItem('snake-high-score', prev.score.toString());
        }
        return { ...prev, status: 'GAME_OVER', highScore: Math.max(prev.score, prev.highScore) };
      }

      const newSnake = [newHead, ...prev.snake];
      
      // Check if food eaten
      if (newHead.x === prev.food.x && newHead.y === prev.food.y) {
        setSpeed(s => Math.max(MIN_SPEED, s - SPEED_INCREMENT));
        return {
          ...prev,
          snake: newSnake,
          food: getRandomFood(newSnake),
          score: prev.score + 10,
          direction: dir,
        };
      }

      newSnake.pop();
      return {
        ...prev,
        snake: newSnake,
        direction: dir,
      };
    });
  }, [getRandomFood]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1E293B'; // Slate 800
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw grid (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_WIDTH; i += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let i = 0; i <= CANVAS_HEIGHT; i += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_WIDTH, i);
      ctx.stroke();
    }

    // Draw food
    ctx.fillStyle = '#f15bb5'; // Bright Pink
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#f15bb5';
    ctx.beginPath();
    ctx.arc(
      gameState.food.x * GRID_SIZE + GRID_SIZE / 2,
      gameState.food.y * GRID_SIZE + GRID_SIZE / 2,
      GRID_SIZE / 2 - 2,
      0,
      2 * Math.PI
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw snake
    gameState.snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00f5d4' : '#00b49d'; // Aqua / Teal
      if (index === 0) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f5d4';
      }
      ctx.beginPath();
      ctx.roundRect(
        segment.x * GRID_SIZE + 1,
        segment.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2,
        4
      );
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }, [gameState.food, gameState.snake]);

  const gameLoop = useCallback((timestamp: number) => {
    if (gameState.status === 'PLAYING') {
      if (!lastMoveTime.current) lastMoveTime.current = timestamp;
      const elapsed = timestamp - lastMoveTime.current;

      if (elapsed > speed) {
        moveSnake();
        lastMoveTime.current = timestamp;
      }
    }
    draw();
    gameLoopId.current = requestAnimationFrame(gameLoop);
  }, [gameState.status, speed, moveSnake, draw]);

  useEffect(() => {
    gameLoopId.current = requestAnimationFrame(gameLoop);
    return () => {
      if (gameLoopId.current) cancelAnimationFrame(gameLoopId.current);
    };
  }, [gameLoop]);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white font-sans flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-[1024px] flex flex-col items-center">
        {/* Header */}
        <header className="w-full flex justify-between items-end mb-8">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#94A3B8] font-bold mb-1">RETRO EXPERIENCE</span>
            <h1 className="text-5xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-violet-500">
              NEON SNAKE v1.0
            </h1>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-[20px] px-8 py-3 flex flex-col items-center min-w-[160px]">
              <span className="text-[10px] uppercase tracking-widest text-[#94A3B8] font-bold mb-1">SCORE</span>
              <span className="font-mono text-4xl text-[#4ADE80] drop-shadow-[0_0_10px_rgba(74,222,128,0.5)]">
                {gameState.score.toString().padStart(3, '0')}
              </span>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-[20px] px-8 py-3 flex flex-col items-center min-w-[160px]">
              <span className="text-[10px] uppercase tracking-widest text-[#94A3B8] font-bold mb-1">HIGH SCORE</span>
              <span className="font-mono text-4xl text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]">
                {gameState.highScore.toString().padStart(3, '0')}
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex gap-8 w-full items-center justify-center">
          {/* Canvas Container with Vibrant Border */}
          <div className="relative p-1 rounded-[32px] bg-gradient-to-r from-[#F43F5E] via-[#FACC15] via-[#4ADE80] via-[#2DD4BF] to-[#8B5CF6]">
            <div className="relative bg-[#1E293B] rounded-[24px] overflow-hidden border-[8px] border-[#334155] shadow-[0_0_40px_rgba(0,0,0,0.5),inset_0_0_20px_rgba(0,0,0,0.3)]">
              <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                className="block"
              />

              {/* Overlays (Keep existing logic but restyle) */}
              <AnimatePresence>
                {gameState.status === 'IDLE' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
                  >
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="max-w-md">
                      <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 mx-auto border border-emerald-500/30">
                        <Play className="text-emerald-400 ml-1" fill="currentColor" size={32} />
                      </div>
                      <h2 className="text-3xl font-bold mb-4">READY TO PLAY?</h2>
                      <p className="text-slate-400 mb-8 leading-relaxed">
                        Navigate the grid and collect neon modules. Don't hit yourself!
                      </p>
                      <button
                        onClick={resetGame}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                      >
                        START ENGINE (SPACE)
                      </button>
                    </motion.div>
                  </motion.div>
                )}

                {gameState.status === 'GAME_OVER' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-rose-950/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
                  >
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}>
                      <h2 className="text-5xl font-black mb-2 tracking-tight">GAME OVER</h2>
                      <p className="text-rose-300/60 mb-8 font-mono uppercase tracking-widest text-sm">System Overload Detected</p>
                      <button
                        onClick={resetGame}
                        className="w-full bg-rose-500 hover:bg-rose-400 text-white font-bold py-4 rounded-xl transition-all shadow-[0_0_30px_rgba(244,63,94,0.4)]"
                      >
                        REBOOT SYSTEM (SPACE)
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="w-64 flex flex-col gap-6 self-stretch">
            <div className="bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-[20px] p-6">
              <h3 className="text-xl font-semibold mb-4 text-cyan-400 flex items-center gap-2">
                Game Status
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Level</span>
                  <span className="font-bold text-slate-200">{Math.floor(gameState.score / 50) + 1}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Speed</span>
                  <span className="font-bold text-slate-200">{speed}ms</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Food Eaten</span>
                  <span className="font-bold text-slate-200">{gameState.score / 10}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-md border border-white/10 rounded-[20px] p-6">
              <h3 className="text-xl font-semibold mb-4 text-pink-400">Controls</h3>
              <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-bold">
                <div className="bg-[#334155] py-2 px-3 rounded-lg text-slate-200 col-span-2 flex items-center justify-center gap-1">
                  <span className="opacity-50">↑</span> UP
                </div>
                <div className="bg-[#334155] py-2 px-3 rounded-lg text-slate-200 flex items-center justify-center gap-1">
                   <span className="opacity-50">←</span> LEFT
                </div>
                <div className="bg-[#334155] py-2 px-3 rounded-lg text-slate-200 flex items-center justify-center gap-1">
                   RIGHT <span className="opacity-50">→</span>
                </div>
                <div className="bg-[#334155] py-2 px-3 rounded-lg text-slate-200 col-span-2 flex items-center justify-center gap-1">
                   <span className="opacity-50">↓</span> DOWN
                </div>
              </div>
              <p className="mt-4 text-[10px] text-slate-500 text-center uppercase tracking-widest">Use arrows to move</p>
            </div>

            <div 
              onClick={resetGame}
              className="mt-auto p-4 bg-indigo-600 rounded-2xl text-center font-bold cursor-pointer hover:bg-indigo-500 active:scale-95 transition-all shadow-lg shadow-indigo-500/20"
            >
              NEW GAME
            </div>
          </aside>
        </main>

        {/* Footer */}
        <footer className="w-full mt-12 pt-4 border-t border-slate-800 flex justify-between items-center text-slate-500 text-[10px] uppercase font-bold tracking-widest">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span>Engine Ready: Vite + React + TS Simulation</span>
          </div>
          <div className="italic opacity-50">Design by AI Studio • Creative Engine v2.4</div>
        </footer>
      </div>
    </div>
  );
};

export default App;
