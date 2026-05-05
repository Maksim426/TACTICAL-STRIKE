import React from 'react';
import { motion } from 'motion/react';
import { Home, Play, Settings, LogOut, X } from 'lucide-react';

interface PauseMenuProps {
  onResume: () => void;
  onExit: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({ onResume, onExit }) => {
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 sm:p-10">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onResume}
        className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer"
      />
      
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative w-full max-w-md bg-brand-surface border border-white/10 rounded-3xl shadow-2xl p-8 overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-accent to-transparent opacity-50" />
        
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase leading-none">Simulation Paused</h2>
            <p className="text-[10px] text-brand-accent font-bold uppercase tracking-[0.2em] mt-1">Neural Connection Suspended</p>
          </div>
          <button 
            onClick={onResume}
            className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white hover:bg-brand-accent hover:text-black transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <button 
            onClick={onResume}
            className="w-full group bg-brand-accent px-6 py-4 rounded-2xl flex items-center justify-between text-black transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center">
                <Play size={20} fill="currentColor" />
              </div>
              <span className="font-black italic uppercase tracking-tighter text-lg">Resume Operation</span>
            </div>
          </button>

          <button 
            className="w-full group bg-white/5 border border-white/5 px-6 py-4 rounded-2xl flex items-center justify-between text-white transition-all hover:bg-white/10 cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-brand-text-dim group-hover:text-white transition-colors">
                <Settings size={20} />
              </div>
              <span className="font-black italic uppercase tracking-tighter text-lg">Tactical Settings</span>
            </div>
          </button>

          <div className="h-px bg-white/5 my-4" />

          <button 
            onClick={onExit}
            className="w-full group bg-red-500/10 border border-red-500/20 px-6 py-4 rounded-2xl flex items-center justify-between text-red-500 transition-all hover:bg-red-500 hover:text-black cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                <Home size={20} />
              </div>
              <span className="font-black italic uppercase tracking-tighter text-lg">Abort to Headquarters</span>
            </div>
            <LogOut size={18} className="opacity-50 group-hover:opacity-100" />
          </button>
        </div>

        <div className="mt-8 flex justify-between items-center text-[8px] text-brand-text-dim font-black uppercase tracking-widest opacity-30">
          <span>Simulation v2.4.0</span>
          <span>System Latency: 22ms</span>
        </div>
      </motion.div>
    </div>
  );
};
