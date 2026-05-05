import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, MessageSquare, LogIn } from 'lucide-react';
import { subscribeToGlobalChat, sendChatMessage } from '../../lib/firebase';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export const GlobalChat: React.FC<{ user: any }> = ({ user }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeToGlobalChat(setMessages);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user) return;
    
    await sendChatMessage(user.uid, user.displayName || 'Operator', inputText);
    setInputText('');
  };

  return (
    <div className="w-full h-full bg-brand-surface/40 border-l border-white/5 flex flex-col backdrop-blur-2xl">
      <div className="p-4 border-b border-white/5 flex items-center gap-2">
        <MessageSquare size={16} className="text-brand-accent" />
        <span className="text-xs font-black uppercase tracking-widest text-white">Global Comms</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!user && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-4">
            <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center">
              <LogIn size={24} className="text-brand-accent opacity-50" />
            </div>
            <p className="text-[10px] text-brand-text-dim uppercase font-black">Authentication Required for Global Comms</p>
          </div>
        )}
        {user && messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-30 italic text-[10px]">
            No tactical data reported...
          </div>
        )}
        {user && messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.senderId === user?.uid ? 'items-end' : 'items-start'}`}>
            <span className="text-[10px] text-brand-text-dim uppercase font-bold mb-1">{msg.senderName}</span>
            <div className={`p-3 rounded-2xl max-w-[80%] text-xs break-words ${msg.senderId === user?.uid ? 'bg-brand-accent text-black font-bold' : 'bg-white/5 text-white'}`}>
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-white/5 flex gap-2">
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={!user}
          placeholder={user ? "Type message..." : "Sync account to chat"}
          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-brand-accent transition-all disabled:opacity-50"
        />
        <button 
          type="submit" 
          disabled={!user}
          className="bg-brand-accent text-black p-3 rounded-xl hover:bg-brand-accent-glow transition-all cursor-pointer disabled:opacity-50 disabled:grayscale"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};
