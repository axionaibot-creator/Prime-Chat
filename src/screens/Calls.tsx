import React, { useState, useRef, useEffect } from 'react';
import { PhoneCall, Phone, PhoneOff, PhoneIncoming, PhoneOutgoing } from 'lucide-react';
import { collection, query, where, onSnapshot, doc, deleteDoc, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAppStore } from '../store/useAppStore';
import { format } from 'date-fns';
import Logo from '../components/Logo';
import { motion, AnimatePresence } from 'framer-motion';

export default function Calls() {
  const { user } = useAppStore();
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCall, setSelectedCall] = useState<string | null>(null);
  const longPressTimer = useRef<any>(null);

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'calls'),
      where('participants', 'array-contains', user.uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const callLogs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCalls(callLogs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleTouchStart = (callId: string) => {
    longPressTimer.current = setTimeout(() => {
      setSelectedCall(callId);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const deleteCallLog = async (callId: string) => {
    try {
      await deleteDoc(doc(db, 'calls', callId));
      setSelectedCall(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-black overflow-hidden">
      {/* Header */}
      <div className="px-5 py-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Logo size={32} className="text-white opacity-80" />
          <h1 className="font-brand text-2xl tracking-[2px] font-bold text-white uppercase">Calls</h1>
        </div>
        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
           <PhoneCall className="w-5 h-5 text-white" />
        </div>
      </div>
      
      {/* Call List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {calls.length > 0 ? (
          <div className="flex flex-col">
            {calls.map((call) => {
              const isOutgoing = call.from === user?.uid;
              const time = call.timestamp?.toDate ? format(call.timestamp.toDate(), 'MMM d, HH:mm') : 'Recently';
              
              return (
                <div key={call.id} className="relative">
                  <button 
                    onTouchStart={() => handleTouchStart(call.id)}
                    onTouchEnd={handleTouchEnd}
                    onMouseDown={() => handleTouchStart(call.id)}
                    onMouseUp={handleTouchEnd}
                    onMouseLeave={handleTouchEnd}
                    className={`w-full flex items-center gap-4 px-5 py-4 hover:bg-white/[0.03] transition-colors border-b border-white/[0.05] ${selectedCall === call.id ? 'bg-red-500/10' : ''}`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${call.status === 'missed' ? 'bg-red-500/20' : 'bg-white/5'}`}>
                      <Phone className="w-5 h-5 text-white" />
                    </div>
                    
                    <div className="flex-1 text-left">
                      <h3 className={`font-semibold text-[15px] ${call.status === 'missed' ? 'text-red-500' : 'text-white'}`}>
                        {call.otherPartyName || 'Unknown User'}
                      </h3>
                      <div className="flex items-center gap-1 mt-0.5">
                        {isOutgoing ? (
                          <PhoneOutgoing className="w-3 h-3 text-zinc-500" />
                        ) : (
                          <PhoneIncoming className="w-3 h-3 text-zinc-500" />
                        )}
                        <span className="text-xs text-zinc-500">{time}</span>
                      </div>
                    </div>

                    <div className="text-zinc-500">
                      <Phone className="w-5 h-5" />
                    </div>
                  </button>

                  <AnimatePresence>
                    {selectedCall === call.id && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-red-600 flex items-center justify-between px-6 py-3 overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,0.3)]"
                      >
                         <span className="text-white text-sm font-bold">Delete log?</span>
                         <div className="flex gap-4">
                            <button 
                               onClick={() => deleteCallLog(call.id)} 
                               className="bg-white text-red-600 px-4 py-1 rounded-lg text-xs font-bold uppercase transition-transform active:scale-95"
                            >
                               Delete
                            </button>
                            <button 
                               onClick={() => setSelectedCall(null)} 
                               className="text-white text-xs font-bold uppercase px-2 py-1"
                            >
                               Cancel
                            </button>
                         </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 mt-10">
            <div className="w-20 h-20 rounded-[28px] bg-[#111111] border border-[#222222] flex items-center justify-center mb-4">
              <PhoneCall className="w-8 h-8 text-[#666666]" />
            </div>
            <p className="text-[#888888] text-sm text-center">No recent calls</p>
          </div>
        )}
      </div>
    </div>
  );
}
