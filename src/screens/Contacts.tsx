import React, { useState, useRef, useEffect } from 'react';
import { Users, Plus, Search, Loader2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import Logo from '../components/Logo';
import { AnimatePresence, motion } from 'framer-motion';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Contacts() {
  const { user, onlineUsers } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myStatuses, setMyStatuses] = useState<{url: string, type: string}[]>([]);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user?.uid) return;

    // Fetch conversation partners to get contacts list
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const partnersSet = new Set<string>();
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        (data.participants || []).forEach((p: string) => {
          if (p !== user.uid) partnersSet.add(p);
        });
      });

      const partnerIds = Array.from(partnersSet);
      if (partnerIds.length === 0) {
        setContacts([]);
        setLoading(false);
        return;
      }

      const usersQuery = query(collection(db, 'users'), where('__name__', 'in', partnerIds.slice(0, 10)));
      const usersSnap = await getDocs(usersQuery);
      
      const fetchedContacts = usersSnap.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      }));

      setContacts(fetchedContacts);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleStatusUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploading(true);
      const newFiles = Array.from(e.target.files) as File[];
      
      setTimeout(() => {
        const fileUrls = newFiles.slice(0, 2).map((file: File) => ({
          url: URL.createObjectURL(file), 
          type: file.type.startsWith('video/') ? 'video' : 'image'
        }));
        
        setMyStatuses(prev => [...prev, ...fileUrls]);
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }, 1500); 
    }
  };

  const filteredContacts = contacts.filter(c => 
    c.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-full flex flex-col bg-[#020202] font-sans overflow-hidden">
      {/* Header */}
      <div className="px-6 py-6 pb-2 shrink-0 bg-transparent relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo size={32} className="text-white opacity-80" />
          <h1 className="text-3xl font-semibold tracking-tight text-white">Contacts</h1>
        </div>
        <div className="w-[38px] h-[38px] rounded-full flex items-center justify-center bg-white/5 border border-white/10 cursor-pointer">
          <Users className="w-5 h-5 text-white" />
        </div>
      </div>
      
      {/* Stories / Status Rings */}
      <div className="px-6 py-4 flex gap-4 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex flex-col items-center shrink-0 group relative">
          <button 
            onClick={() => fileInputRef.current?.click()} 
            className="w-[60px] h-[60px] rounded-full border border-dashed border-white/30 flex flex-col items-center justify-center bg-white/[0.02] hover:bg-white/5 transition-all cursor-pointer relative overflow-hidden ring-4 ring-black"
          >
            {uploading ? (
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            ) : myStatuses.length > 0 ? (
               <div className="w-full h-full p-0.5 rounded-full bg-gradient-to-tr from-green-400 to-emerald-600">
                  <div className="w-full h-full rounded-full border-2 border-black overflow-hidden bg-zinc-900 relative">
                     {myStatuses[myStatuses.length - 1].type === 'video' ? (
                       <video src={myStatuses[myStatuses.length - 1].url} className="w-full h-full object-cover" muted />
                     ) : (
                       <img src={myStatuses[myStatuses.length - 1].url} className="w-full h-full object-cover" alt="status" />
                     )}
                     <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Plus className="w-5 h-5 text-white" />
                     </div>
                  </div>
               </div>
            ) : (
              <Plus className="w-6 h-6 text-zinc-500 group-hover:text-white transition-colors" />
            )}
          </button>
          <span className="text-[12px] text-zinc-400 mt-2 font-medium">Add Status</span>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="video/*,image/*" 
            multiple
            onChange={handleStatusUpload} 
          />
        </div>

        {/* Real-time Status for Contacts ONLY */}
        {contacts.map(contact => {
          const isOnline = onlineUsers.some(u => u.uid === contact.uid && u.status === 'online');
          if (!isOnline) return null;
          
          return (
            <div key={contact.uid} className={`flex flex-col items-center shrink-0 group cursor-pointer`}>
               <div className="w-[60px] h-[60px] rounded-full p-[2px] bg-gradient-to-tr from-green-500 via-emerald-500 to-teal-500 flex items-center justify-center relative overflow-hidden">
                 <div className="w-[56px] h-[56px] rounded-full border-[3px] border-black overflow-hidden bg-[#111111]">
                   <img src={contact.avatar || "https://i.pravatar.cc/150"} alt="avatar" className="w-full h-full object-cover" />
                 </div>
               </div>
               <span className="text-[12px] text-white mt-2 font-medium tracking-wide truncate max-w-[65px]">{contact.displayName}</span>
            </div>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="px-6 pb-4 mt-2 shrink-0">
        <div className="relative group">
          <Search className="absolute left-[16px] top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-zinc-500 group-focus-within:text-white transition-colors" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find contact by name..." 
            className="w-full bg-white/5 text-[15px] text-white rounded-[20px] py-3.5 pl-11 pr-4 placeholder-zinc-500 focus:outline-none focus:bg-white/10 transition-all border border-transparent focus:border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
          />
        </div>
      </div>

      {/* Contact List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col items-center">
        {filteredContacts.length > 0 ? (
          <div className="w-full flex flex-col">
            {filteredContacts.map(contact => (
              <div key={contact.uid} className="flex items-center gap-4 px-6 py-4 hover:bg-white/5 transition-colors cursor-pointer border-b border-white/5">
                <div className="relative">
                  <img src={contact.avatar || "https://i.pravatar.cc/150"} className="w-12 h-12 rounded-full object-cover bg-zinc-900" alt="avatar" />
                  {onlineUsers.some(u => u.uid === contact.uid && u.status === 'online') && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full" />
                  )}
                </div>
                <div className="flex-1 border-none">
                  <h4 className="text-white font-medium">{contact.displayName}</h4>
                  <p className="text-zinc-500 text-sm">{contact.phoneNumber}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <AnimatePresence>
            <motion.div 
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               className="w-full h-full flex flex-col items-center justify-center p-8 mt-10"
            >
               <div className="w-20 h-20 rounded-[28px] bg-white/[0.02] border border-white/5 flex items-center justify-center mb-6 shadow-2xl relative overflow-hidden">
                 <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-50" />
                 <Users className="w-8 h-8 text-zinc-600 relative z-10" />
               </div>
               <h3 className="text-white text-[17px] font-semibold mb-2">No contacts yet</h3>
               <p className="text-zinc-500 text-[14px] text-center max-w-[240px] leading-relaxed">
                 {searchQuery ? `We couldn't find "${searchQuery}" in your contacts.` : 'Sync your contacts or use the + button to add someone new.'}
               </p>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
