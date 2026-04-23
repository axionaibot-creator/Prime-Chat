import { create } from 'zustand';

interface CallState {
  type: 'audio' | 'video';
  user: any;
  status: 'ringing' | 'incoming' | 'connected';
}

// Store for app state
interface AppState {
  user: any | null;
  activeChatId: string | null;
  activeCall: CallState | null;
  onlineUsers: any[];
  theme: 'black' | 'amoled' | 'dark-gray';
  setUser: (user: any) => void;
  setActiveChat: (id: string | null) => void;
  setActiveCall: (call: CallState | null) => void;
  setOnlineUsers: (users: any[]) => void;
  setTheme: (theme: AppState['theme']) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null, 
  activeChatId: null,
  activeCall: null,
  onlineUsers: [],
  theme: 'black',
  setUser: (user) => set({ user }),
  setActiveChat: (id) => set({ activeChatId: id }),
  setActiveCall: (call) => set({ activeCall: call }),
  setOnlineUsers: (users) => set({ onlineUsers: users }),
  setTheme: (theme) => set({ theme }),
}));
