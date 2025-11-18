import React, { useRef, useEffect, useCallback } from 'react';
import { COLORS, GAME_BALANCE } from '../constants';
import { Missile, Explosion, City, Silo, Point } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  wave: number;
  isPlaying: boolean;
  onScoreUpdate: (score: number) => void;
  onAmmoUpdate: (ammo: number) => void;
  onWaveComplete: (survivingCities: number, unusedAmmo: number) => void;
  onGameOver: () => void;
  onCitiesUpdate: (count: number) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({
  wave,
  isPlaying,
  onScoreUpdate,
  onAmmoUpdate,
  onWaveComplete,
  onGameOver,
  onCitiesUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  
  // Game State Refs (Mutable for performance loop)
  const scoreRef = useRef(0);
  const enemyMissiles = useRef<Missile[]>([]);
  const playerMissiles = useRef<Missile[]>([]);
  const explosions = useRef<Explosion[]>([]);
  const cities = useRef<City[]>([]);
  const silo = useRef<Silo>({
    id: 'silo-1',
    x: 0, // set on init
    y: 0,
    active: true,
    ammo: GAME_BALANCE.INITIAL_AMMO,
    radius: GAME_BALANCE.SILO_RADIUS,
    color: COLORS.SILO
  });
  
  const frameCount = useRef(0);
  const missilesToSpawn = useRef(0);
  const spawnTimer = useRef(0);

  // Initialize Level
  const initLevel = useCallback((canvasWidth: number, canvasHeight: number, resetCities: boolean) => {
    // Center silo
    silo.current.x = canvasWidth / 2;
    silo.current.y = canvasHeight - 40;
    silo.current.ammo = GAME_BALANCE.INITIAL_AMMO; // Reset ammo each wave
    onAmmoUpdate(silo.current.ammo);

    if (resetCities) {
      scoreRef.current = 0;
      onScoreUpdate(0);
      cities.current = [];
      const spacing = canvasWidth / 7;
      for (let i = 1; i <= 6; i++) {
        if (i === 3 || i === 4) continue; // Skip center (silo space)
        cities.current.push({
          id: `city-${i}`,
          x: spacing * i,
          y: canvasHeight - 30,
          active: true,
          radius: GAME_BALANCE.CITY_RADIUS,
          color: COLORS.CITY
        });
      }
      onCitiesUpdate(cities.current.filter(c => c.active).length);
    }

    enemyMissiles.current = [];
    playerMissiles.current = [];
    explosions.current = [];
    
    // Wave difficulty
    missilesToSpawn.current = 8 + (wave * 2);
    spawnTimer.current = 0;
  }, [wave, onAmmoUpdate, onScoreUpdate, onCitiesUpdate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Handle resize
    const handleResize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        // Re-init positions if size changes drastically? 
        // For simplicity, we just update the silo/city y positions relative to height
        silo.current.y = canvas.height - 40;
        silo.current.x = canvas.width / 2;
        cities.current.forEach((city, idx) => {
             // Simplistic re-layout
             const spacing = canvas.width / 7;
             // Re-map index logic from init
             let posMultiplier = idx + 1; 
             if (posMultiplier >= 3) posMultiplier += 2; // Skip silo gap
             city.y = canvas.height - 30;
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    // Initial Setup
    if (wave === 1) {
      initLevel(canvas.width, canvas.height, true);
    } else {
      initLevel(canvas.width, canvas.height, false);
    }

    return () => window.removeEventListener('resize', handleResize);
  }, [wave, initLevel]);

  // Main Game Loop
  const update = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isPlaying) return;

    const width = canvas.width;
    const height = canvas.height;
    frameCount.current++;

    // 1. Spawning Logic
    if (missilesToSpawn.current > 0) {
        // Spawn rate increases with wave
        const spawnRate = Math.max(20, 120 - (wave * 10)); 
        if (frameCount.current % spawnRate === 0) {
            const startX = Math.random() * width;
            // Target a random city or the silo
            const activeTargets = [...cities.current.filter(c => c.active), silo.current];
            if (activeTargets.length > 0) {
                const target = activeTargets[Math.floor(Math.random() * activeTargets.length)];
                const speed = GAME_BALANCE.MISSILE_SPEED_BASE + (wave * 0.15);
                
                enemyMissiles.current.push({
                    id: `enemy-${Date.now()}-${Math.random()}`,
                    active: true,
                    x: startX,
                    y: 0,
                    startX: startX,
                    startY: 0,
                    targetX: target.x,
                    targetY: target.y,
                    speed: speed,
                    color: COLORS.ENEMY_MISSILE,
                    isEnemy: true,
                    trailColor: COLORS.ENEMY_TRAIL
                });
                missilesToSpawn.current--;
            }
        }
    } else if (enemyMissiles.current.length === 0 && explosions.current.length === 0) {
        // Wave Complete
        // Small delay to let animations finish
        setTimeout(() => {
            const survivingCities = cities.current.filter(c => c.active).length;
            if (survivingCities > 0 && isPlaying) {
                onWaveComplete(survivingCities, silo.current.ammo);
            }
        }, 1000);
        return; // Stop loop for this frame
    }

    // 2. Update Enemy Missiles
    enemyMissiles.current.forEach(m => {
        if (!m.active) return;
        
        const angle = Math.atan2(m.targetY - m.startY, m.targetX - m.startX);
        m.x += Math.cos(angle) * m.speed;
        m.y += Math.sin(angle) * m.speed;

        // Check ground collision
        if (m.y >= m.targetY) {
            m.active = false;
            explosions.current.push({
                id: `exp-${Date.now()}`,
                active: true,
                x: m.x,
                y: m.y,
                radius: 1,
                maxRadius: GAME_BALANCE.EXPLOSION_MAX_RADIUS,
                growthRate: GAME_BALANCE.EXPLOSION_GROWTH_RATE,
                color: COLORS.EXPLOSION
            });
            audioService.playExplosion();

            // Check City Hit
            cities.current.forEach(c => {
                if (c.active && Math.hypot(c.x - m.x, c.y - m.y) < GAME_BALANCE.CITY_RADIUS + 10) {
                    c.active = false;
                    onCitiesUpdate(cities.current.filter(city => city.active).length);
                    // Check Game Over
                    if (cities.current.filter(city => city.active).length === 0) {
                        onGameOver();
                    }
                }
            });

            // Check Silo Hit
            if (silo.current.active && Math.hypot(silo.current.x - m.x, silo.current.y - m.y) < GAME_BALANCE.SILO_RADIUS + 10) {
               // Optional: Destroying silo removes remaining ammo?
               // For this version, silo is invincible but missiles can hit it and explode.
               // Let's make silo destructible for ammo only? 
               // Classic: Silo destroyed = lose ammo. 
               // Simpler: Silo is just a spawn point, but if all cities gone, game over.
            }
        }
    });

    // 3. Update Player Missiles
    playerMissiles.current.forEach(m => {
        if (!m.active) return;
        
        const dx = m.targetX - m.x;
        const dy = m.targetY - m.y;
        const dist = Math.hypot(dx, dy);

        if (dist < m.speed) {
            // Reached target
            m.active = false;
            explosions.current.push({
                id: `exp-p-${Date.now()}`,
                active: true,
                x: m.targetX,
                y: m.targetY,
                radius: 1,
                maxRadius: GAME_BALANCE.EXPLOSION_MAX_RADIUS,
                growthRate: GAME_BALANCE.EXPLOSION_GROWTH_RATE,
                color: COLORS.EXPLOSION
            });
            audioService.playExplosion();
        } else {
            const angle = Math.atan2(dy, dx);
            m.x += Math.cos(angle) * m.speed;
            m.y += Math.sin(angle) * m.speed;
        }
    });

    // 4. Update Explosions & Collision Detection
    explosions.current.forEach(e => {
        if (!e.active) return;
        
        // Grow
        if (e.radius < e.maxRadius) {
            e.radius += e.growthRate;
        } else {
            e.active = false; // Disappear immediately after max size (classic style) or shrink? 
            // Let's make them shrink for visual flair
            // For now, simple vanish
        }

        // Check collision with Enemy Missiles
        enemyMissiles.current.forEach(m => {
            if (m.active) {
                const dist = Math.hypot(m.x - e.x, m.y - e.y);
                if (dist < e.radius) {
                    m.active = false;
                    scoreRef.current += GAME_BALANCE.SCORE_ENEMY_DESTROYED;
                    onScoreUpdate(scoreRef.current);
                    // Chain reaction?
                    explosions.current.push({
                        id: `chain-${Date.now()}-${Math.random()}`,
                        active: true,
                        x: m.x,
                        y: m.y,
                        radius: 1,
                        maxRadius: GAME_BALANCE.EXPLOSION_MAX_RADIUS * 0.8,
                        growthRate: GAME_BALANCE.EXPLOSION_GROWTH_RATE * 2,
                        color: '#fbbf24' // amber-400 for secondary explosions
                    });
                    audioService.playExplosion();
                }
            }
        });
    });

    // Cleanup Inactive
    enemyMissiles.current = enemyMissiles.current.filter(e => e.active);
    playerMissiles.current = playerMissiles.current.filter(p => p.active);
    explosions.current = explosions.current.filter(e => e.active);

  }, [isPlaying, wave, onGameOver, onScoreUpdate, onWaveComplete, onCitiesUpdate]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Cities
    cities.current.forEach(c => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fillStyle = c.active ? c.color : COLORS.CITY_DESTROYED;
        ctx.fill();
        
        // Simple "Building" shape look
        if (c.active) {
            ctx.fillStyle = '#60a5fa'; // Lighter blue window
            ctx.fillRect(c.x - 5, c.y - 5, 4, 4);
            ctx.fillRect(c.x + 2, c.y - 2, 4, 4);
        }
    });

    // Draw Silo
    const s = silo.current;
    ctx.beginPath();
    // Dome shape
    ctx.arc(s.x, s.y + 10, s.radius, Math.PI, 0); 
    ctx.fillStyle = s.ammo > 0 ? s.color : COLORS.SILO_EMPTY;
    ctx.fill();
    
    // Draw Ammo indicators
    ctx.fillStyle = '#ffffff';
    const ammoRows = Math.ceil(s.ammo / 5);
    for(let i=0; i<s.ammo; i++) {
        const row = Math.floor(i / 5);
        const col = i % 5;
        ctx.fillRect(s.x - 10 + (col * 5), s.y + 10 - (row * 5), 3, 3);
    }

    // Draw Trails & Missiles
    const drawMissile = (m: Missile) => {
        ctx.beginPath();
        ctx.moveTo(m.startX, m.startY);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = m.trailColor;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
    };

    enemyMissiles.current.forEach(drawMissile);
    playerMissiles.current.forEach(drawMissile);

    // Draw Explosions
    explosions.current.forEach(e => {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.7;
        ctx.fill();
        ctx.globalAlpha = 1.0;
        
        // Inner core
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; // white hot center
        ctx.globalAlpha = 0.5;
        ctx.fill();
        ctx.globalAlpha = 1.0;
    });

    // Crosshair (Cursor)
    // Not strictly necessary to draw if using default mouse cursor, 
    // but adds flair. Skipped for simplicity/performance.

  }, []);

  // Loop Wrapper
  useEffect(() => {
    const loop = () => {
      update();
      draw();
      requestRef.current = requestAnimationFrame(loop);
    };
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update, draw]);

  // Input Handler
  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!isPlaying || silo.current.ammo <= 0) {
        if (isPlaying && silo.current.ammo <= 0) {
            // Play "empty" sound
            // audioService.playEmpty();
        }
        return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const targetX = e.clientX - rect.left;
    const targetY = e.clientY - rect.top;

    // Do not allow shooting too low (below cities)
    if (targetY > canvasRef.current!.height - 50) return;

    silo.current.ammo--;
    onAmmoUpdate(silo.current.ammo);
    audioService.playShoot();

    playerMissiles.current.push({
        id: `player-${Date.now()}`,
        active: true,
        x: silo.current.x,
        y: silo.current.y - 20, // Top of silo
        startX: silo.current.x,
        startY: silo.current.y - 20,
        targetX,
        targetY,
        speed: GAME_BALANCE.PLAYER_MISSILE_SPEED,
        color: COLORS.PLAYER_MISSILE,
        isEnemy: false,
        trailColor: COLORS.PLAYER_TRAIL
    });
  };

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full cursor-crosshair block"
      onClick={handleCanvasClick}
    />
  );
};

export default GameCanvas;