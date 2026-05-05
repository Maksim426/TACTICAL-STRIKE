import React from 'react';
import { motion } from 'motion/react';
import { Users, UserPlus, Search, ShieldCheck } from 'lucide-react';

export const FriendsView: React.FC = () => {
  const friends = [
    { name: 'CyberNinja_99', status: 'online', level: 42 },
    { name: 'Major_Pain', status: 'online', level: 56 },
    { name: 'SniperGhost', status: 'offline', level: 31 },
  ];

  return (
    <div className="absolute inset-0 bg-brand-bg/95 z-40 p-10 flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-black italic tracking-tighter uppercase font-display flex items-center gap-4">
          <Users className="text-brand-accent" /> Squad Intel
        </h2>
        <div className="flex gap-4">
           <button className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-xs font-bold uppercase hover:bg-white/10 flex items-center gap-2">
              <UserPlus size={16} /> Add Friend
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {friends.map((friend) => (
          <div key={friend.name} className="bg-brand-surface border border-white/5 p-6 rounded-2xl flex items-center gap-4 relative group hover:border-brand-accent/30 transition-all">
            <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center text-brand-text-dim">
               <ShieldCheck size={24} />
            </div>
            <div className="flex-1">
               <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${friend.status === 'online' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-gray-600'}`} />
                  <span className="text-sm font-black text-white uppercase">{friend.name}</span>
               </div>
               <p className="text-[10px] text-brand-text-dim font-bold uppercase tracking-widest mt-1">Level {friend.level} Operator</p>
            </div>
            <button className="opacity-0 group-hover:opacity-100 transition-opacity bg-brand-accent text-black p-2 rounded-lg text-[10px] font-bold uppercase">Profile</button>
          </div>
        ))}
      </div>
    </div>
  );
};
