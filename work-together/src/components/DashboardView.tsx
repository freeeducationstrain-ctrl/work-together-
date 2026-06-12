import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DollarSign, Sparkles, Flame, Calendar, Award, 
  ArrowRight, Play, Wallet, User, MessageSquare, Phone, 
  Bell, ChevronLeft, ChevronRight, CheckCircle2, ShieldEllipsis, Shield, HelpCircle
} from 'lucide-react';
import { UserProfile } from '../types';
import { playSound, triggerHaptic } from '../utils/audio';
import AdSenseBanner from './AdSenseBanner';

interface DashboardViewProps {
  user: UserProfile;
  onNavigate: (tab: 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support') => void;
  onTriggerOnboarding?: () => void;
}

const CAROUSEL_SLIDES = [
  {
    title: "1. Complete Tasks Daily",
    desc: "Earn consistent micro-income every day by completing your 20 assigned video partner tasks.",
    badge: "DAILY ROUTINE",
    icon: "🎯"
  },
  {
    title: "2. Watch 30-Second Ads",
    desc: "Partner brand ads sponsor your dashboard. Supporting them helps pay your rewards securely.",
    badge: "SPONSORED VIDEOS",
    icon: "📺"
  },
  {
    title: "3. Earn $0.12 Instantly",
    desc: "Every single video you watch appends exactly $0.12 directly into your certified balance ledger.",
    badge: "PASSIVE PAYOUT",
    icon: "💰"
  },
  {
    title: "4. Withdraw After 25 Days",
    desc: "To protect partnership integrity, withdrawals unlock after 25 active days and a $25 threshold.",
    badge: "HONEST EARNINGS",
    icon: "🔑"
  }
];

export default function DashboardView({ user, onNavigate, onTriggerOnboarding }: DashboardViewProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  // Auto-slide carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Calculate days remaining to withdrawal
  const createdDate = new Date(user.createdAt);
  const eligibleDate = new Date(user.withdrawalEligibleDate);
  const now = new Date();
  const diffTime = eligibleDate.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const daysActive = Math.max(0, 25 - daysRemaining);

  // Goal metrics
  const minWithdrawalValue = 25;
  const goalProgressPercentage = Math.min(100, Math.floor((user.balance / minWithdrawalValue) * 100));

  // Circular progress math (Total 20 tasks, dailyCompleted count)
  const taskRatio = Math.min(1, user.dailyTasksCompleted / 20);
  const taskPercentage = Math.floor(taskRatio * 100);

  const notifications = [
    { id: 1, title: "Welcome Bonus Active!", desc: "Refer friends to get $1.00 directly appended instantly.", time: "Just now" },
    { id: 2, title: "Campaign Payout Boost", desc: "Work Together payouts locked at standard $0.12 per ad.", time: "5 hrs ago" }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-white pb-24 font-sans select-none">
      
      {/* Sticky Dashboard Header */}
      <header className="sticky top-0 z-30 w-full px-4 py-3 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/85 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-black text-sm text-white shadow-sm ring-1 ring-emerald-500/20">
            WT
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white leading-tight">Work Together</h2>
            <p className="text-[9px] text-emerald-400 font-mono tracking-wider font-semibold uppercase">Workspace</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Notification Icon */}
          <button 
            type="button" 
            onClick={() => { playSound('click'); setShowNotifications(!showNotifications); }}
            className="relative p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full ring-1 ring-slate-900 animate-pulse" />
          </button>

          {/* Quick Call Button */}
          <a
            href="tel:+1251655238885"
            onClick={() => { playSound('click'); triggerHaptic(); }}
            className="p-1.5 text-slate-400 hover:text-emerald-400 rounded-lg hover:bg-slate-800/50 transition-colors cursor-pointer border border-transparent hover:border-emerald-500/10"
            title="Call support"
          >
            <Phone className="w-4.5 h-4.5" />
          </a>
        </div>
      </header>

      {/* Notifications Drawer overlay drop */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-14 left-4 right-4 max-w-[416px] md:mx-auto z-40 bg-slate-800 rounded-xl border border-slate-700 shadow-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-300">Live Workspace Bulletins</span>
              <button 
                onClick={() => setShowNotifications(false)}
                className="text-[10px] text-slate-400 hover:text-white font-mono underline"
              >
                Close
              </button>
            </div>
            {notifications.map(n => (
              <div key={n.id} className="space-y-0.5 text-xs">
                <p className="font-bold text-amber-400 flex items-center gap-1">
                  <span>✨</span> {n.title}
                </p>
                <p className="text-slate-350">{n.desc}</p>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">{n.time}</p>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-5 py-6 max-w-sm mx-auto w-full space-y-5">
        
        {/* Balance Card Section */}
        <div className="relative bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 rounded-3xl p-6 shadow-xl shadow-emerald-950/40 border border-emerald-500/20 overflow-hidden">
          
          {/* Subtle Coin background floats */}
          <div className="absolute top-2 right-4 text-3xl opacity-15 animate-pulse">🪙</div>
          <div className="absolute -bottom-2 left-6 text-4xl opacity-10 rotate-12">🪙</div>
          
          <div className="space-y-0.5">
            <span className="text-emerald-250 text-xs font-semibold uppercase tracking-widest block opacity-90">
              Your Current Balance
            </span>
            <div className="flex items-baseline space-x-1 py-1">
              <span className="text-emerald-300 text-2xl font-bold font-mono">$</span>
              <motion.span 
                key={user.balance}
                initial={{ scale: 0.9, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white"
              >
                {user.balance.toFixed(2)}
              </motion.span>
            </div>
            <p className="text-emerald-100 text-[11px] font-medium flex items-center gap-1 pt-2">
              <span className="w-1.5 h-1.5 bg-amber-400 rounded-full inline-block animate-ping" />
              <span>Total Earned: <b>${user.totalEarned.toFixed(2)}</b> with WT Partner Network</span>
            </p>
          </div>
        </div>

        {/* Triple progress section: Daily Tasks, Streak, Withdrawal Countdown */}
        <div className="grid grid-cols-3 gap-3">
          
          {/* Daily Tasks completed (Circular Progress with wave liquid vibe) */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-3 flex flex-col items-center justify-between text-center relative overflow-hidden">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Today's Tasks</span>
            
            <div className="relative w-16 h-16 my-3.5 flex items-center justify-center">
              {/* Radial circle overlay */}
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle 
                  cx="32" 
                  cy="32" 
                  r="28" 
                  className="stroke-slate-700 fill-none" 
                  strokeWidth="4" 
                />
                <circle 
                  cx="32" 
                  cy="32" 
                  r="28" 
                  className="stroke-emerald-500 fill-none transition-all duration-500" 
                  strokeWidth="4" 
                  strokeDasharray="175.9" 
                  strokeDashoffset={175.9 - (175.9 * taskRatio)} 
                />
              </svg>
              <div className="flex flex-col items-center justify-center">
                <span className="text-sm font-black font-mono leading-none">{user.dailyTasksCompleted}</span>
                <span className="text-[9px] text-slate-400 font-mono mt-0.5">/ 20</span>
              </div>
            </div>

            <span className="text-[10px] font-semibold text-emerald-400 font-mono">
              {taskPercentage}% Done
            </span>
          </div>

          {/* Activity Streak (Flame Card) */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-3 flex flex-col items-center justify-between text-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Streak</span>
            
            <div className="flex flex-col items-center my-2.5">
              <span className="text-3xl filter drop-shadow-[0_4px_8px_rgba(245,158,11,0.4)] animate-bounce font-mono">
                🔥
              </span>
              <span className="text-xl font-extrabold font-mono text-amber-500 leading-tight">
                {user.currentStreak}
              </span>
            </div>

            <span className="text-[10px] font-semibold text-amber-400 font-mono">
              Consecutive Days
            </span>
          </div>

          {/* Days to Withdrawal */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-3 flex flex-col items-center justify-between text-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Age/Unlock</span>
            
            <div className="flex flex-col items-center my-2.5">
              <span className="text-3xl font-mono">⏰</span>
              <span className="text-lg font-black font-mono text-blue-400 leading-tight">
                {daysActive} / 25
              </span>
            </div>

            <span className="text-[9px] font-semibold text-blue-400 font-mono leading-none">
              {daysRemaining > 0 ? `${daysRemaining}d Left` : "Unlocked ✅"}
            </span>
          </div>

        </div>

        {/* Withdrawal Goals Progress bar */}
        <div className="bg-slate-800/80 border border-slate-700/40 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>Completion payout threshold:</span>
            </span>
            <span className="font-mono text-emerald-400 font-bold">
              ${user.balance.toFixed(2)} / $25.00
            </span>
          </div>
          
          <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800 shadow-inner">
            <div 
              style={{ width: `${goalProgressPercentage}%` }}
              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all duration-750"
            />
          </div>

          <div className="text-[10px] text-slate-400 flex justify-between">
            <span>Progress: {goalProgressPercentage}%</span>
            <span>Est. release: {daysRemaining > 0 ? `${daysRemaining} days eligibility period` : 'Available to cash out!'}</span>
          </div>
        </div>

        {/* Dynamic Google AdSense Display Unit */}
        <AdSenseBanner slotIdKey="wt_adsense_slot_dashboard" />

        {/* "How It Works" Carousel */}
        <div className="bg-slate-800/40 rounded-2xl border border-slate-800 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Work Together Guide</span>
            </span>
            <div className="flex space-x-1">
              <button 
                onClick={() => {
                  playSound('click');
                  setCurrentSlide((prev) => (prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1));
                }}
                className="p-1 hover:bg-slate-800 text-slate-400 rounded"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => {
                  playSound('click');
                  setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
                }}
                className="p-1 hover:bg-slate-800 text-slate-400 rounded"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="min-h-[70px] flex items-start space-x-3 mt-1">
            <span className="text-2xl pt-1 shrink-0 bg-slate-800/80 w-10 h-10 rounded-xl flex items-center justify-center">
              {CAROUSEL_SLIDES[currentSlide].icon}
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wide">
                {CAROUSEL_SLIDES[currentSlide].badge}
              </p>
              <h4 className="text-xs font-bold font-sans text-white">
                {CAROUSEL_SLIDES[currentSlide].title}
              </h4>
              <p className="text-[11px] text-slate-350 leading-normal">
                {CAROUSEL_SLIDES[currentSlide].desc}
              </p>
            </div>
          </div>

          <div className="flex justify-center space-x-1.5 mt-3">
            {CAROUSEL_SLIDES.map((_, idx) => (
              <span 
                key={idx} 
                className={`w-1.5 h-1.5 rounded-full ${idx === currentSlide ? 'bg-emerald-400 w-3' : 'bg-slate-700'} transition-all`} 
              />
            ))}
          </div>

          {onTriggerOnboarding && (
            <div className="mt-3 pt-2.5 border-t border-slate-800 flex justify-center">
              <button
                onClick={onTriggerOnboarding}
                className="text-[10px] text-amber-400 hover:text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors focus:outline-none"
              >
                <span>🚀 Repeat Welcome Onboarding Tour</span>
              </button>
            </div>
          )}
        </div>

        {/* Quick Actions Grid (4 Actions) */}
        <div className="space-y-2">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-widest pl-1">
            Certified User Features
          </span>

          <div className="grid grid-cols-2 gap-3">
            {/* Complete Tasks Button (large pulsed) */}
            <button
              onClick={() => { playSound('click'); onNavigate('tasks'); }}
              className="col-span-2 h-14 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold rounded-2xl flex items-center justify-between px-5 shadow-lg shadow-emerald-950/20 group cursor-pointer border-t border-emerald-400/20"
            >
              <div className="flex items-center space-x-3">
                <span className="text-lg bg-emerald-700/65 w-8 h-8 rounded-lg flex items-center justify-center">🎯</span>
                <div className="text-left">
                  <p className="text-sm font-bold tracking-tight">Complete Tasks</p>
                  <p className="text-[10px] text-emerald-200 font-mono font-medium">Earn $0.12 immediately</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
            </button>

            {/* Withdraw Button */}
            <button
              onClick={() => { playSound('click'); onNavigate('withdraw'); }}
              className="h-16 bg-slate-850 hover:bg-slate-800 border border-slate-800 focus:border-amber-500/20 text-white rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-750 flex items-center justify-center text-amber-500 text-sm">
                💰
              </div>
              <span className="text-xs font-bold leading-none">Request Payout</span>
              <span className="text-[9px] text-slate-450 font-mono font-medium">Min $25.00</span>
            </button>

            {/* Profile Button */}
            <button
              onClick={() => { playSound('click'); onNavigate('profile'); }}
              className="h-16 bg-slate-850 hover:bg-slate-800 border border-slate-800 text-white rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-750 flex items-center justify-center text-emerald-400 text-sm">
                👤
              </div>
              <span className="text-xs font-bold leading-none">My Profile</span>
              <span className="text-[9px] text-slate-450 font-mono font-medium">Referral & Stats</span>
            </button>

            {/* Support button */}
            <button
              onClick={() => { playSound('click'); onNavigate('support'); }}
              className="col-span-2 h-13 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-2xl flex items-center justify-between px-4 cursor-pointer transition-colors"
            >
              <div className="flex items-center space-x-3">
                <span className="text-sm bg-slate-800 w-7 h-7 rounded-full flex items-center justify-center">📞</span>
                <span className="text-xs font-bold">24/7 Telephone & Chat Support</span>
              </div>
              <span className="text-[11px] font-mono font-semibold text-emerald-400">{user.supportPhone}</span>
            </button>
          </div>
        </div>

      </div>

      {/* Persistent Bottom Bar (always visible) */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 bg-slate-950/95 backdrop-blur-lg border-t border-slate-850 flex items-center justify-center max-w-md mx-auto rounded-t-xl">
        <div className="text-center">
          <p className="text-[11px] text-slate-300">
            📞 Call Support: <a href="tel:+1251655238885" className="text-emerald-400 tracking-wide font-mono font-bold hover:underline underline-offset-2">+1 (251) 655-238-885</a> | 📧 support@worktogether.com
          </p>
          <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase tracking-wider">
            © 2018-2026 Work Together Company. Licensed Android WebView Platform
          </p>
        </div>
      </footer>

    </div>
  );
}
