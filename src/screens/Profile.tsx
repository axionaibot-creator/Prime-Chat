import React, { useState, useRef } from 'react';
import { LogOut, Settings, Bell, CircleUserRound, Camera, X, Check, Palette } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { auth, db } from '../lib/firebase';
import Logo from '../components/Logo';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';

export default function Profile() {
  const { user, setUser, theme, setTheme } = useAppStore();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showChatSettings, setShowChatSettings] = useState(false);
  
  // Edit forms
  const [editName, setEditName] = useState(user?.displayName || '');
  const [editGender, setEditGender] = useState(user?.gender || 'not_specified');
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProfile = async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: editName,
        gender: editGender,
      });
      setUser({ ...user, displayName: editName, gender: editGender });
      setShowEditModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && user?.uid) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            avatar: base64String
          });
          setUser({ ...user, avatar: base64String });
        } catch (err) {
          console.error("Avatar update failed", err);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-black overflow-y-auto custom-scrollbar pb-24 relative">
      {/* Brand Header */}
      <div className="pt-8 flex flex-col items-center">
        <Logo size={48} className="text-white/20 mb-2" />
        <span className="text-[10px] font-bold text-white/10 tracking-[0.4em] uppercase">Private OS</span>
      </div>

      {/* Header */}
      <div className="px-5 py-6 flex flex-col items-center justify-center border-b border-[#222222] pt-12">
        <div className="relative group">
          <div className="w-24 h-24 rounded-full border border-[#333333] overflow-hidden mb-4 bg-[#111111]">
            {user?.avatar ? (
              <img src={user.avatar} className="w-full h-full object-cover" alt="Profile" />
            ) : (
              <CircleUserRound className="w-full h-full text-[#666666] p-4" />
            )}
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-4 right-0 w-8 h-8 bg-white rounded-full flex items-center justify-center text-black border-2 border-black hover:scale-110 transition-transform cursor-pointer shadow-lg"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleAvatarChange} 
            className="hidden" 
            accept="image/*" 
          />
        </div>
        
        <h2 className="text-xl font-bold text-white mb-1">{user?.displayName || 'User'}</h2>
        <p className="text-sm text-[#888888] mb-4 font-mono">{user?.phoneNumber || ''}</p>
        
        <button 
          onClick={() => setShowEditModal(true)}
          className="bg-white text-black px-6 py-2 rounded-full font-semibold text-sm hover:bg-[#E0E0E0] transition-colors cursor-pointer"
        >
          Edit Profile
        </button>
      </div>
      
      {/* Settings Options */}
      <div className="px-5 py-6 flex flex-col gap-2">
        <h3 className="text-[#888888] text-xs font-bold uppercase tracking-wider mb-2 px-2">Settings</h3>
        
        <button className="flex items-center gap-4 p-4 hover:bg-[#1A1A1A] rounded-2xl transition-colors text-left group cursor-pointer border border-transparent hover:border-[#333333]">
          <div className="w-10 h-10 rounded-full bg-[#111111] flex items-center justify-center border border-[#222222]">
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-white text-sm font-semibold">Notifications</h4>
            <p className="text-[#666666] text-xs">Sounds & vibrations</p>
          </div>
        </button>

        <button 
          onClick={() => setShowChatSettings(true)}
          className="flex items-center gap-4 p-4 hover:bg-[#1A1A1A] rounded-2xl transition-colors text-left group cursor-pointer border border-transparent hover:border-[#333333]"
        >
          <div className="w-10 h-10 rounded-full bg-[#111111] flex items-center justify-center border border-[#222222]">
            <Settings className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-white text-sm font-semibold">Chat Settings</h4>
            <p className="text-[#666666] text-xs">Theme, wallpaper, chat history</p>
          </div>
        </button>
      </div>

      <div className="px-5 mt-auto mb-6">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 p-4 bg-[#111111] hover:bg-[#1A1A1A] text-red-500 rounded-2xl transition-colors font-semibold border border-[#222222] cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-[#0A0A0A] border border-white/10 rounded-[32px] overflow-hidden relative z-10"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white">Edit Profile</h3>
                  <button onClick={() => setShowEditModal(false)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex flex-col gap-5">
                  <div>
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Display Name</label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Your name"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-white/20 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Gender</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['male', 'female', 'other'].map((g) => (
                        <button
                          key={g}
                          onClick={() => setEditGender(g)}
                          className={`py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                            editGender === g 
                            ? 'bg-white text-black border-white' 
                            : 'bg-white/5 text-zinc-400 border-white/5 hover:border-white/10'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={handleUpdateProfile}
                    disabled={loading}
                    className="w-full bg-white text-black py-4 rounded-2xl font-bold hover:bg-zinc-200 transition-colors mt-2 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? 'Updating...' : (
                      <>
                        <Check className="w-5 h-5" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Chat Settings Modal */}
      <AnimatePresence>
        {showChatSettings && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowChatSettings(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-[#0A0A0A] border border-white/10 rounded-[32px] overflow-hidden relative z-10"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white">Chat Settings</h3>
                  <button onClick={() => setShowChatSettings(false)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex flex-col gap-6">
                  <div>
                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 px-1">
                      <Palette className="w-4 h-4" />
                      Appearance
                    </label>
                    <div className="flex flex-col gap-2">
                      {[
                        { id: 'black', name: 'Black (Default)', color: 'bg-black' },
                        { id: 'amoled', name: 'Amoled Pure', color: 'bg-[#000000]' },
                        { id: 'dark-gray', name: 'Dark Grayish', color: 'bg-[#121212]' }
                      ].map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setTheme(t.id as any)}
                          className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                            theme === t.id 
                            ? 'bg-white/10 border-white/20' 
                            : 'bg-white/5 border-transparent hover:border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full border border-white/20 ${t.color}`} />
                            <span className="text-sm font-medium text-white">{t.name}</span>
                          </div>
                          {theme === t.id && <Check className="w-4 h-4 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5">
                    <p className="text-zinc-500 text-[11px] text-center italic">
                      More chat options coming soon
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
