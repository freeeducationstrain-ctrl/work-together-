import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Phone, Users, Shield, ArrowRight, Gift, Lock } from 'lucide-react';
import { playSound, triggerHaptic } from '../utils/audio';
import { 
  signUpWithEmailAndPassword, 
  signInWithEmailAndPasswordService
} from '../services/db';

interface LandingViewProps {
  onAuthSuccess: (user: any, isNewUser: boolean) => void;
}

export default function LandingView({ onAuthSuccess }: LandingViewProps) {
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [showReferralInput, setShowReferralInput] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const phoneDisplay = "+1 (251) 655-238-885";
  const phoneHref = "tel:+1251655238885";

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail) {
      playSound('warning');
      setError('Please enter a valid email address or username.');
      setIsSubmitting(false);
      return;
    }

    // Special Admin Bypass check (yonas / 12345Aa@)
    if (authMode === 'signin' && trimmedEmail.toLowerCase() === 'yonas' && trimmedPassword === '12345Aa@') {
      const adminProfile = {
        email: 'yonas',
        displayName: 'Admin Yonas',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        balance: 999.00,
        totalEarned: 999.00,
        tasksCompleted: 0,
        accountAgeDays: 100,
        withdrawalEligibleDate: new Date().toISOString(),
        currentStreak: 0,
        lastTaskDate: null,
        dailyTasksCompleted: 0,
        referralCode: 'ADMIN_YONAS',
        deviceId: 'ADMIN_UNIT_1',
        instantSignUp: true,
        companyName: "Work Together",
        supportPhone: "+1 (251) 655-238-885",
        isSandbox: true,
        isAdmin: true
      };
      
      playSound('success');
      triggerHaptic();
      onAuthSuccess(adminProfile, false);
      setIsSubmitting(false);
      return;
    }

    // Basic email validating regex (bypassed if administrator username is yonas)
    if (trimmedEmail.toLowerCase() !== 'yonas') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        playSound('warning');
        setError('Email address is incorrect. Please double check.');
        setIsSubmitting(false);
        return;
      }
    }

    if (!trimmedPassword || trimmedPassword.length < 6) {
      playSound('warning');
      setError('Password must be at least 6 characters.');
      setIsSubmitting(false);
      return;
    }

    try {
      if (authMode === 'signup') {
        const userProfile = await signUpWithEmailAndPassword(
          trimmedEmail, 
          trimmedPassword, 
          referredBy ? referredBy.trim() : undefined
        );
        playSound('success');
        triggerHaptic();
        onAuthSuccess(userProfile, true);
      } else {
        const userProfile = await signInWithEmailAndPasswordService(
          trimmedEmail,
          trimmedPassword
        );
        playSound('success');
        triggerHaptic();
        onAuthSuccess(userProfile, false);
      }
    } catch (err: any) {
      playSound('warning');
      if (err instanceof Error) {
        if (err.message === "this email is registered before") {
          setError("this email is registered before");
        } else if (
          err.message.includes("auth/id-token-revoked") || 
          err.message.includes("auth/user-not-found") || 
          err.message.includes("auth/wrong-password") || 
          err.message.includes("invalid-credential") ||
          err.message.includes("invalid-email")
        ) {
          setError("Invalid email address or incorrect password.");
        } else {
          setError(err.message);
        }
      } else {
        setError(String(err));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="landing_view_screen" className="relative flex flex-col min-h-dvh bg-slate-900 text-white overflow-hidden font-sans">
      
      {/* Background Watermark & Floating Coins Elements */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        <div className="absolute -top-1/4 -right-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[120px] font-black text-white/[0.015] leading-none text-center">
          WORK TOGETHER
        </div>
        
        {/* Animated Coins */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-amber-400 font-mono text-xl md:text-2xl font-bold opacity-30 select-none"
            initial={{ 
              x: Math.random() * window.innerWidth, 
              y: window.innerHeight + 100,
              rotate: 0 
            }}
            animate={{ 
              y: -100, 
              rotate: 360,
              opacity: [0, 0.4, 0.4, 0]
            }}
            transition={{ 
              duration: 8 + Math.random() * 6, 
              repeat: Infinity, 
              delay: i * 2,
              ease: "linear"
            }}
          >
            🪙
          </motion.div>
        ))}
      </div>

      {/* Top Header */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center font-bold text-lg shadow-lg shadow-emerald-900/30 ring-2 ring-emerald-500/30">
            WT
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-tight">Work Together</h1>
            <p className="text-[10px] text-amber-400 font-medium font-mono uppercase tracking-wider">Earn Together</p>
          </div>
        </div>
        
        <a 
          href={phoneHref}
          onClick={() => { playSound('click'); triggerHaptic(); }}
          className="flex items-center space-x-1 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20 transition-all cursor-pointer ring-offset-2 ring-offset-slate-900 focus:outline-none"
        >
          <Phone className="w-3.5 h-3.5 shrink-0 animate-bounce" />
          <span>Call Support</span>
        </a>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-grow flex flex-col justify-center px-6 py-8 max-w-md mx-auto w-full">
        
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, type: 'spring' }}
            className="inline-block px-3 py-1 rounded-full bg-emerald-900/50 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-3 tracking-wide"
          >
            🚀 $0.12 Instant Rewards Per Task
          </motion.div>
          
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="text-4xl font-extrabold tracking-tight text-white leading-tight sm:text-5xl"
          >
            Earn Real Cash <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-amber-400">
              By Watching Ads
            </span>
          </motion.h2>

          <p className="mt-3 text-slate-300 text-sm max-w-sm mx-auto leading-relaxed">
            Create an account or sign in with your email and password to start securing payouts.
          </p>
        </div>

        {/* Input Card Container */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="bg-slate-800/80 border border-slate-700/50 p-6 rounded-2xl shadow-xl backdrop-blur-md"
        >
          {/* Custom Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1 rounded-xl mb-5 border border-slate-700/40">
            <button
              type="button"
              onClick={() => { playSound('click'); setAuthMode('signup'); setError(''); }}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                authMode === 'signup' 
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-850/50'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => { playSound('click'); setAuthMode('signin'); setError(''); }}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                authMode === 'signin' 
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-850/50'
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 ml-1">
                Email Address or Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  id="email"
                  type="text"
                  required
                  placeholder="name@example.com or admin username"
                  value={email}
                  disabled={isSubmitting}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  onFocus={() => { setIsFocused(true); playSound('click'); }}
                  onBlur={() => setIsFocused(false)}
                  className={`w-full bg-slate-900 border ${
                    isFocused ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-700'
                  } outline-none rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 text-base transition-all duration-300 shadow-inner`}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 ml-1">
                Password (min 6 characters)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  disabled={isSubmitting}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  onFocus={() => { setIsPasswordFocused(true); playSound('click'); }}
                  onBlur={() => setIsPasswordFocused(false)}
                  className={`w-full bg-slate-900 border ${
                    isPasswordFocused ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-700'
                  } outline-none rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 text-base transition-all duration-300 shadow-inner`}
                />
              </div>
              {error && (
                <div className="mt-2.5">
                  <p className="text-red-400 text-xs ml-1 flex items-start gap-1 leading-relaxed">
                    <span className="shrink-0 mt-0.5">⚠️</span> 
                    <span>{error}</span>
                  </p>
                </div>
              )}
            </div>

            {/* Referral Toggle */}
            {authMode === 'signup' && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowReferralInput(!showReferralInput);
                  }}
                  className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 cursor-pointer select-none ml-1 focus:outline-none"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>{showReferralInput ? 'Remove Invite Code' : 'Have an Invite Code?'}</span>
                </button>

                {showReferralInput && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-2 overflow-hidden"
                  >
                    <input
                      type="text"
                      placeholder="Enter Referral Code (Optional)"
                      value={referredBy}
                      disabled={isSubmitting}
                      onChange={(e) => setReferredBy(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 px-4 text-white text-sm placeholder-slate-500 tracking-wider uppercase"
                    />
                    <p className="text-[10px] text-slate-400 mt-1 ml-1">
                      Adds a $1.00 connection reward to your inviting colleague.
                    </p>
                  </motion.div>
                )}
              </div>
            )}

            {/* Launch Button */}
            <motion.button
              whileActive={{ scale: 0.98 }}
              disabled={isSubmitting}
              className={`w-full h-13 mt-2 text-white font-bold text-base rounded-xl flex items-center justify-center space-x-2 transition-all shadow-lg cursor-pointer select-none relative overflow-hidden group focus:outline-none ring-2 ring-emerald-400/20 ring-offset-2 ring-offset-slate-800 ${
                isSubmitting 
                  ? 'bg-slate-700 cursor-not-allowed opacity-80' 
                  : 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 hover:shadow-emerald-500/10 shadow-emerald-950/40'
              }`}
            >
              <span>{isSubmitting ? 'Processing...' : authMode === 'signup' ? 'Start Earning with Work Together' : 'Access Your Account'}</span>
              <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
            </motion.button>

          </form>
        </motion.div>

        {/* Social Proof Stats */}
        <div className="mt-8 flex items-center justify-center space-x-6 text-slate-400">
          <div className="flex items-center space-x-2 text-xs">
            <Users className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold text-slate-300">5,000+ Active Members</span>
          </div>
          <div className="w-px h-4 bg-slate-800" />
          <div className="flex items-center space-x-2 text-xs">
            <Shield className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-300">Secured Payments</span>
          </div>
        </div>

      </main>

      {/* Persistent Footer */}
      <footer className="relative z-10 w-full mt-auto px-6 py-6 border-t border-slate-800 bg-slate-950/80 text-center">
        <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
          Need support? Reach our certified staff 24/7/365:
        </p>
        <div className="mt-2.5 inline-flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <a 
            href={phoneHref}
            onClick={() => { playSound('click'); triggerHaptic(); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/30 text-emerald-400 text-sm font-semibold transition-all cursor-pointer shadow-md select-none ring-offset-slate-950"
          >
            📞 Run Call Support: <span className="font-mono text-white underline">{phoneDisplay}</span>
          </a>
          
          <a 
            href="mailto:support@worktogether.com"
            onClick={() => { playSound('click'); triggerHaptic(); }}
            className="text-slate-300 hover:text-white text-xs underline cursor-pointer"
          >
            ✉️ support@worktogether.com
          </a>
        </div>
        
        <p className="text-[10px] text-slate-500 mt-4 tracking-wider uppercase font-mono">
          © 2026 Work Together Ltd. All Rights Reserved
        </p>
      </footer>
    </div>
  );
}
