import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MoreVertical, Phone, Video, Plus, Smile, Mic, Send, Image as ImageIcon, MapPin, FileText, ChevronLeft, X, Check, CheckCheck } from 'lucide-react';
import { format } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { socket } from '../lib/socket';

interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: any;
  isRead?: boolean;
}

export default function ChatWindow() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user, setActiveChat, setActiveCall, onlineUsers } = useAppStore();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const recordInterval = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync otherUser with onlineUsers search
  const realTimeStatus = onlineUsers.find(u => u.uid === otherUser?.uid);

  useEffect(() => {
    // Listen for typing events
    const handleTyping = (data: { fromUid: string, chatId: string, isTyping: boolean }) => {
      if (data.chatId === chatId) {
        setTypingUser(data.isTyping ? data.fromUid : null);
      }
    };

    socket.on('user:typing', handleTyping);
    return () => {
      socket.off('user:typing', handleTyping);
    };
  }, [chatId]);

  useEffect(() => {
    if (inputValue.trim()) {
      socket.emit('typing:start', { fromUid: user?.uid, toUid: otherUser?.uid, chatId });
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing:stop', { fromUid: user?.uid, toUid: otherUser?.uid, chatId });
      }, 3000);
    } else {
      socket.emit('typing:stop', { fromUid: user?.uid, toUid: otherUser?.uid, chatId });
    }
  }, [inputValue, chatId, user?.uid, otherUser?.uid]);

  const toggleVoicePlayback = (msgId: string, durationStr: string) => {
    if (playingVoice === msgId) {
      audioRef.current?.pause();
      setPlayingVoice(null);
    } else {
       // In a real app, msg.content would be a URL. Here we simulate.
       // Since it's a mock, we just toggle UI state.
       setPlayingVoice(msgId);
       setTimeout(() => setPlayingVoice(null), 5000); // Simulate end
    }
  };

  const [selectedMessage, setSelectedMessage] = useState<string | null>(null);
  const longPressTimer = useRef<any>(null);

  const handleTouchStart = (msgId: string) => {
    longPressTimer.current = setTimeout(() => {
      setSelectedMessage(msgId);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const deleteMessage = async (msgId: string) => {
     if (!chatId) return;
     try {
        await deleteDoc(doc(db, 'conversations', chatId, 'messages', msgId));
        setSelectedMessage(null);
     } catch (err) {
        console.error(err);
     }
  };

  useEffect(() => {
    if (isRecording) {
      recordInterval.current = setInterval(() => {
        setRecordDuration(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(recordInterval.current);
      setRecordDuration(0);
    }
    return () => clearInterval(recordInterval.current);
  }, [isRecording]);

  useEffect(() => {
    if (!chatId || !user?.uid) return;

    const fetchChatDetails = async () => {
      const chatDoc = await getDoc(doc(db, 'conversations', chatId));
      if (chatDoc.exists()) {
        const data = chatDoc.data();
        const otherId = data.participants.find((p: string) => p !== user.uid);
        if (otherId) {
          const userDoc = await getDoc(doc(db, 'users', otherId));
          if (userDoc.exists()) setOtherUser(userDoc.data());
        }
      }
    };
    fetchChatDetails();

    const q = query(collection(db, 'conversations', chatId, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];
      setMessages(msgs);

      // Mark messages as read
      msgs.forEach(async (msg) => {
        if (msg.senderId !== user.uid && !msg.isRead) {
          try {
            await updateDoc(doc(db, 'conversations', chatId, 'messages', msg.id), {
              isRead: true
            });
          } catch (err) {
            // Silently fail if we can't update (e.g. permission issues or already updated)
          }
        }
      });
    });

    return () => unsubscribe();
  }, [chatId, user]);

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    // Scroll down whenever messages change
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim() || !chatId || !user?.uid) return;
    
    const textToSend = inputValue;
    setInputValue('');
    socket.emit('typing:stop', { fromUid: user?.uid, toUid: otherUser?.uid, chatId });
    
    try {
      await addDoc(collection(db, 'conversations', chatId, 'messages'), {
        senderId: user.uid,
        content: textToSend,
        createdAt: serverTimestamp(),
        isRead: false
      });
      
      await updateDoc(doc(db, 'conversations', chatId), {
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSend();
  };

  const renderStatus = () => {
    if (typingUser) return <span className="text-white font-medium italic">Typing...</span>;
    if (realTimeStatus?.status === 'online') return 'Online';
    if (realTimeStatus?.lastSeen) {
       const date = new Date(realTimeStatus.lastSeen);
       return `last seen ${format(date, 'HH:mm')}`;
    }
    return otherUser?.status === 'online' ? 'Online' : 'last seen recently';
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#050505] overflow-hidden z-10">
      {/* Header */}
      <div className="flex-shrink-0 min-h-[60px] bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 z-[100] relative w-full py-2">
        <div className="flex items-center gap-3 flex-1 min-w-0 pr-4">
          <button 
            onClick={() => {
              setActiveChat(null);
              navigate('/');
            }}
            className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          
          <div className="relative flex-shrink-0 flex items-center justify-center">
            <img 
              src={otherUser?.avatar || "https://i.pravatar.cc/100?img=1"} 
              className="w-[40px] h-[40px] rounded-full object-cover flex-shrink-0 bg-white/5 border border-white/10" 
              alt="avatar"
              onError={(e) => { (e.target as HTMLImageElement).src = 'https://i.pravatar.cc/100?img=1'; }}
            />
            {realTimeStatus?.status === 'online' && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full z-10" />
            )}
          </div>
          
          <div className="flex-1 min-w-0 flex flex-col justify-center select-none overflow-hidden">
            <div className="font-semibold text-white text-[16px] leading-tight truncate">
              {otherUser?.displayName || 'Loading...'}
            </div>
            <div className="text-zinc-400 text-[12px] truncate mt-0.5">
              {renderStatus()}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-white flex-shrink-0 min-w-max visible">
          <button 
             onClick={() => {
                if (!otherUser) return;
                setActiveCall({ type: 'audio', status: 'ringing', user: otherUser });
                socket.emit('call:initiate', { from: user, to: otherUser, type: 'audio' });
             }}
             className="hover:bg-white/10 transition-colors cursor-pointer w-10 h-10 rounded-full flex justify-center items-center flex-shrink-0"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button 
             onClick={() => {
                if (!otherUser) return;
                setActiveCall({ type: 'video', status: 'ringing', user: otherUser });
                socket.emit('call:initiate', { from: user, to: otherUser, type: 'video' });
             }}
             className="hover:bg-white/10 transition-colors cursor-pointer w-10 h-10 rounded-full flex justify-center items-center flex-shrink-0"
          >
            <Video className="w-5 h-5" />
          </button>
          <button className="hover:bg-white/10 transition-colors cursor-pointer w-10 h-10 rounded-full flex justify-center items-center flex-shrink-0 sm:hidden">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4 pb-[80px] flex flex-col gap-2 relative z-10 custom-scrollbar"
      >
        {messages.map((msg, index) => {
          const isMe = msg.senderId === user?.uid;
          const prevMsg = index > 0 ? messages[index - 1] : null;
          const showTail = !prevMsg || prevMsg.senderId !== msg.senderId;

          const isVoiceMessage = msg.content.startsWith('[Voice Message]');
          const contentDisplay = isVoiceMessage ? (
             <div className="flex items-center gap-3 w-[160px]">
                <button 
                  onClick={() => toggleVoicePlayback(msg.id, msg.content.split('|')[1])}
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-lg ${isMe ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200'}`}
                >
                   {playingVoice === msg.id ? (
                      <div className="flex gap-1">
                        <div className="w-1.5 h-4 bg-current rounded-full" />
                        <div className="w-1.5 h-4 bg-current rounded-full" />
                      </div>
                   ) : (
                      <div className="w-0 h-0 border-t-[7px] border-t-transparent border-l-[12px] border-l-current border-b-[7px] border-b-transparent ml-1" />
                   )}
                </button>
                <div className="flex-1 overflow-hidden h-6 flex items-center gap-[2.5px]">
                   {[...Array(15)].map((_, i) => (
                     <motion.div 
                       key={i} 
                       animate={playingVoice === msg.id ? { height: ['20%', '100%', '20%'] } : { height: '30%' }}
                       transition={playingVoice === msg.id ? { repeat: Infinity, duration: 0.5, delay: i * 0.05 } : {}}
                       className={`flex-1 rounded-full ${isMe ? 'bg-black/30' : 'bg-white/40'}`} 
                     />
                   ))}
                </div>
                <span className="text-[11px] font-bold whitespace-nowrap opacity-70">{msg.content.split('|')[1] || '0:05'}</span>
             </div>
          ) : (
             <p>{msg.content}</p>
          );

          return (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className={`flex flex-col max-w-[75%] ${isMe ? 'self-end' : 'self-start'} relative`}
              onTouchStart={() => handleTouchStart(msg.id)}
              onTouchEnd={handleTouchEnd}
              onMouseDown={() => handleTouchStart(msg.id)}
              onMouseUp={handleTouchEnd}
              onMouseLeave={handleTouchEnd}
            >
              {selectedMessage === msg.id && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute -top-10 right-0 z-[100] flex gap-2"
                >
                  <button 
                    onClick={() => deleteMessage(msg.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg"
                  >
                    Delete
                  </button>
                  <button 
                    onClick={() => setSelectedMessage(null)}
                    className="bg-white/20 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg"
                  >
                    Cancel
                  </button>
                </motion.div>
              )}
              <div 
                className={`relative px-4 py-2.5 text-[15px] leading-relaxed shadow-sm
                  ${isMe 
                    ? `bg-white text-black rounded-[22px] ${showTail ? 'rounded-br-[4px]' : ''}` 
                    : `bg-[#1A1A1A] border border-white/[0.05] text-white rounded-[22px] ${showTail ? 'rounded-bl-[4px]' : ''}`
                  } ${selectedMessage === msg.id ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-black' : ''}`}
              >
                {contentDisplay}
                <div className={`flex items-center gap-1 mt-0.5 text-[10px] font-medium tracking-wide
                  ${isMe ? 'text-black/50 justify-end' : 'text-zinc-500 justify-start'}
                `}>
                  {(() => {
                    if (!msg.createdAt) return format(new Date(), 'HH:mm');
                    try {
                      if (typeof msg.createdAt.toDate === 'function') {
                        return format(msg.createdAt.toDate(), 'HH:mm');
                      }
                      if (msg.createdAt.seconds) {
                        return format(new Date(msg.createdAt.seconds * 1000), 'HH:mm');
                      }
                      return format(new Date(msg.createdAt), 'HH:mm');
                    } catch (e) {
                      return '';
                    }
                  })()}
                  {isMe && (
                    <div className="ml-1">
                      {msg.isRead ? (
                        <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-zinc-400" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center min-h-[64px] pb-4 px-4 sm:px-4 bg-[#0A0A0A]/90 backdrop-blur-xl border-t border-white/5 gap-2 sm:gap-3 z-[999] w-full pt-2">
          <div className="relative shrink-0 flex items-center">
            <button 
              onClick={() => setShowAttachMenu(!showAttachMenu)}
              className={`w-11 h-11 rounded-full bg-white/5 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 ${isRecording ? 'opacity-0 scale-50 pointer-events-none' : ''}`}
            >
              <Plus className="w-6 h-6 transition-transform duration-300" style={{ transform: showAttachMenu ? 'rotate(45deg)' : 'rotate(0deg)' }} />
            </button>
            
            <AnimatePresence>
              {showAttachMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute bottom-[56px] left-0 bg-[#1A1A1A] border border-white/10 rounded-3xl p-2 flex flex-col gap-1 origin-bottom-left shadow-2xl min-w-[170px]"
                >
                  {[ 
                    { icon: ImageIcon, color: 'text-indigo-400', label: 'Gallery' },
                    { icon: FileText, color: 'text-emerald-400', label: 'Document' },
                    { icon: MapPin, color: 'text-rose-400', label: 'Location' }
                  ].map((item, i) => (
                    <button key={i} className="flex items-center gap-3.5 px-4 py-3 hover:bg-white/5 rounded-2xl transition-colors text-left group cursor-pointer">
                      <item.icon className={`w-5 h-5 ${item.color}`} />
                      <span className="text-[15px] font-medium text-white">{item.label}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className={`flex-1 bg-white/5 border border-white/10 rounded-[24px] flex items-center h-[46px] min-w-0 overflow-hidden transition-all duration-300 ${isRecording ? '-ml-[48px] bg-red-500/10 border-red-500/30' : ''}`}>
            {isRecording ? (
               <div className="flex-1 flex items-center justify-between px-4 animate-pulse">
                 <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-red-500" />
                   <span className="text-white text-[15px] font-mono">
                     {Math.floor(recordDuration / 60)}:{(recordDuration % 60).toString().padStart(2, '0')}
                   </span>
                 </div>
                 <span className="text-red-400 text-sm font-medium">Recording</span>
               </div>
            ) : (
                <>
                  <input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Message..."
                    className="flex-1 w-full bg-transparent text-white placeholder-zinc-500 focus:outline-none py-2 px-4 text-[15px] leading-normal"
                  />
                  <button className="p-3 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0">
                    <Smile className="w-[22px] h-[22px]" />
                  </button>
                </>
            )}
          </div>

          <div className="shrink-0">
            {inputValue ? (
              <motion.button 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={handleSend}
                className="w-11 h-11 bg-white rounded-full flex items-center justify-center text-black cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.3)]"
              >
                <Send className="w-5 h-5 ml-0.5" />
              </motion.button>
            ) : isRecording ? (
              <motion.button 
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                onClick={() => {
                  setIsRecording(false);
                  if (recordDuration > 0) {
                     // Simulate sending voice message
                     const formattedTime = `${Math.floor(recordDuration / 60)}:${(recordDuration % 60).toString().padStart(2, '0')}`;
                     addDoc(collection(db, 'conversations', chatId!, 'messages'), {
                        senderId: user?.uid,
                        content: `[Voice Message]|${formattedTime}`,
                        createdAt: serverTimestamp()
                     });
                     updateDoc(doc(db, 'conversations', chatId!), { updatedAt: serverTimestamp() });
                  }
                }}
                className="w-11 h-11 bg-red-500 rounded-full flex items-center justify-center text-white cursor-pointer shadow-[0_0_20px_rgba(239,68,68,0.4)] relative"
              >
                <Send className="w-5 h-5 ml-0.5 absolute z-10" />
                <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-50" />
              </motion.button>
            ) : (
              <motion.button 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={() => setIsRecording(true)}
                className="w-11 h-11 bg-white/5 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Mic className="w-5 h-5" />
              </motion.button>
            )}
          </div>
      </div>
    </div>
  );
}
