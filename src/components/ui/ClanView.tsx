import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Users2, Shield, Plus, Search } from 'lucide-react';

export const ClanView: React.FC = () => {
  const [activeClan, setActiveClan] = useState<any>(null);

  return (
    <div className="absolute inset-0 bg-brand-bg/95 z-40 p-10 flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-black italic tracking-tighter uppercase font-display flex items-center gap-4">
          <Users2 className="text-brand-accent" /> Clan Headquarters
        </h2>
      </div>

      {!activeClan ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1">
          <div className="bg-brand-surface border border-white/5 p-8 rounded-2xl flex flex-col gap-6">
            <div className="w-16 h-16 bg-brand-accent rounded-2xl flex items-center justify-center text-black">
              <Plus size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase text-white mb-2 italic">Found a New Clan</h3>
              <p className="text-sm text-brand-text-dim leading-relaxed">Establish your own tactical squad. Lead your members to victory and earn exclusive rewards.</p>
            </div>
            <button className="mt-auto w-full py-4 bg-brand-accent text-black font-black uppercase text-xs rounded-xl hover:bg-brand-accent-glow transition-all cursor-pointer">
              Initialize Creation (1,000 Coins)
            </button>
          </div>

          <div className="bg-brand-surface border border-white/5 p-8 rounded-2xl flex flex-col gap-6">
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-white">
              <Search size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase text-white mb-2 italic">Join Existing Squad</h3>
              <p className="text-sm text-brand-text-dim leading-relaxed">Search for elite organizations and apply to join their ranks. Strength in numbers.</p>
            </div>
            <div className="relative mt-auto">
               <input 
                 type="text" 
                 placeholder="Search Clan ID..."
                 className="w-full bg-black/40 border border-white/10 p-4 rounded-xl text-white text-sm focus:outline-none focus:border-brand-accent"
               />
               <button className="absolute right-2 top-2 bottom-2 px-4 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-all font-bold text-[10px] uppercase cursor-pointer">Search</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 bg-brand-surface border border-white/5 rounded-2xl p-8">
           {/* Active Clan View */}
        </div>
      )}
    </div>
  );
};
