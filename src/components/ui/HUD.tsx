import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Shield, Activity, Target, Zap, MessageSquare } from 'lucide-react';
import { WEAPONS, WeaponType } from '../../types';

interface HUDProps {
  hp: number;
  ammo: number;
  coins: number;
  currentWeapon: WeaponType;
  playerName: string;
  team: 'counter-terrorist' | 'terrorist';
  isRespawning?: boolean;
  onToggleChat?: () => void;
  killFeed?: any[];
  timeLeft?: number;
  isMobile?: boolean;
}

export const HUD: React.FC<HUDProps> = ({ 
  hp, 
  ammo, 
  coins,
  currentWeapon, 
  playerName, 
  team, 
  isRespawning, 
  onToggleChat, 
  killFeed = [],
  timeLeft = 300,
  isMobile = false
}) => {
  const isCritical = hp <= 30;
  const weaponStats = WEAPONS[currentWeapon];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`fixed inset-0 pointer-events-none z-50 flex flex-col justify-between p-4 md:p-8 font-mono ${isMobile ? 'pb-24' : ''}`}>
      <div className="scanline opacity-20" />
      
      {/* Top Banner */}
      <div className="flex justify-between items-start relative z-10">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 md:gap-3">
             <div className={`p-1.5 md:p-2 rounded ${team === 'counter-terrorist' ? 'bg-blue-600' : 'bg-red-600'} text-white shadow-lg`}>
                {team === 'counter-terrorist' ? <Shield size={14} className="md:w-4 md:h-4" /> : <Target size={14} className="md:w-4 md:h-4" />}
             </div>
             <div>
                <span className="text-white text-sm md:text-xl font-black uppercase italic tracking-tighter leading-none block">{playerName}</span>
                <span className="text-[7px] md:text-[10px] text-brand-accent uppercase font-bold tracking-[0.2em]">Live Operator</span>
             </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={onToggleChat}
            className="bg-brand-surface/60 backdrop-blur-md border border-white/5 p-2 md:p-3 rounded-xl text-white hover:bg-brand-accent hover:text-black transition-all cursor-pointer pointer-events-auto"
          >
             <MessageSquare size={18} />
          </button>
          <div className="bg-brand-surface/60 backdrop-blur-md border border-white/5 py-1 px-4 md:py-2 md:px-8 rounded-full flex gap-4 md:gap-10">
             <div className="text-center">
                <p className="text-[6px] md:text-[8px] text-brand-text-dim uppercase tracking-widest font-black">Score</p>
                <p className="text-sm md:text-xl font-black text-white leading-none">00</p>
             </div>
             <div className="w-[1px] bg-white/5" />
             <div className="text-center">
                <p className="text-[6px] md:text-[8px] text-brand-text-dim uppercase tracking-widest font-black">Time</p>
                <p className="text-sm md:text-xl font-black text-white leading-none">{formatTime(timeLeft)}</p>
             </div>
          </div>
        </div>
      </div>

      {/* Low HP Flash */}
      <AnimatePresence>
        {isCritical && hp > 0 && !isRespawning && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.1, 0.4, 0.1] }}
            exit={{ opacity: 0 }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="fixed inset-0 bg-red-600 pointer-events-none z-0"
          />
        )}
      </AnimatePresence>

      {/* Respawn Overlay */}
      {isRespawning && (
        <div className="fixed inset-0 bg-brand-bg/90 backdrop-blur-2xl flex items-center justify-center pointer-events-auto z-50">
           <div className="text-center">
              <div className="mb-6 inline-flex p-4 rounded-full bg-red-500/10 border border-red-500/20 text-red-500">
                <Target size={48} className="animate-pulse" />
              </div>
              <h2 className="text-5xl font-black text-white uppercase italic tracking-tighter mb-4 font-display">Status: KIA</h2>
              <p className="text-brand-text-dim text-sm tracking-[0.3em] uppercase font-bold">Rerouting combat signal...</p>
              <div className="mt-10 flex flex-col items-center gap-2">
                 <div className="w-64 h-1 bg-white/5 overflow-hidden rounded-full">
                    <motion.div 
                      className="h-full bg-brand-accent"
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 3, ease: "linear" }}
                    />
                 </div>
                 <span className="text-[10px] text-brand-accent font-bold uppercase tracking-widest">Re-assembling Nanites</span>
              </div>
           </div>
        </div>
      )}

      {/* Unit Scanner (Radar Substitute) */}
      <div className="absolute right-8 top-32 w-64 md:flex flex-col gap-3 hidden">
        <div className="flex items-center justify-between border-b border-brand-accent/20 pb-2">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-brand-accent animate-pulse" />
            <span className="text-[10px] font-black text-white uppercase tracking-tighter">Tactical Scanner</span>
          </div>
          <span className="text-[8px] text-brand-accent/60 font-bold bg-brand-accent/10 px-2 py-0.5 rounded">AUTO-SCAN ON</span>
        </div>
        <div className="space-y-2">
           {[...Array(3)].map((_, i) => (
             <motion.div 
               key={i}
               initial={{ opacity: 0 }}
               animate={{ opacity: [0.3, 0.6, 0.3] }}
               transition={{ duration: 2, delay: i * 0.5, repeat: Infinity }}
               className="bg-brand-surface/40 p-2 border border-white/5 rounded-lg flex items-center justify-between "
             >
                <div className="flex items-center gap-2">
                   <div className={`w-1.5 h-1.5 rounded-full ${i % 2 === 0 ? 'bg-blue-400' : 'bg-red-500'}`} />
                   <div>
                      <p className="text-[8px] text-white font-bold leading-none uppercase tracking-tighter">B_UNIT_{i+42}</p>
                      <p className="text-[6px] text-brand-text-dim uppercase leading-none mt-0.5">Dist: {(i+1) * 15}m</p>
                   </div>
                </div>
                <Shield size={10} className="text-white/20" />
             </motion.div>
           ))}
           <div className="text-[8px] text-brand-accent/40 italic text-center animate-pulse mt-2 uppercase font-black">
              Searching for additional signals...
           </div>
        </div>
      </div>

      {/* Bottom Stats */}
      <div className="flex flex-col md:flex-row justify-between items-end relative z-10 gap-4">
        <div className="flex gap-2 md:gap-4 w-full md:w-auto">
          <div className="flex-1 md:flex-none bg-brand-surface/70 border border-white/5 px-4 md:px-6 py-2 md:py-4 rounded-xl md:rounded-2xl backdrop-blur-xl flex items-center gap-3 md:gap-6">
            <div className={`p-2 md:p-4 rounded-lg md:rounded-xl transition-colors duration-300 ${isCritical ? 'bg-red-500 text-black shadow-[0_0_30px_rgba(239,68,68,0.6)]' : 'bg-white/10 text-white'}`}>
              <Heart size={18} fill={isCritical ? 'currentColor' : 'none'} className={`${isCritical ? 'animate-bounce' : ''} md:w-6 md:h-6`} />
            </div>
            <div>
               <p className="text-[7px] md:text-[9px] text-brand-text-dim uppercase tracking-[0.2em] font-black leading-none mb-1">Bio</p>
               <p className={`text-2xl md:text-5xl font-black italic leading-none font-display ${isCritical ? 'text-red-500' : 'text-white'}`}>
                 {hp}<span className="text-[10px] md:text-base opacity-30 ml-1">%</span>
               </p>
            </div>
          </div>
          
          <div className="flex-1 md:flex-none bg-brand-surface/70 border border-white/5 px-4 md:px-6 py-2 md:py-4 rounded-xl md:rounded-2xl backdrop-blur-xl flex items-center gap-3 md:gap-6">
            <div className={`p-2 md:p-4 rounded-lg md:rounded-xl text-white ${ammo === 0 && weaponStats.ammoMax > 0 ? 'bg-orange-500/20 text-orange-500' : 'bg-white/10'}`}>
              {weaponStats.type === 'knife' ? <Zap size={18} className="md:w-6 md:h-6" /> : <Activity size={18} className="md:w-6 md:h-6" />}
            </div>
            <div>
               <p className="text-[7px] md:text-[9px] text-brand-text-dim uppercase tracking-[0.2em] font-black leading-none mb-1">{weaponStats.name}</p>
               <p className="text-2xl md:text-5xl font-black italic leading-none text-white font-display">
                 {weaponStats.type === 'knife' ? 'RDY' : ammo}
                 {weaponStats.type !== 'knife' && <span className="text-[10px] md:text-xl opacity-20 ml-1 md:ml-2">/ {weaponStats.ammoMax * 3}</span>}
               </p>
            </div>
          </div>

          <div className="flex-1 md:flex-none bg-brand-surface/70 border border-white/5 px-4 md:px-6 py-2 md:py-4 rounded-xl md:rounded-2xl backdrop-blur-xl flex items-center gap-3 md:gap-6">
            <div className="p-2 md:p-4 rounded-lg md:rounded-xl bg-brand-accent/20 text-brand-accent">
              <span className="text-xl md:text-2xl font-black">$</span>
            </div>
            <div>
               <p className="text-[7px] md:text-[9px] text-brand-text-dim uppercase tracking-[0.2em] font-black leading-none mb-1">Currency</p>
               <p className="text-2xl md:text-5xl font-black italic leading-none text-brand-accent font-display">
                 {coins}
               </p>
            </div>
          </div>
        </div>

        {/* Kill Feed */}
        <div className="hidden md:block w-72 space-y-2">
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-ping" />
              <div className="text-[10px] text-white font-black uppercase tracking-widest">Combat Logs</div>
           </div>
           <div className="flex flex-col gap-1.5 items-end h-32 overflow-hidden justify-end">
              <AnimatePresence mode="popLayout">
                {killFeed.map((kill) => (
                  <motion.div
                    key={kill.id}
                    initial={{ opacity: 0, x: 50, filter: 'blur(5px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-black/60 backdrop-blur-md px-3 py-1 rounded border border-white/5 flex items-center gap-2 text-[10px] font-black italic uppercase shadow-xl w-full"
                  >
                    <span className={kill.killerTeam === 'counter-terrorist' ? 'text-blue-400' : 'text-orange-400'}>
                      {kill.killer}
                    </span>
                    <Target size={12} className="text-white/40 mx-auto" />
                    <span className={kill.victimTeam === 'counter-terrorist' ? 'text-blue-400' : 'text-orange-400'}>
                      {kill.victim}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
           </div>
        </div>
      </div>
    </div>
  );
};
