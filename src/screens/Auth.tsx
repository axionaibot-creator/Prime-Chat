import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store/useAppStore';
import { ArrowRight, Loader2 } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import Logo from '../components/Logo';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function Auth() {
  const { setUser } = useAppStore();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !password || (!isLogin && !name)) return;
    
    setLoading(true);
    setError('');
    
    // Simulate phone auth using email/password under the hood since we skip real OTP
    const cleanPhone = phone.replace(/\D/g, '');
    const email = `${cleanPhone}@chat.local`;
    
    try {
      if (isLogin) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
        if (userDoc.exists()) {
          setUser({ uid: cred.user.uid, ...userDoc.data() });
        }
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const userData = {
          displayName: name,
          phoneNumber: cleanPhone,
          avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=${cleanPhone}`,
          status: 'online',
          createdAt: Date.now()
        };
        await setDoc(doc(db, 'users', cred.user.uid), userData);
        setUser({ uid: cred.user.uid, ...userData });
      }
    } catch (err: any) {
      let errorMessage = err.message.replace('Firebase:', '').trim();
      
      // Friendly error handling for common issues
      if (err.code === 'auth/operation-not-allowed') {
        errorMessage = 'Authentication provider is disabled. You need to enable "Email/Password" in the Firebase Console (Authentication > Sign-in method) to allow users to sign up.';
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        errorMessage = 'Invalid phone number or password.';
      } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = 'An account with this phone number already exists. Please log in instead.';
      } else if (err.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this phone number. Please sign up first.';
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020202] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ y: 20, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[400px] bg-white/[0.02] backdrop-blur-3xl border border-white/[0.08] rounded-[40px] p-8 md:p-10 relative z-10 shadow-[0_0_80px_rgba(0,0,0,0.8)]"
      >
        <div className="text-center mb-10">
          <motion.div 
            initial={{ scale: 0 }} 
            animate={{ scale: 1 }} 
            transition={{ type: "spring", delay: 0.2 }}
            className="w-16 h-16 bg-white/[0.03] rounded-[22px] flex items-center justify-center mx-auto mb-6 shadow-2xl relative overflow-hidden ring-1 ring-white/10"
          >
            <Logo className="text-white" size={32} />
          </motion.div>
          <h2 className="text-3xl font-semibold tracking-tight mb-2 text-white">{isLogin ? 'Welcome back' : 'Create account'}</h2>
          <p className="text-zinc-400 text-sm">{isLogin ? 'Enter your details to sign in' : 'Start chatting effortlessly'}</p>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-200 text-[13px] rounded-2xl text-center leading-relaxed">
            {error}
          </motion.div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                key="name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-white/[0.04] border border-white/[0.06] rounded-[20px] py-4 px-5 text-white placeholder-zinc-500 focus:outline-none focus:border-white/20 focus:bg-white/[0.08] transition-all text-[15px]"
                  required={!isLogin}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone Number (e.g. 5551234)"
            className="w-full bg-white/[0.04] border border-white/[0.06] rounded-[20px] py-4 px-5 text-white placeholder-zinc-500 focus:outline-none focus:border-white/20 focus:bg-white/[0.08] transition-all text-[15px] font-mono tracking-wide"
            required
          />

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full bg-white/[0.04] border border-white/[0.06] rounded-[20px] py-4 px-5 text-white placeholder-zinc-500 focus:outline-none focus:border-white/20 focus:bg-white/[0.08] transition-all text-[15px]"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black rounded-[20px] py-4 font-semibold text-[15px] flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors mt-8 cursor-pointer shadow-[0_0_30px_rgba(255,255,255,0.15)] disabled:opacity-60 disabled:cursor-not-allowed group"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
              <>
                {isLogin ? 'Sign In' : 'Sign Up'}
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            type="button"
            onClick={() => { setIsLogin(!isLogin); setError(''); }} 
            className="text-zinc-500 hover:text-white transition-colors text-[14px] cursor-pointer"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </motion.div>

      {/* Footer Text */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-zinc-600 text-xs tracking-wide">
        End-to-End Encrypted
      </div>
    </div>
  );
}
