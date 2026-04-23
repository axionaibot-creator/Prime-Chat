import React from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MessageSquare, PhoneCall, Users } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import ActiveCall from '../components/ActiveCall';

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, activeCall } = useAppStore();
  const isChatView = location.pathname.startsWith('/chat/');

  return (
    <div className="flex justify-center h-[100dvh] bg-[#020202] overflow-hidden items-center p-0 sm:p-8 md:p-12 relative font-sans">
      {/* Deep ambient lighting effect */}
      <div className="absolute inset-0 z-0 hidden sm:block pointer-events-none">
        <div className="absolute top-[10%] left-[20%] w-[600px] h-[600px] bg-white/[0.03] rounded-full blur-[120px] mix-blend-screen" />
        <div className="absolute bottom-[10%] right-[20%] w-[500px] h-[500px] bg-zinc-600/[0.04] rounded-full blur-[100px] mix-blend-screen" />
      </div>

      {/* Frame Container - High End Glass/Metal Bezel Simulation */}
      <div className="w-full h-full max-h-[900px] max-w-[428px] bg-black relative overflow-hidden flex flex-col sm:border-[12px] sm:border-[#0A0A0A] sm:rounded-[60px] sm:ring-1 sm:ring-white/[0.05] sm:shadow-[0_0_80px_rgba(0,0,0,0.8),inset_0_0_20px_rgba(255,255,255,0.02)] z-10 transition-transform duration-500 ease-out">
        
        {/* Active Call UI Overlay */}
        {activeCall && <ActiveCall />}

        {/* Dynamic Inner Layout */}
        <div className="flex-1 w-full h-full relative flex flex-col min-w-0 bg-black overflow-hidden relative z-0">
          <Outlet />
        </div>

        {/* Bottom Nav - Floating Glass Pill */}
        <div 
          className={`absolute bottom-8 left-1/2 -translate-x-1/2 w-[88%] bg-[#111111]/80 backdrop-blur-3xl border border-white/[0.08] rounded-[32px] flex justify-evenly items-center py-3.5 px-2 shadow-[0_20px_40px_rgba(0,0,0,0.6)] z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${isChatView ? 'translate-y-32 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
        >
            <button 
              onClick={() => navigate('/')} 
              className="flex flex-col items-center justify-center cursor-pointer w-14 h-11 relative group"
            >
              <div className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${location.pathname === '/' ? 'bg-white/10 opacity-100' : 'opacity-0 group-hover:opacity-100 bg-white/5'}`} />
              <MessageSquare className={`w-5 h-5 relative z-10 transition-colors duration-300 ${location.pathname === '/' ? 'text-white' : 'text-zinc-500'}`} />
            </button>
            <button 
              onClick={() => navigate('/calls')} 
              className="flex flex-col items-center justify-center cursor-pointer w-14 h-11 relative group"
            >
              <div className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${location.pathname === '/calls' ? 'bg-white/10 opacity-100' : 'opacity-0 group-hover:opacity-100 bg-white/5'}`} />
              <PhoneCall className={`w-5 h-5 relative z-10 transition-colors duration-300 ${location.pathname === '/calls' ? 'text-white' : 'text-zinc-500'}`} />
            </button>
            <button 
              onClick={() => navigate('/contacts')} 
              className="flex flex-col items-center justify-center cursor-pointer w-14 h-11 relative group"
            >
              <div className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${location.pathname === '/contacts' ? 'bg-white/10 opacity-100' : 'opacity-0 group-hover:opacity-100 bg-white/5'}`} />
              <Users className={`w-5 h-5 relative z-10 transition-colors duration-300 ${location.pathname === '/contacts' ? 'text-white' : 'text-zinc-500'}`} />
            </button>
            <button 
              onClick={() => navigate('/profile')} 
              className="flex flex-col items-center justify-center cursor-pointer w-14 h-11 relative group"
            >
               <div className={`absolute inset-0 rounded-2xl transition-opacity duration-300 ${location.pathname === '/profile' ? 'bg-white/10 opacity-100' : 'opacity-0 group-hover:opacity-100 bg-white/5'}`} />
               <img src={user?.avatar || "https://i.pravatar.cc/150?img=68"} className={`w-[26px] h-[26px] rounded-full relative z-10 object-cover ring-2 transition-all duration-300 ${location.pathname === '/profile' ? 'ring-white/80' : 'ring-transparent opacity-60'}`} alt="profile"/>
            </button>
        </div>
      </div>
    </div>
  );
}
