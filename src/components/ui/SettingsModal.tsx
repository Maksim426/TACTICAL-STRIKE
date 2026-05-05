import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Shield, Monitor, Smartphone, User, Save } from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface SettingsModalProps {
  onClose: () => void;
  profile: any;
  onProfileUpdate: (newProfile: any) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, profile, onProfileUpdate }) => {
  const [name, setName] = useState(profile?.name || '');
  const [quality, setQuality] = useState(localStorage.getItem('graphics_quality') || 'high');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      await updateDoc(userRef, { name });
      localStorage.setItem('graphics_quality', quality);
      onProfileUpdate({ ...profile, name });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-brand-surface border border-white/10 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
      >
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-black/20">
          <h2 className="text-xl font-black uppercase italic tracking-tighter text-white font-display flex items-center gap-2">
            <Monitor size={20} className="text-brand-accent" /> Control Center
          </h2>
          <button onClick={onClose} className="p-2 text-white/40 hover:text-white transition-colors cursor-pointer">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Identity Section */}
          <div className="space-y-4">
            <label className="text-[10px] uppercase tracking-widest text-brand-text-dim font-black flex items-center gap-2">
              <User size={12} /> Biometric Identity (Nickname)
            </label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black/40 border border-white/10 p-4 rounded-xl text-white font-black uppercase italic focus:outline-none focus:border-brand-accent transition-all"
            />
          </div>

          {/* Graphics Quality */}
          <div className="space-y-4">
            <label className="text-[10px] uppercase tracking-widest text-brand-text-dim font-black">Display Rendering Level</label>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setQuality('low')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 ${quality === 'low' ? 'bg-orange-500/20 border-brand-accent text-brand-accent' : 'bg-black/20 border-white/5 text-white/40'}`}
              >
                <Smartphone size={24} />
                <span className="text-xs font-black uppercase tracking-tighter italic">Low Performance</span>
              </button>
              <button 
                onClick={() => setQuality('high')}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 ${quality === 'high' ? 'bg-orange-500/20 border-brand-accent text-brand-accent' : 'bg-black/20 border-white/5 text-white/40'}`}
              >
                <Monitor size={24} />
                <span className="text-xs font-black uppercase tracking-tighter italic">High Fidelity</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 bg-black/40 border-t border-white/5">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="w-full py-4 bg-brand-accent text-black font-black uppercase text-sm rounded-xl hover:bg-brand-accent-glow transition-all flex items-center justify-center gap-3 cursor-pointer"
          >
            {saving ? 'Synchronizing...' : <><Save size={18} /> Apply Protocols</>}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
