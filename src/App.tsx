import React, { useState, useEffect } from 'react';
import { MainMenu } from './components/ui/MainMenu';
import { GameWorld } from './components/game/GameWorld';
import { HUD } from './components/ui/HUD';
import { GlobalChat } from './components/ui/GlobalChat';
import { WeaponType } from './types';
import { auth, getUserProfile, createUserProfile } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

import { PauseMenu } from './components/ui/PauseMenu';

export default function App() {
  const [gameState, setGameState] = useState<'menu' | 'playing'>('menu');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [sessionProfile, setSessionProfile] = useState<any>(null);
  const [hp, setHp] = useState(100);
  const [ammo, setAmmo] = useState(20);
  const [coins, setCoins] = useState(5000);
  const [currentWeapon, setCurrentWeapon] = useState<WeaponType>('G22');
  const [isRespawning, setIsRespawning] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [killFeed, setKillFeed] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [isPaused, setIsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    let timer: any;
    if (gameState === 'playing' && !isPaused && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameState, isPaused, timeLeft]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        const activeElement = document.activeElement;
        const isInput = activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA';
        if (!isInput) {
          setShowChat(prev => !prev);
        }
      }
      if (e.key === 'Escape' && gameState === 'playing') {
        setIsPaused(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (authUser) {
        const p = await getUserProfile(authUser.uid);
        if (p) {
          setProfile(p);
        } else {
          const newProfile = await createUserProfile(authUser.uid, authUser.displayName || 'Operator');
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
    });
  }, []);

  const handleStartGame = (name: string, team: 'counter-terrorist' | 'terrorist') => {
    // Merge selection with base profile
    const activeProfile = profile ? { ...profile, name, team } : {
      name: name || 'Operator',
      team,
      level: 1,
      coins: 5000,
      inventory: ['G22', 'KNIFE']
    };
    setSessionProfile(activeProfile);
    setGameState('playing');
  };

  const handleKill = (data: any) => {
    const killRecord = {
      id: Date.now() + Math.random(),
      killer: data.killerName,
      victim: data.victimName,
      killerTeam: data.killerTeam,
      victimTeam: data.victimTeam
    };
    setKillFeed(prev => [killRecord, ...prev].slice(0, 5));
  };

  const handleEliminated = () => {
    setIsRespawning(true);
    setTimeout(() => {
      setIsRespawning(false);
      setHp(100);
    }, 3000);
  };

  return (
    <div className="w-full h-screen overflow-hidden bg-black select-none main-container">
      <div className="scanline" />
      {gameState === 'menu' && (
        <MainMenu 
          onStart={handleStartGame} 
          user={user} 
          profile={profile} 
          onToggleChat={() => setShowChat(!showChat)}
          isChatOpen={showChat}
        />
      )}

      {gameState === 'playing' && sessionProfile && (
        <>
          <GameWorld 
            playerName={sessionProfile.name} 
            team={sessionProfile.team} 
            hp={hp}
            coins={coins}
            onHPChange={setHp}
            onAmmoChange={setAmmo}
            onCoinsChange={setCoins}
            onWeaponChange={setCurrentWeapon}
            onEliminated={handleEliminated}
            onKill={handleKill}
            quality={profile?.quality || 'low'}
            isMobile={isMobile}
          />
          <HUD 
            hp={hp} 
            ammo={ammo}
            coins={coins}
            currentWeapon={currentWeapon}
            playerName={sessionProfile.name} 
            team={sessionProfile.team} 
            isRespawning={isRespawning}
            onToggleChat={() => setShowChat(!showChat)}
            killFeed={killFeed}
            timeLeft={timeLeft}
          />
          {isPaused && (
            <PauseMenu 
              onResume={() => setIsPaused(false)}
              onExit={() => {
                setIsPaused(false);
                setGameState('menu');
                setTimeLeft(300);
              }}
            />
          )}
        </>
      )}

      {/* Global Overlays */}
      <div 
        className={`fixed top-0 right-0 bottom-0 w-80 bg-black/95 backdrop-blur-3xl z-[100] border-l border-white/10 transition-transform duration-500 shadow-2xl ${showChat ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="absolute top-4 -left-12 flex flex-col gap-2">
           <button 
             onClick={() => setShowChat(false)}
             className="w-10 h-10 bg-brand-accent text-black rounded-l-xl flex items-center justify-center cursor-pointer shadow-lg font-bold"
           >
              ✕
           </button>
        </div>
        <GlobalChat user={user} />
      </div>
    </div>
  );
}

