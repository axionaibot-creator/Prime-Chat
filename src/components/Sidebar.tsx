import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, MoreVertical, MessageSquare, Loader2, X, Users, ArrowLeft } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import Logo from '../components/Logo';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, getDocs, addDoc, serverTimestamp, orderBy, limit, doc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';

export default function Sidebar() {
  const { user, activeChatId, setActiveChat, onlineUsers } = useAppStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'chats'|'groups'>('chats');
  const [chats, setChats] = useState<any[]>([]);
  
  // New Chat Modal state
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchPhone, setSearchPhone] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [foundUser, setFoundUser] = useState<any>(null);
  const [searchError, setSearchError] = useState('');

  // Group Create state
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');

  // Fetch real chats from Firebase
  useEffect(() => {
    if (!user?.uid) return;
    
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid)
    );
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // We need to fetch the other participant's details and last message
      const enrichedChats = await Promise.all(chatList.map(async (chat) => {
        let otherUser = { uid: '', displayName: 'Unknown', avatar: 'https://i.pravatar.cc/150?img=1', status: 'offline' };
        
        const otherId = chat.participants.find((id: string) => id !== user.uid);
        if (otherId) {
          const userDocs = await getDocs(query(collection(db, 'users'), where('__name__', '==', otherId)));
          if (!userDocs.empty) {
            otherUser = { uid: otherId, ...(userDocs.docs[0].data() as any) };
          }
        }

        // Fetch last message
        let lastMsg = 'Tap to view messages';
        let msgTime = '';
        
        try {
          const msgQ = query(collection(db, 'conversations', chat.id, 'messages'), orderBy('createdAt', 'desc'), limit(1));
          const msgDocs = await getDocs(msgQ);
          if (!msgDocs.empty) {
            const data = msgDocs.docs[0].data();
            lastMsg = data.content || 'Attachment';
            if (data.createdAt) {
              try {
                if (typeof data.createdAt.toDate === 'function') {
                  msgTime = format(data.createdAt.toDate(), 'HH:mm');
                } else if (data.createdAt.seconds) {
                  msgTime = format(new Date(data.createdAt.seconds * 1000), 'HH:mm');
                } else {
                  msgTime = format(new Date(data.createdAt), 'HH:mm');
                }
              } catch (e) {
                // Formatting fail
              }
            }
          }
        } catch (e) {
          // ignore index errors for now
        }

        const realTimeStatus = onlineUsers.find(u => u.uid === otherUser.uid);

        return {
          ...chat,
          name: chat.type === 'group' ? chat.name : otherUser.displayName,
          avatar: chat.type === 'group' ? chat.avatar || 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=200&auto=format&fit=crop' : otherUser.avatar,
          online: realTimeStatus?.status === 'online',
          lastSeen: realTimeStatus?.lastSeen,
          lastMessage: lastMsg,
          time: msgTime
        };
      }));
      
      setChats(enrichedChats.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
    });
    
    return () => unsubscribe();
  }, [user, onlineUsers]);

  const handleSelect = (id: string) => {
    setActiveChat(id);
    navigate(`/chat/${id}`);
  };

  const handleSearchUser = async () => {
    if (!searchPhone.trim()) return;
    setSearchLoading(true);
    setSearchError('');
    setFoundUser(null);
    
    try {
      const cleanPhone = searchPhone.replace(/\D/g, '');
      const q = query(collection(db, 'users'), where('phoneNumber', '==', cleanPhone));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        if (doc.id === user.uid) {
          setSearchError("You can't start a chat with yourself.");
        } else {
          setFoundUser({ id: doc.id, ...doc.data() });
        }
      } else {
        setSearchError('No user found with this number.');
      }
    } catch (err) {
      setSearchError('Error searching for user.');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleStartChat = async () => {
    if (!foundUser) return;
    
    // Check if chat already exists
    const existingChat = chats.find(c => c.participants?.includes(foundUser.id) && c.type === 'direct');
    if (existingChat) {
      setShowNewChat(false);
      handleSelect(existingChat.id);
      return;
    }
    
    // Create new conversation
    const chatRef = await addDoc(collection(db, 'conversations'), {
      type: 'direct',
      participants: [user.uid, foundUser.id],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    setShowNewChat(false);
    handleSelect(chatRef.id);
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) return;
    try {
       await addDoc(collection(db, 'conversations'), {
          type: 'group',
          name: groupName,
          participants: [user.uid],
          avatar: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=200&auto=format&fit=crop",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
       });
       setGroupName('');
       setShowCreateGroup(false);
       setTab('groups');
    } catch (err) {
       console.error(err);
    }
  };

  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const longPressTimer = useRef<any>(null);

  const handleTouchStart = (chatId: string) => {
    longPressTimer.current = setTimeout(() => {
      setSelectedChat(chatId);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const deleteConversation = async (chatId: string) => {
     try {
        await deleteDoc(doc(db, 'conversations', chatId));
        setSelectedChat(null);
     } catch (err) {
        console.error(err);
     }
  };

  return (
    <div className="w-full h-full flex flex-col shrink-0 bg-black relative overflow-hidden">
      {/* Header */}
      <div className="px-5 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
           <Logo className="text-white" size={32} />
           <h1 className="font-brand text-2xl tracking-[2px] font-bold text-white uppercase">
             {tab === 'groups' ? 'Groups' : 'Prime Chat'}
           </h1>
        </div>
        <div className="flex gap-2">
          {tab === 'chats' ? (
             <button onClick={() => setShowNewChat(true)} className="w-10 h-10 rounded-full flex items-center justify-center bg-[#1A1A1A] hover:bg-[#222222] transition-colors border border-[#333333] cursor-pointer">
               <Plus className="w-5 h-5 text-white" />
             </button>
          ) : (
             <button onClick={() => setShowCreateGroup(true)} className="w-10 h-10 rounded-full flex items-center justify-center bg-white hover:bg-zinc-200 transition-colors border border-white cursor-pointer shadow-[0_0_15px_rgba(255,255,255,0.4)]">
               <Plus className="w-5 h-5 text-black" />
             </button>
          )}
          
          <button 
            onClick={() => setTab(tab === 'chats' ? 'groups' : 'chats')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border cursor-pointer ${tab === 'groups' ? 'bg-[#1A1A1A] border-[#333333]' : 'bg-white border-white'}`}
          >
            {tab === 'groups' ? (
               <MessageSquare className="w-5 h-5 text-white" />
            ) : (
               <Users className="w-5 h-5 text-black" />
            )}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-5 pb-4 mt-2">
        <div className="relative">
          <Search className="absolute left-[14px] top-[11px] w-[18px] h-[18px] text-[#666666]" />
          <input 
            type="text" 
            placeholder="Search messages or people..." 
            className="w-full bg-[#1A1A1A] text-sm text-white rounded-full py-2.5 pl-9 pr-4 placeholder-[#666666] focus:outline-none focus:border-white/20 transition-all border border-[#333333]"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto pb-24 custom-scrollbar">
        {chats.length > 0 ? (
          <div className="flex flex-col">
            {tab === 'groups' && (
               <button 
                onClick={() => setShowCreateGroup(true)}
                className="mx-5 mb-4 p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 hover:bg-white/10 transition-colors group cursor-pointer"
               >
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5 text-black" />
                  </div>
                  <div className="flex-1 text-left">
                    <span className="block text-sm font-bold text-white">Create Group</span>
                    <span className="block text-xs text-zinc-500">Form a new chat room</span>
                  </div>
               </button>
            )}

            {chats.filter(c => (tab === 'groups' ? c.type === 'group' : c.type !== 'group')).map((chat) => (
              <div key={chat.id} className="relative">
                <button 
                  onClick={() => selectedChat !== chat.id && handleSelect(chat.id)}
                  onTouchStart={() => handleTouchStart(chat.id)}
                  onTouchEnd={handleTouchEnd}
                  onMouseDown={() => handleTouchStart(chat.id)}
                  onMouseUp={handleTouchEnd}
                  onMouseLeave={handleTouchEnd}
                  className={`w-full flex items-center gap-3 px-5 py-[14px] transition-all group ${activeChatId === chat.id ? 'bg-[#1A1A1A]' : 'hover:bg-[#1A1A1A]'} ${selectedChat === chat.id ? 'opacity-50 grayscale' : ''}`}
                >
                  <div className="relative shrink-0">
                    <img 
                      src={chat.avatar} 
                      alt={chat.name} 
                      className="w-12 h-12 rounded-full object-cover bg-[#1A1A1A]"
                    />
                    {chat.online && chat.type !== 'group' && (
                      <div className="absolute bottom-0.5 right-0.5 w-[12px] h-[12px] bg-white border-2 border-black rounded-full" />
                    )}
                  </div>
                  
                  <div className="flex-1 overflow-hidden text-left min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-[15px] text-white truncate">{chat.name}</span>
                      <span className="text-[11px] text-[#666666]">
                        {chat.time}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className={`text-[13px] truncate pr-2 ${chat.unread ? 'text-white font-semibold' : 'text-[#888888]'}`}>
                        {chat.online ? chat.lastMessage : (chat.lastSeen ? `last seen ${format(new Date(chat.lastSeen), 'HH:mm')}` : chat.lastMessage)}
                      </span>
                      {chat.unread > 0 && (
                        <div className="shrink-0 ml-2">
                          <span className="bg-white text-black text-[11px] font-bold px-2 py-0.5 rounded-full">
                            {chat.unread}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>

                {selectedChat === chat.id && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="absolute inset-0 z-10 bg-red-600/90 backdrop-blur-md flex items-center justify-between px-6"
                  >
                    <div className="flex flex-col">
                      <span className="text-white font-bold">Delete Chat?</span>
                      <span className="text-white/80 text-xs">All messages will be removed</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => deleteConversation(chat.id)}
                        className="bg-white text-red-600 px-4 py-2 rounded-xl font-bold text-sm shadow-xl"
                      >
                        Delete
                      </button>
                      <button 
                        onClick={() => setSelectedChat(null)}
                        className="text-white font-bold text-sm px-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center mt-10">
            <div className="w-16 h-16 rounded-full bg-[#111111] border border-[#222222] flex items-center justify-center mb-4">
              <MessageSquare className="w-6 h-6 text-[#666666]" />
            </div>
            <p className="text-[#888888] text-sm leading-relaxed mb-4">
              You don't have any ongoing {tab === 'chats' ? 'conversations' : 'group chats'} yet.
            </p>
            <button onClick={() => { if(tab==='chats') setShowNewChat(true); else setShowCreateGroup(true); }} className="bg-white text-black px-6 py-2 rounded-full font-bold text-sm hover:bg-[#E0E0E0] transition-colors cursor-pointer">
              {tab === 'chats' ? 'Start new chat' : 'Create first group'}
            </button>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewChat && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute inset-0 z-50 bg-black flex flex-col"
          >
            <div className="px-5 py-6 flex items-center justify-between border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <button onClick={() => { setShowNewChat(false); setFoundUser(null); setSearchPhone(''); }} className="p-2 hover:bg-[#1A1A1A] rounded-full transition-colors">
                  <ArrowLeft className="w-6 h-6 text-white" />
                </button>
                <h2 className="font-brand text-xl font-bold text-white">Find People</h2>
              </div>
            </div>
            
            <div className="p-5">
              <label className="block text-sm text-[#888888] mb-2">Enter user's phone number</label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  placeholder="5551234..."
                  className="flex-1 bg-[#1A1A1A] border border-[#333333] rounded-full py-3 px-5 text-white placeholder-[#666666] focus:outline-none focus:border-white transition-all font-mono"
                />
                <button 
                  onClick={handleSearchUser}
                  disabled={searchLoading || !searchPhone}
                  className="bg-white text-black px-6 rounded-full font-bold hover:bg-[#E0E0E0] transition-colors disabled:opacity-50 cursor-pointer flex items-center"
                >
                  {searchLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Find'}
                </button>
              </div>
              
              {searchError && (
                <p className="text-red-400 text-sm mt-3">{searchError}</p>
              )}

              {foundUser && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-4 bg-[#111111] border border-[#222222] rounded-3xl flex flex-col items-center"
                >
                  <img src={foundUser.avatar} className="w-20 h-20 rounded-full object-cover mb-3" alt="avatar" />
                  <h3 className="text-white font-bold text-lg">{foundUser.displayName}</h3>
                  <p className="text-[#888888] text-sm mb-6 font-mono">{foundUser.phoneNumber}</p>
                  
                  <button 
                    onClick={handleStartChat}
                    className="w-full bg-white text-black py-3 rounded-full font-bold hover:bg-[#E0E0E0] transition-colors cursor-pointer"
                  >
                    Start Chat
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Group Modal */}
      <AnimatePresence>
        {showCreateGroup && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute inset-0 z-50 bg-black flex flex-col"
          >
            <div className="px-5 py-6 flex items-center justify-between border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <button onClick={() => setShowCreateGroup(false)} className="p-2 hover:bg-[#1A1A1A] rounded-full transition-colors">
                  <ArrowLeft className="w-6 h-6 text-white" />
                </button>
                <h2 className="font-brand text-xl font-bold text-white">Create Group</h2>
              </div>
            </div>
            
            <div className="p-8 flex flex-col items-center">
              <div className="w-24 h-24 rounded-[32px] bg-white/5 border border-white/10 flex items-center justify-center mb-8">
                 <Users className="w-10 h-10 text-white/20" />
              </div>
              
              <div className="w-full space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2 px-1">Group Name</label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Enter group name..."
                    className="w-full bg-[#1A1A1A] border border-[#333333] rounded-2xl py-4 px-5 text-white focus:outline-none focus:border-white transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                  />
                </div>
                
                <button 
                  onClick={handleCreateGroup}
                  disabled={!groupName.trim()}
                  className="w-full bg-white text-black py-4 rounded-2xl font-bold text-lg hover:bg-zinc-200 transition-all disabled:opacity-50 cursor-pointer shadow-[0_5px_15px_rgba(255,255,255,0.2)] active:scale-95"
                >
                  Create Now
                </button>
              </div>
              
              <p className="mt-8 text-zinc-500 text-xs text-center leading-relaxed">
                Groups allow you to chat with multiple people at once. <br/>
                You can add more participants after creating.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
