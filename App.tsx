import React, { useState, useCallback, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import { GameStatus, GameConfig } from './types';
import { GAME_BALANCE } from './constants';
import { getMissionBriefing } from './services/geminiService';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [wave, setWave] = useState(1);
  const [score, setScore] = useState(0);
  const [ammo, setAmmo] = useState(GAME_BALANCE.INITIAL_AMMO);
  const [citiesLeft, setCitiesLeft] = useState(6);
  const [briefingText, setBriefingText] = useState('');
  const [loadingBriefing, setLoadingBriefing] = useState(false);

  const handleScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
  }, []);

  const handleAmmoUpdate = useCallback((newAmmo: number) => {
    setAmmo(newAmmo);
  }, []);

  const handleCitiesUpdate = useCallback((count: number) => {
    setCitiesLeft(count);
  }, []);

  const handleGameOver = useCallback(() => {
    setStatus(GameStatus.GAME_OVER);
    audioService.playExplosion(); // Big final boom
  }, []);

  const loadBriefing = useCallback(async (nextWave: number, cities: number) => {
    setLoadingBriefing(true);
    setBriefingText("Establishing uplink with Command...");
    const text = await getMissionBriefing(nextWave, cities);
    setBriefingText(text);
    setLoadingBriefing(false);
    audioService.playAlarm();
  }, []);

  const handleWaveComplete = useCallback((survivingCities: number, unusedAmmo: number) => {
    setStatus(GameStatus.WAVE_COMPLETE);
    
    // Calculate bonus
    const cityBonus = survivingCities * GAME_BALANCE.SCORE_CITY_SAVED;
    const ammoBonus = unusedAmmo * GAME_BALANCE.SCORE_AMMO_UNUSED;
    const totalBonus = cityBonus + ammoBonus;

    setScore(prev => prev + totalBonus);

    // Prepare next wave
    const nextWave = wave + 1;
    setWave(nextWave);
    
    // Transition to briefing
    setStatus(GameStatus.BRIEFING);
    loadBriefing(nextWave, survivingCities);
  }, [wave, loadBriefing]);

  const startGame = useCallback(() => {
    setWave(1);
    setScore(0);
    setCitiesLeft(6);
    setAmmo(GAME_BALANCE.INITIAL_AMMO);
    // First wave briefing
    setStatus(GameStatus.BRIEFING);
    loadBriefing(1, 6);
  }, [loadBriefing]);

  const startNextWave = useCallback(() => {
    setStatus(GameStatus.PLAYING);
  }, []);

  return (
    <div className="relative w-full h-screen bg-slate-900 overflow-hidden">
      <GameCanvas
        wave={wave}
        isPlaying={status === GameStatus.PLAYING}
        onScoreUpdate={handleScoreUpdate}
        onAmmoUpdate={handleAmmoUpdate}
        onCitiesUpdate={handleCitiesUpdate}
        onWaveComplete={handleWaveComplete}
        onGameOver={handleGameOver}
      />
      <UIOverlay
        status={status}
        wave={wave}
        score={score}
        ammo={ammo}
        citiesLeft={citiesLeft}
        briefingText={briefingText}
        onStartGame={startGame}
        onNextWave={startNextWave}
        onRestart={() => setStatus(GameStatus.MENU)}
      />
    </div>
  );
};

export default App;
