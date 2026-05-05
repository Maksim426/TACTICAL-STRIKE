import React from 'react';
import { motion } from 'motion/react';
import { ShoppingBag, Star, DollarSign } from 'lucide-react';

const SHOP_ITEMS = [
  { id: 'AK47_GOLD', name: 'AK-47 Gold Edition', price: 5000, type: 'skin', currency: 'coins' },
  { id: 'M4A1_CYBER', name: 'M4A1 Cyber', price: 100, type: 'skin', currency: 'gold' },
  { id: 'G22_SKULL', name: 'G22 Skull', price: 1500, type: 'skin', currency: 'coins' },
];

export const Shop: React.FC = () => {
  return (
    <div className="absolute inset-0 bg-brand-bg/95 z-40 p-10 flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-black italic tracking-tighter uppercase font-display flex items-center gap-4">
          <ShoppingBag className="text-brand-accent" /> Armory Market
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {SHOP_ITEMS.map((item) => (
          <motion.div 
            key={item.id}
            whileHover={{ scale: 1.02 }}
            className="bg-brand-surface border border-white/5 p-6 rounded-2xl flex flex-col gap-4 relative overflow-hidden group"
          >
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <ShoppingBag size={120} />
            </div>
            
            <div className="flex justify-between items-start z-10">
               <div>
                  <span className="text-[10px] text-brand-accent font-bold uppercase tracking-widest">{item.type}</span>
                  <h3 className="text-xl font-black uppercase italic text-white tracking-tight">{item.name}</h3>
               </div>
               <div className="bg-brand-bg/50 px-3 py-1 rounded-full text-[10px] text-white/50 font-bold uppercase">Limited</div>
            </div>

            <div className="h-32 bg-black/40 rounded-xl flex items-center justify-center border border-white/5 z-10">
               {/* Weapon Preview Graphic could be here */}
               <div className="text-white/10 font-black italic text-4xl">PREVIEW</div>
            </div>

            <div className="flex justify-between items-center mt-auto z-10">
               <div className="flex items-center gap-2">
                  {item.currency === 'coins' ? <Star className="text-yellow-400" size={16} /> : <DollarSign className="text-brand-accent" size={16} />}
                  <span className="text-xl font-black font-display text-white">{item.price.toLocaleString()}</span>
               </div>
               <button className="px-6 py-2 bg-brand-accent text-black font-bold uppercase text-xs rounded-lg hover:bg-brand-accent-glow transition-all cursor-pointer">
                  Purchase
               </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
