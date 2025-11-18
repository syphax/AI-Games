import React from 'react';
import { GameStatus } from '../types';

interface UIOverlayProps {
  status: GameStatus;
  wave: number;
  score: number;
  ammo: number;
  citiesLeft: number;
  briefingText: string;
  onStartGame: () => void;
  onNextWave: () => void;
  onRestart: () => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({
  status,
  wave,
  score,
  ammo,
  citiesLeft,
  briefingText,
  onStartGame,
  onNextWave,
  onRestart
}) => {
  // Top HUD
  const renderHUD = () => (
    <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start text-white font-mono text-lg pointer-events-none select-none">
      <div className="flex flex-col">
        <span className="text-red-500 font-bold">DEFCON 1</span>
        <span>SCORE: {score.toString().padStart(6, '0')}</span>
      </div>
      <div className="flex flex-col items-center">
        <span className="text-yellow-400 text-2xl font-bold tracking-widest">WAVE {wave}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className={ammo === 0 ? "text-red-500 animate-pulse" : "text-green-400"}>
          AMMO: {ammo}
        </span>
        <span className={citiesLeft < 2 ? "text-red-500" : "text-blue-400"}>
          CITIES: {citiesLeft}
        </span>
      </div>
    </div>
  );

  if (status === GameStatus.PLAYING) {
    return renderHUD();
  }

  return (
    <div className="absolute inset-0 flex flex-col justify-center items-center bg-black/80 z-10">
      {renderHUD()} {/* Show HUD in background mostly for score visibility */}
      
      <div className="bg-slate-800 border-2 border-blue-500 p-8 rounded-lg max-w-md w-full shadow-[0_0_20px_rgba(59,130,246,0.5)] text-center">
        
        {status === GameStatus.MENU && (
          <>
            <h1 className="text-5xl font-bold text-white mb-2 tracking-tighter">ORBITAL COMMAND</h1>
            <p className="text-blue-300 mb-8 font-mono text-sm">DEFEND THE COLONIES. INTERCEPT WARHEADS.</p>
            <button
              onClick={onStartGame}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-xl transition-all shadow-[0_0_15px_rgba(37,99,235,0.5)] hover:shadow-[0_0_25px_rgba(37,99,235,0.8)]"
            >
              INITIATE DEFENSE
            </button>
          </>
        )}

        {status === GameStatus.BRIEFING && (
          <>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4 font-mono border-b border-slate-600 pb-2">INCOMING TRANSMISSION</h2>
            <div className="text-left bg-slate-900 p-4 rounded mb-6 font-mono text-green-400 text-sm leading-relaxed min-h-[100px]">
               <span className="animate-pulse">>> </span>{briefingText || "Decoding..."}
            </div>
            <button
              onClick={onNextWave}
              className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded text-lg transition-colors"
            >
              ENGAGE
            </button>
          </>
        )}

        {status === GameStatus.GAME_OVER && (
          <>
            <h2 className="text-4xl font-bold text-red-500 mb-2">CRITICAL FAILURE</h2>
            <p className="text-slate-400 mb-6">ALL CITIES DESTROYED</p>
            <div className="text-2xl text-white mb-8 font-mono">FINAL SCORE: {score}</div>
            <button
              onClick={onRestart}
              className="px-8 py-3 bg-slate-600 hover:bg-slate-500 text-white font-bold rounded text-lg transition-colors"
            >
              REBOOT SYSTEM
            </button>
          </>
        )}

        {status === GameStatus.WAVE_COMPLETE && (
            // This state is usually transient or handled by BRIEFING, but just in case
            <div className="text-white">WAVE CLEARED. STANDBY...</div>
        )}

      </div>
    </div>
  );
};

export default UIOverlay;
