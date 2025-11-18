export interface Point {
  x: number;
  y: number;
}

export interface Vector {
  x: number;
  y: number;
}

export interface Entity extends Point {
  id: string;
  active: boolean;
}

export interface Missile extends Entity {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  color: string;
  isEnemy: boolean;
  trailColor: string;
}

export interface Explosion extends Entity {
  radius: number;
  maxRadius: number;
  growthRate: number;
  color: string;
}

export interface City extends Entity {
  radius: number;
  color: string;
}

export interface Silo extends Entity {
  ammo: number;
  radius: number;
  color: string;
}

export enum GameStatus {
  MENU,
  BRIEFING,
  PLAYING,
  WAVE_COMPLETE,
  GAME_OVER
}

export interface GameConfig {
  width: number;
  height: number;
}
