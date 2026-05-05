import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Target, Users, Settings, ShoppingBag, BarChart3, User, LogIn, ChevronRight, MessageSquare } from 'lucide-react';
import { loginWithGoogle } from '../../lib/firebase';
import { Shop } from './Shop';
import { GlobalChat } from './GlobalChat';
import { ClanView } from './ClanView';
import { FriendsView } from './FriendsView';
import { SettingsModal } from './SettingsModal';

interface MainMenuProps {
  onStart: (name: string, team: 'counter-terrorist' | 'terrorist') => void;
  user: any;
  profile: any;
  onToggleChat: () => void;
  isChatOpen: boolean;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart, user, profile, onToggleChat, isChatOpen }) => {
  const [activeTab, setActiveTab] = useState('Home');
  const [showSettings, setShowSettings] = useState(false);
  const [team, setTeam] = useState<'counter-terrorist' | 'terrorist'>('counter-terrorist');

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#080808] flex items-center justify-center font-mono overflow-hidden z-[100] h-screen">
      {/* Background Retro Grid & Effects */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'linear-gradient(#f97316 1px, transparent 1px), linear-gradient(90deg, #f97316 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000_100%)] pointer-events-none" />
      <div className="scanline" />
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] animate-pulse" 
           style={{ backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")' }} />

      <div className="main-container main-menu-screen overflow-hidden flex h-full w-full">
      {showSettings && (
        <SettingsModal 
          profile={profile} 
          onClose={() => setShowSettings(false)} 
          onProfileUpdate={() => window.location.reload()} // Quick hack to refresh data for demo
        />
      )}
      {/* Sidebar Menu */}
      <div className="w-80 h-full bg-brand-surface/40 backdrop-blur-xl border-r border-white/5 flex flex-col z-30">
        <div className="p-8 border-b border-white/5">
           <motion.h1 
             initial={{ opacity: 0, x: -20 }}
             animate={{ opacity: 1, x: 0 }}
             className="text-4xl font-black italic tracking-tighter text-white font-display mb-1"
           >
             TACTICAL<br/><span className="text-brand-accent">STRIKE</span>
           </motion.h1>
           <span className="text-[10px] text-brand-text-dim uppercase font-bold tracking-[0.3em]">Protocol Alpha v0.9.4</span>
        </div>

        <nav className="flex-1 p-4 space-y-2 mt-4">
          {[
            { id: 'Home', icon: Shield },
            { id: 'Inventory', icon: Shield },
            { id: 'Shop', icon: ShoppingBag },
            { id: 'Friends', icon: Users },
            { id: 'Clan', icon: Users },
            { id: 'Stats', icon: BarChart3 }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full h-14 flex items-center gap-4 px-6 text-sm font-bold uppercase tracking-wider transition-all cursor-pointer rounded-xl group ${
                activeTab === item.id 
                  ? 'bg-brand-accent text-black shadow-lg shadow-brand-accent/20' 
                  : 'text-brand-text hover:bg-white/5'
              }`}
            >
              <item.icon size={20} className={activeTab === item.id ? 'text-black' : 'text-brand-accent'} />
              {item.id}
              <ChevronRight size={16} className={`ml-auto opacity-0 group-hover:opacity-100 transition-opacity ${activeTab === item.id ? 'text-black' : 'text-brand-text-dim'}`} />
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/5">
           {!user ? (
             <button 
               onClick={handleLogin}
               className="w-full bg-white text-black p-4 rounded-xl font-black uppercase text-xs flex items-center justify-center gap-3 hover:bg-brand-accent transition-all cursor-pointer"
             >
               <LogIn size={18} /> Sync Account
             </button>
           ) : (
             <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-brand-accent rounded-full border-2 border-white/10 overflow-hidden shadow-lg">
                   <img src={user.photoURL} alt="" />
                </div>
                <div className="overflow-hidden">
                   <p className="text-xs font-black text-white truncate">{user.displayName}</p>
                   <p className="text-[9px] text-brand-accent font-bold uppercase tracking-wider">Level {profile?.level || 1} Elite</p>
                </div>
             </div>
           )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative flex flex-col h-full">
        {/* Top Stats Bar */}
        {profile && (
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/60 to-transparent flex items-center justify-end px-10 gap-10 z-20">
             <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-yellow-400 rounded-full shadow-[0_0_10px_rgba(250,204,21,0.5)]" />
                <span className="text-lg font-black text-white font-display">{profile.coins.toLocaleString()}</span>
             </div>
             <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-brand-accent rounded-full shadow-[0_0_10px_rgba(242,157,56,0.5)]" />
                <span className="text-lg font-black text-white font-display">{profile.gold.toLocaleString()}</span>
             </div>
             <button 
               onClick={() => setShowSettings(true)}
               className="bg-white/10 p-2 rounded-lg text-white hover:bg-white/20 transition-all cursor-pointer"
             >
                <Settings size={20} />
             </button>
          </div>
        )}

        {/* Dynamic Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'Home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full relative"
            >
              {/* Character Preview */}
              <div className="absolute inset-0 flex justify-center items-end pointer-events-none z-10">
                 <motion.div 
                   initial={{ y: 100, opacity: 0 }}
                   animate={{ y: 0, opacity: 1 }}
                   className="w-[350px] h-[650px] bg-brand-surface/40 soldier-clip relative shadow-[0_0_150px_rgba(242,157,56,0.1)] border border-white/5 backdrop-blur-sm group"
                 >
                    <div className="absolute top-20 left-1/2 -translate-x-1/2 w-24 h-6 bg-brand-accent shadow-[0_0_40px_rgba(242,157,56,0.8)] animate-pulse" />
                    <div className="absolute inset-0 flex flex-col justify-center items-center text-[150px] font-black text-white/[0.02] italic select-none">
                       {team === 'terrorist' ? 'T' : 'CT'}
                    </div>
                 </motion.div>
              </div>

              {/* Deployment UI */}
              <div className="absolute bottom-10 left-10 p-10 z-20 space-y-8">
                 <div className="space-y-4">
                    <div className="flex gap-4">
                       <button 
                         onClick={() => setTeam('counter-terrorist')}
                         className={`px-6 py-4 rounded-xl border-2 uppercase font-black italic tracking-tighter flex items-center gap-3 transition-all cursor-pointer ${team === 'counter-terrorist' ? 'bg-blue-600 border-blue-400 text-white shadow-xl' : 'bg-black/40 border-white/10 text-white/40'}`}
                       >
                         <Shield size={20} /> Counter-T
                       </button>
                       <button 
                         onClick={() => setTeam('terrorist')}
                         className={`px-6 py-4 rounded-xl border-2 uppercase font-black italic tracking-tighter flex items-center gap-3 transition-all cursor-pointer ${team === 'terrorist' ? 'bg-red-600 border-red-400 text-white shadow-xl' : 'bg-black/40 border-white/10 text-white/40'}`}
                       >
                         <Target size={20} /> Terrorist
                       </button>
                    </div>

                    <div className="bg-black/60 p-6 border-l-4 border-brand-accent backdrop-blur-xl rounded-r w-96 shadow-2xl">
                       <div className="flex justify-between items-start mb-2">
                          <div className="text-[10px] text-brand-text-dim uppercase font-black tracking-widest">Active Sector</div>
                          <div className="bg-green-500/20 text-green-500 px-2 py-0.5 rounded text-[8px] font-bold">STABLE</div>
                       </div>
                       <div className="text-3xl font-black text-white italic tracking-tighter uppercase font-display">Sector 4 [Training]</div>
                       <div className="flex gap-4 mt-4 text-[9px] text-brand-text-dim font-black uppercase">
                          <div className="flex items-center gap-1"><Users size={12} /> 12 Players</div>
                          <div className="flex items-center gap-1"><Shield size={12} /> Nano-Link Enabled</div>
                       </div>
                    </div>
                 </div>

                 <motion.button 
                   whileHover={{ scale: 1.05, y: -5 }}
                   whileTap={{ scale: 0.95 }}
                   onClick={() => onStart(profile?.name || 'Operator', team)}
                   className="w-full md:w-[450px] h-16 md:h-20 bg-brand-accent-glow text-white text-xl md:text-3xl font-black italic uppercase tracking-tighter button-clip shadow-[0_20px_50px_rgba(255,95,0,0.5)] cursor-pointer relative overflow-hidden group"
                 >
                   <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-[45deg]" />
                   Deploy Operation
                 </motion.button>
              </div>
            </motion.div>
          )}

          {activeTab === 'Shop' && <Shop key="shop" />}
          {activeTab === 'Clan' && <ClanView key="clan" />}
          {activeTab === 'Friends' && <FriendsView key="friends" />}
        </AnimatePresence>

        {/* Chat Toggle */}
        <button 
          onClick={onToggleChat}
          className={`absolute right-10 bottom-10 w-16 h-16 rounded-2xl flex items-center justify-center transition-all cursor-pointer z-40 ${isChatOpen ? 'bg-brand-accent text-black shadow-lg translate-x-[-320px]' : 'bg-brand-surface text-white hover:bg-brand-accent hover:text-black border border-white/5'}`}
        >
          <MessageSquare size={24} />
        </button>
      </div>
    </div>
  </div>
);
};
