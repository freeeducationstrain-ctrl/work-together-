import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Phone, User, Award, Flame, Calendar, Copy, Share2, 
  Settings, Volume2, Gamepad2, Info, Moon, LogOut, ChevronRight, Mail, ShieldAlert, Sparkles, AlertCircle, HelpCircle
} from 'lucide-react';
import { UserProfile } from '../types';
import { logoutActiveUser } from '../services/db';
import { playSound, triggerHaptic } from '../utils/audio';

interface ProfileViewProps {
  user: UserProfile;
  onLogout: () => void;
  onNavigate: (tab: 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support') => void;
}

export default function ProfileView({ user, onLogout, onNavigate }: ProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('wt_sound_enabled') !== 'false');
  const [hapticEnabled, setHapticEnabled] = useState(() => localStorage.getItem('wt_haptic_enabled') !== 'false');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  const phoneHref = "tel:+1251655238885";

  // Handle sharing referral link
  const handleCopyCode = () => {
    playSound('click');
    triggerHaptic();
    
    const referralLink = `https://worktogether.com/signup?ref=${user.referralCode}`;
    navigator.clipboard.writeText(user.referralCode);
    setCopied(true);
    setToastMsg("📋 Referral code copied to clipboard!");
    
    setTimeout(() => {
      setCopied(false);
      setToastMsg('');
    }, 3000);
  };

  const handleShareLink = () => {
    playSound('click');
    triggerHaptic();

    if (navigator.share) {
      navigator.share({
        title: 'Work Together Earning Platform',
        text: `Hey, earn $0.12 per video task watching partner ad sponsorships! Access with my referral code: ${user.referralCode}`,
        url: window.location.origin
      }).catch(err => {
        // Fallback copy
        handleCopyCode();
      });
    } else {
      navigator.clipboard.writeText(`Earn with Work Together! Watch ads for $0.12 reward. Code: ${user.referralCode}`);
      setToastMsg("📋 Referral message copied to clipboard!");
      setTimeout(() => setToastMsg(''), 3000);
    }
  };

  // Toggle setters
  const toggleSound = () => {
    const newVal = !soundEnabled;
    setSoundEnabled(newVal);
    localStorage.setItem('wt_sound_enabled', String(newVal));
    playSound('click', true);
  };

  const toggleHaptic = () => {
    const newVal = !hapticEnabled;
    setHapticEnabled(newVal);
    localStorage.setItem('wt_haptic_enabled', String(newVal));
    triggerHaptic();
    playSound('click');
  };

  const handleLogoutAction = () => {
    playSound('warning');
    triggerHaptic();
    logoutActiveUser();
    onLogout();
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-white pb-24 font-sans select-none">
      
      {/* Sticky top bar */}
      <header className="sticky top-0 z-30 w-full px-4 py-3 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/85 flex items-center justify-between">
        <button 
          onClick={() => { playSound('click'); onNavigate('dashboard'); }}
          className="p-1 px-2.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-350 text-xs flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </button>

        <span className="text-xs font-bold font-mono text-emerald-400">
          User Profile
        </span>

        <a 
          href={phoneHref}
          onClick={() => { playSound('click'); triggerHaptic(); }}
          className="p-1 px-2 text-slate-350 hover:text-white rounded-lg border border-transparent hover:border-slate-800 text-xs flex items-center gap-1 cursor-pointer font-bold"
        >
          <Phone className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>Call WT</span>
        </a>
      </header>

      {/* Main Container */}
      <div className="px-5 py-6 max-w-sm mx-auto w-full space-y-5">
        
        {/* Profile Avatar Header */}
        <div className="bg-slate-800/90 border border-slate-750/70 rounded-3xl p-5 text-center relative overflow-hidden shadow-md">
          <div className="absolute top-2 right-2 flex items-center gap-1 text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono font-black uppercase">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-ping" />
            <span>Verified Member</span>
          </div>

          <div className="flex justify-center mb-3 mt-1">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-amber-500 flex items-center justify-center font-black text-white text-xl shadow-lg ring-3 ring-emerald-500/20">
              WT
            </div>
          </div>

          <h3 className="font-bold text-base tracking-tight text-white line-clamp-1 truncate px-4">
            {user.email}
          </h3>
          <p className="text-[11px] text-slate-400 font-mono mt-1">
            Device: <span className="text-slate-300 font-semibold uppercase">{user.deviceId.slice(0,14)}..</span>
          </p>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
            Registered: {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>

        {/* Lifetime Activity Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          
          {/* Stat 1: Lifetime Balance */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-3 text-center">
            <p className="text-[9px] text-slate-450 uppercase font-black tracking-wider">Lifetime Payouts</p>
            <p className="text-lg font-black font-mono text-emerald-400 mt-1 leading-none">
              ${user.totalEarned.toFixed(2)}
            </p>
            <p className="text-[9px] text-slate-500 font-medium mt-1">Sponsor distributions</p>
          </div>

          {/* Stat 2: Completed Tasks */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-3 text-center">
            <p className="text-[9px] text-slate-450 uppercase font-black tracking-wider">Ads Watched</p>
            <p className="text-lg font-black font-mono text-amber-500 mt-1 leading-none">
              {user.tasksCompleted} / 20
            </p>
            <p className="text-[9px] text-slate-500 font-medium mt-1">Premium sponsor tasks</p>
          </div>

        </div>

        {/* Work Together Referral Program panel */}
        <div className="bg-gradient-to-tr from-indigo-950/60 to-slate-800 border border-indigo-900/30 rounded-2xl p-4 space-y-3.5 shadow-lg relative overflow-hidden">
          <div className="absolute -top-3 -right-3 text-3xl opacity-10 rotate-12">🎁</div>
          
          <div className="space-y-1">
            <span className="text-[9px] text-indigo-400 font-black font-mono uppercase tracking-widest block">
              Work Together Affiliation
            </span>
            <h4 className="text-xs font-black text-white">
              Get $1.00 Cash per Verified Referral Connection
            </h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Invite friends using your unique referral code. Every login with your tag awards you instantly with <b>$1.00</b> directly added to your balance.
            </p>
          </div>

          <div className="bg-slate-900 rounded-xl p-3 flex items-center justify-between border border-slate-750">
            <div>
              <span className="text-[9px] text-slate-500 font-bold block uppercase font-mono">Your Referral Tag</span>
              <span className="text-sm font-black font-mono tracking-wider text-amber-400 uppercase">
                {user.referralCode}
              </span>
            </div>

            <div className="flex space-x-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-650 rounded-md text-slate-400 hover:text-white transition-all cursor-pointer select-none focus:outline-none"
                title="Copy Code"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleShareLink}
                className="p-2 bg-emerald-500 text-slate-950 font-bold rounded-md hover:bg-emerald-400 transition-all cursor-pointer select-none focus:outline-none"
                title="Share Code"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* List of Mock/dummy referred friends list */}
          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] text-slate-400 font-bold">Your Active Team invites (2):</p>
            <div className="space-y-1">
              <div className="flex justify-between items-center bg-slate-900/60 p-2 rounded border border-slate-850 text-[10px] font-mono text-slate-350">
                <span>joh***@support.com</span>
                <span className="text-emerald-500 font-bold">+$1.00 Credited ✅</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900/60 p-2 rounded border border-slate-850 text-[10px] font-mono text-slate-350">
                <span>san***@gmail.com</span>
                <span className="text-emerald-500 font-bold">+$1.00 Credited ✅</span>
              </div>
            </div>
          </div>
        </div>

        {/* General Toggles / Application Settings */}
        <div className="bg-slate-800/80 border border-slate-750/50 rounded-2xl p-4 space-y-3 shadow-md">
          <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider pl-0.5">
            System Preferences
          </h4>

          <div className="space-y-2">
            {/* Tone Toggle */}
            <div className="flex items-center justify-between py-1 text-xs">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="font-bold">Sound Effects Synth</p>
                  <p className="text-[9px] text-slate-500">Audio feedback bell notes</p>
                </div>
              </div>
              
              <button 
                onClick={toggleSound}
                className={`w-9 h-5 rounded-full p-0.5 transition-all outline-none cursor-pointer ${soundEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-all transform ${soundEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="h-px bg-slate-700/40" />

            {/* Haptic Toggle */}
            <div className="flex items-center justify-between py-1 text-xs">
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="font-bold">Haptic / Vibrate Feedback</p>
                  <p className="text-[9px] text-slate-500">Soft phone vibrations</p>
                </div>
              </div>
              
              <button 
                onClick={toggleHaptic}
                className={`w-9 h-5 rounded-full p-0.5 transition-all outline-none cursor-pointer ${hapticEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-all transform ${hapticEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="h-px bg-slate-700/40" />

            {/* Dark Mode: Fixed */}
            <div className="flex items-center justify-between py-1 text-xs opacity-70">
              <div className="flex items-center gap-2.5">
                <Moon className="w-4 h-4 text-amber-400" />
                <div>
                  <p className="font-bold">OLED Dark Slates Theme</p>
                  <p className="text-[9px] text-slate-500">Optimized eye-protect active view</p>
                </div>
              </div>
              
              <span className="text-[9px] text-amber-500 font-mono font-bold uppercase py-0.5 px-2 rounded bg-amber-500/10 border border-amber-500/20">
                LOCKED ON
              </span>
            </div>
          </div>
        </div>



        {/* Logout session Action */}
        <div>
          <button
            onClick={handleLogoutAction}
            className="w-full h-11 bg-slate-800 hover:bg-red-950/20 text-slate-400 hover:text-red-400 border border-slate-755 hover:border-red-900/30 font-bold text-xs rounded-xl flex items-center justify-center space-x-2.5 cursor-pointer shadow-md select-none transition-all focus:outline-none"
          >
            <LogOut className="w-4 h-4 shrink-0 transition-transform hover:-translate-x-0.5" />
            <span>Secure Logout Profile Session</span>
          </button>
        </div>

      </div>

      {/* Floating toast notification banner */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-20 left-4 right-4 max-w-[416px] md:mx-auto z-50 bg-slate-805 border border-slate-700 p-3 rounded-xl shadow-2xl flex items-center space-x-2 text-xs leading-normal"
          >
            <span className="text-base">✨</span>
            <span className="text-slate-200 font-semibold">{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Bottom contact footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 bg-slate-950/95 backdrop-blur-lg border-t border-slate-850 flex items-center justify-center max-w-md mx-auto rounded-t-xl">
        <div className="text-center">
          <p className="text-[11px] text-slate-300">
            📞 Direct Support helpline: <a href="tel:+1251655238885" className="text-emerald-400 font-mono font-bold hover:underline">+1 (251) 655-238-885</a> | 📧 support@worktogether.com
          </p>
          <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase tracking-wider">
            © 2018-2026 Work Together Company. Licensed Android WebView Platform
          </p>
        </div>
      </footer>

    </div>
  );
}
