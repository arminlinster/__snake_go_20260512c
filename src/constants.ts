export const GRID_SIZE = 20;
export const CANVAS_WIDTH = 720;
export const CANVAS_HEIGHT = 540;

export const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

export const INITIAL_DIRECTION = 'RIGHT';

export const GAME_SPEED = 150; // ms per move (higher is slower)
export const SPEED_INCREMENT = 2; // speed up as you eat
export const MIN_SPEED = 60; // maximum speed limit
