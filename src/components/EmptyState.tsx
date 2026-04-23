import React from 'react';
import { MessageSquareDashed } from 'lucide-react';
import { motion } from 'framer-motion';

export default function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 z-10 relative bg-black w-full">
       <motion.div 
         initial={{ scale: 0.9, opacity: 0 }}
         animate={{ scale: 1, opacity: 1 }}
         className="text-center max-w-md relative z-10"
       >
         <div className="w-24 h-24 rounded-full bg-[#1A1A1A] border border-[#333333] flex items-center justify-center mx-auto mb-6">
           <MessageSquareDashed className="w-10 h-10 text-white opacity-60" />
         </div>
         <h2 className="font-brand text-2xl font-bold mb-3 text-white">Chat is Online</h2>
         <p className="text-[#888888] text-sm leading-relaxed mb-8">
           Select a conversation to start messaging, or create a new conversation.
         </p>
         
         <button className="bg-white text-black px-8 py-3 rounded-full font-bold hover:bg-[#E0E0E0] transition-all cursor-pointer">
           New Chat
         </button>
       </motion.div>
    </div>
  );
}
