import React from 'react';
import { motion } from 'framer-motion';
import Logo from '../components/Logo';

export default function Splash() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black relative overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.03)_0%,_transparent_70%)]" />
      
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="z-10 flex flex-col items-center"
      >
        <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border border-white/5"
          />
          <Logo size={80} className="text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]" />
        </div>
        
        <motion.div
           initial={{ opacity: 0, y: 10 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.5, duration: 0.8 }}
           className="text-center"
        >
          <h1 className="font-brand font-bold text-6xl tracking-[-0.03em] text-white">Prime Chat</h1>
          <div className="h-px w-12 bg-white/20 mx-auto my-6" />
          <p className="text-zinc-500 tracking-[0.4em] uppercase text-[10px] font-bold">Secure OS Style</p>
        </motion.div>
      </motion.div>
    </div>
  );
}
