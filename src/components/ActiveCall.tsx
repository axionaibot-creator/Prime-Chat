import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Volume2, VolumeX, Check } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { socket } from '../lib/socket';

export default function ActiveCall() {
  const { activeCall, setActiveCall, user } = useAppStore();
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audio] = useState(() => new Audio());

  useEffect(() => {
    if (!activeCall) {
      audio.pause();
      audio.src = '';
      return;
    }

    if (activeCall.status === 'ringing') {
      audio.src = 'https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3';
      audio.loop = true;
      audio.play().catch(e => console.log('Audio play failed:', e));
    } else if (activeCall.status === 'incoming') {
      audio.src = 'https://assets.mixkit.co/active_storage/sfx/1352/1352-preview.mp3';
      audio.loop = true;
      audio.play().catch(e => console.log('Audio play failed:', e));
    } else {
      audio.pause();
      audio.src = '';
    }

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [activeCall?.status, audio]);

  useEffect(() => {
    if (!activeCall) return;
    
    let timer: any;
    if (activeCall.status === 'connected') {
      timer = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    }

    return () => clearInterval(timer);
  }, [activeCall?.status]);

  useEffect(() => {
    if (!activeCall) return;

    // Listen for call being accepted by the other party
    const handleAccepted = () => {
      setActiveCall({ ...activeCall, status: 'connected' });
    };

    // Listen for call being rejected
    const handleRejected = () => {
      setActiveCall(null);
      // Optional: Play a busy tone or alert here
    };

    // Listen for call being ended
    const handleEnded = () => {
      setActiveCall(null);
    };

    socket.on('call:accepted', handleAccepted);
    socket.on('call:rejected', handleRejected);
    socket.on('call:ended', handleEnded);

    return () => {
      socket.off('call:accepted', handleAccepted);
      socket.off('call:rejected', handleRejected);
      socket.off('call:ended', handleEnded);
    };
  }, [activeCall, setActiveCall]);

  if (!activeCall) return null;

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleEndCall = () => {
    // Notify the other party
    if (activeCall.status === 'incoming') {
      socket.emit('call:reject', { to: activeCall.user });
    } else {
      socket.emit('call:end', { to: activeCall.user });
    }
    setActiveCall(null);
  };

  const handleAcceptCall = () => {
    socket.emit('call:accept', { to: activeCall.user });
    setActiveCall({ ...activeCall, status: 'connected' });
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: '100%' }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute inset-0 z-[9999] bg-[#050505] flex flex-col items-center justify-between overflow-hidden"
      >
        {/* Background Blur Effect */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-blue-500/10 to-transparent blur-3xl opacity-50" />
          <img 
            src={activeCall.user?.avatar || "https://i.pravatar.cc/150"} 
            className="w-full h-full object-cover opacity-20 blur-2xl scale-125"
            alt="background"
          />
          <div className="absolute inset-0 bg-black/60" />
        </div>

        {/* Header / Info */}
        <div className="w-full relative z-10 flex flex-col items-center pt-20">
          <motion.div 
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="w-[120px] h-[120px] rounded-full overflow-hidden border-2 border-white/10 shadow-[0_0_40px_rgba(255,255,255,0.1)] relative"
          >
            <img 
              src={activeCall.user?.avatar || "https://i.pravatar.cc/150"} 
              className="w-full h-full object-cover"
              alt="avatar"
            />
            {(activeCall.status === 'ringing' || activeCall.status === 'incoming') && (
              <div className="absolute inset-0 rounded-full border border-white/30 animate-ping opacity-50" />
            )}
          </motion.div>

          <h2 className="text-3xl font-semibold text-white mt-6 tracking-tight">
            {activeCall.user?.displayName || 'Unknown'}
          </h2>
          <p className="text-zinc-400 mt-2 text-lg capitalize">
            {activeCall.status === 'ringing' ? `Calling...` : 
             activeCall.status === 'incoming' ? `Incoming ${activeCall.type} call` :
             formatDuration(duration)}
          </p>
        </div>

        {/* Video simulation if needed */}
        {activeCall.type === 'video' && activeCall.status === 'connected' && !isVideoOff && (
            <div className="absolute top-6 right-6 w-24 h-36 bg-zinc-800 rounded-xl border border-white/10 overflow-hidden z-20 shadow-2xl">
              {/* Simulate local user video feed */}
               <div className="w-full h-full bg-zinc-700 flex items-center justify-center">
                 <Video className="w-8 h-8 text-white/30" />
               </div>
            </div>
        )}

        {/* Controls */}
        <div className="w-full relative z-10 pb-16 px-8">
          <div className="bg-[#111111]/80 backdrop-blur-3xl border border-white/5 rounded-[40px] px-6 py-8 shadow-2xl flex flex-col gap-6">
            
            {activeCall.status === 'incoming' ? (
               <div className="flex items-center justify-center gap-12">
                 <button 
                   onClick={handleEndCall}
                   className="w-[72px] h-[72px] rounded-full bg-red-500 hover:bg-red-400 text-white flex items-center justify-center transition-all shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                 >
                   <PhoneOff className="w-8 h-8" />
                 </button>
                 <button 
                   onClick={handleAcceptCall}
                   className="w-[72px] h-[72px] rounded-full bg-green-500 hover:bg-green-400 text-white flex items-center justify-center transition-all shadow-[0_0_30px_rgba(34,197,94,0.4)]"
                 >
                   <Phone className="w-8 h-8 fill-current" />
                 </button>
               </div>
            ) : (
                <div className="flex items-center justify-around">
                  <button 
                    onClick={() => setIsMuted(!isMuted)}
                    className={`w-[60px] h-[60px] rounded-full flex gap-1 flex-col items-center justify-center transition-all ${isMuted ? 'bg-white/90 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
                  >
                    {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  
                  {activeCall.type === 'video' ? (
                     <button 
                       onClick={() => setIsVideoOff(!isVideoOff)}
                       className={`w-[60px] h-[60px] rounded-full flex gap-1 flex-col items-center justify-center transition-all ${isVideoOff ? 'bg-white/90 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
                     >
                       {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                     </button>
                  ) : (
                    <button 
                      onClick={() => setIsSpeaker(!isSpeaker)}
                      className={`w-[60px] h-[60px] rounded-full flex gap-1 flex-col items-center justify-center transition-all ${isSpeaker ? 'bg-white/90 text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                      {isSpeaker ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                    </button>
                  )}

                  <button 
                    onClick={handleEndCall}
                    className="w-[60px] h-[60px] rounded-full bg-red-500 hover:bg-red-400 text-white flex items-center justify-center transition-all shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                  >
                    <PhoneOff className="w-7 h-7" />
                  </button>
                </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
