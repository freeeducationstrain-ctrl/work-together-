import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Lock, Check, Timer, ArrowLeft, Phone, PlayCircle, Star, Sparkles, X, ShieldAlert, Award } from 'lucide-react';
import { UserProfile, PartnerAd } from '../types';
import { PARTNER_ADS, verifyTaskCompletion, forceDailyReset, registerTaskStart } from '../services/db';
import { playSound, triggerHaptic } from '../utils/audio';
import confetti from 'canvas-confetti';
import AdSenseBanner from './AdSenseBanner';

interface TasksViewProps {
  user: UserProfile;
  onUpdateUser: (newUser: UserProfile) => void;
  onNavigate: (tab: 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support') => void;
}

export default function TasksView({ user, onUpdateUser, onNavigate }: TasksViewProps) {
  const [activeAd, setActiveAd] = useState<PartnerAd | null>(null);
  const [adSecondsRemaining, setAdSecondsRemaining] = useState(0);
  const [adStage, setAdStage] = useState<'loading' | 'playing' | 'reward'>('loading');
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Set up cooldown checker on mount/updates
  useEffect(() => {
    const checkCooldown = () => {
      if (user.lastTaskDate) {
        const lastTime = new Date(user.lastTaskDate).getTime();
        const elapsed = (Date.now() - lastTime) / 1000;
        if (elapsed < 45) {
          setCooldownRemaining(Math.ceil(45 - elapsed));
        } else {
          setCooldownRemaining(0);
        }
      }
    };

    checkCooldown();
    const interval = setInterval(checkCooldown, 1000);
    return () => clearInterval(interval);
  }, [user.lastTaskDate]);

  // Handle playing custom coin explosion inside ad viewport on completion
  const triggerCoinExplosion = () => {
    playSound('coin');
    triggerHaptic();

    const scalar = 3;
    const coinEmoji = confetti.shapeFromText({ text: '🪙', scalar });

    confetti({
      particleCount: 80,
      spread: 75,
      origin: { y: 0.5 },
      shapes: [coinEmoji],
      scalar
    });
  };

  // Click handler to initiate watching ad
  const handleLaunchTask = async (taskNum: number) => {
    playSound('click');
    triggerHaptic();

    if (taskNum <= user.dailyTasksCompleted) {
      showToast("You've already verified and received standard payout for this task.");
      return;
    }

    if (taskNum > user.dailyTasksCompleted + 1) {
      showToast(`This task is locked! Please finalize Task #${user.dailyTasksCompleted + 1} first.`);
      return;
    }

    if (user.dailyTasksCompleted >= 20) {
      showToast("Daily limit reached! All 20 Work Together tasks are completed.");
      return;
    }

    if (cooldownRemaining > 0) {
      playSound('warning');
      showToast(`Anti-Fraud active. Wait ${cooldownRemaining} seconds of partnership cooldown.`);
      return;
    }

    try {
      const updatedUser = await registerTaskStart(user.email, taskNum);
      onUpdateUser(updatedUser);
    } catch (err) {
      console.error("Failed to register task start:", err);
      showToast("Failed to initialize task validation.");
      return;
    }

    // Load a random partner ad
    const randomAd = PARTNER_ADS[taskNum % PARTNER_ADS.length];
    setActiveAd(randomAd);
    setAdStage('loading');
    
    const isLive = localStorage.getItem('wt_adsense_mode') === 'live';
    setAdSecondsRemaining(isLive ? 30 : 6);

    // Sequence: 1.5 seconds loading state, then play ad
    setTimeout(() => {
      setAdStage('playing');
    }, 1500);
  };

  // Ad playing countdown timer
  useEffect(() => {
    let adInterval: NodeJS.Timeout;
    if (activeAd && adStage === 'playing' && adSecondsRemaining > 0) {
      adInterval = setInterval(() => {
        setAdSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(adInterval);
            // Move to reward stage
            setAdStage('reward');
            // Trigger coin burst animation
            triggerCoinExplosion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(adInterval);
  }, [activeAd, adStage, adSecondsRemaining]);

  // Claim Ad reward and hit local storage server
  const handleClaimReward = async () => {
    if (!activeAd) return;

    const result = await verifyTaskCompletion(user.email, user.dailyTasksCompleted + 1);
    if (result.success && result.user) {
      playSound('success');
      onUpdateUser(result.user);
      showToast("✨ +$0.12 Work Together bonus logged! Thank you for watching!");
    } else {
      playSound('warning');
      showToast(result.message || "Credential validation failed.");
    }

    // Close Player
    setActiveAd(null);
  };

  // Toast notifier helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Standard midnight reset simulation
  const handleMidnightReset = async () => {
    playSound('success');
    const updated = await forceDailyReset(user.email);
    onUpdateUser(updated);
    showToast("⏰ All 20 Tasks have reset! New day, new earnings with Work Together");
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
          Daily Tasks
        </span>

        <a 
          href="tel:+1251655238885"
          onClick={() => { playSound('click'); triggerHaptic(); }}
          className="p-1 px-2 text-slate-350 hover:text-white rounded-lg border border-transparent hover:border-slate-800 text-xs flex items-center gap-1 cursor-pointer font-bold"
        >
          <Phone className="w-3.5 h-3.5 shrink-0 animate-pulse text-emerald-400" />
          <span>Call WT</span>
        </a>
      </header>

      {/* Main Container */}
      <div className="px-5 py-6 max-w-sm mx-auto w-full space-y-5">
        
        {/* Banner Progress Indicator Card */}
        <div className="bg-slate-800/85 border border-slate-705/50 rounded-2xl p-4 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Daily Task Pool Completion</span>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full ring-1 ring-emerald-500/20">
              {user.dailyTasksCompleted} / 20 Tasks Done
            </span>
          </div>

          <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-850">
            <div 
              style={{ width: `${(user.dailyTasksCompleted / 20) * 100}%` }}
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            />
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-400 pt-0.5">
            <span className="flex items-center gap-1">
              💰 Current payout rate: <b>$0.12</b>/ad
            </span>
            <span>Est. Today: ${(user.dailyTasksCompleted * 0.12).toFixed(2)}</span>
          </div>

          {cooldownRemaining > 0 && (
            <div className="mt-1 p-2 bg-amber-500/10 border border-amber-500/25 text-amber-400 text-[11px] rounded-lg flex items-center gap-1.5 justify-center leading-none">
              <Timer className="w-3.5 h-3.5 shrink-0 animate-spin" />
              <span>Anti-Fraud Lock active. Cooldown: <b>{cooldownRemaining}s</b></span>
            </div>
          )}
        </div>

        {/* 20 Tasks Grid Layout */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Available Partnership Ads
            </span>
            <span className="text-[9px] text-amber-400 font-mono">Completed ones turn green</span>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {[...Array(20)].map((_, i) => {
              const taskNum = i + 1;
              const isCompleted = taskNum <= user.dailyTasksCompleted;
              const isAvailable = taskNum === user.dailyTasksCompleted + 1 && user.dailyTasksCompleted < 20;
              const isLocked = taskNum > user.dailyTasksCompleted + 1 || user.dailyTasksCompleted >= 20;

              return (
                <button
                  key={taskNum}
                  onClick={() => handleLaunchTask(taskNum)}
                  className={`relative flex flex-col items-center justify-center h-16 rounded-xl border ${
                    isCompleted 
                      ? 'bg-emerald-900/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-900/30 font-medium'
                      : isAvailable
                        ? 'bg-slate-800 border-amber-500/40 text-slate-200 shadow-lg shadow-amber-500/5 ring-1 ring-amber-500/20 cursor-pointer hover:bg-slate-750'
                        : 'bg-slate-850/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  } transition-all duration-200 overflow-hidden group focus:outline-none`}
                >
                  {/* Small badge header */}
                  <span className="text-[10px] opacity-75 font-mono mb-0.5">#{taskNum}</span>

                  <div className="absolute top-1 right-1 text-[7px] font-mono select-none">
                    {isCompleted && "✨"}
                  </div>

                  {/* Icon body */}
                  <div className="mt-1 flex items-center justify-center">
                    {isCompleted ? (
                      <Check className="w-5 h-5 text-emerald-400 stroke-[3]" />
                    ) : isAvailable ? (
                      <div className="w-6 h-6 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold animate-pulse text-[10px]">
                        ▶️
                      </div>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-650" />
                    )}
                  </div>

                  {/* Tiny cost tracker */}
                  <span className={`text-[8px] mt-1 font-mono leading-none ${isCompleted ? 'text-emerald-500' : isAvailable ? 'text-amber-400' : 'text-slate-550'}`}>
                    +$0.12
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Midnight Reset Demo Trigger */}
        <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-4 text-center space-y-2">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Standard Work Together campaigns reset automatically at midnight daily. Click the testing trigger below to mock a midnight reset and repeat tasks.
          </p>
          <button
            onClick={handleMidnightReset}
            className="px-4 py-1.5 text-xs text-amber-400 font-bold border border-amber-500/30 rounded-lg hover:bg-amber-500/10 transition-colors cursor-pointer select-none"
          >
            ⏰ Simulate Daily Reset
          </button>
        </div>

      </div>

      {/* Ad Player Immersive Overlay Viewport */}
      <AnimatePresence>
        {activeAd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between max-w-md mx-auto border-x border-slate-900 shadow-2xl"
          >
            {/* Ad Top Header */}
            <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-xl">{activeAd.logo}</span>
                <div>
                  <h3 className="text-xs font-bold text-white leading-none">{activeAd.company}</h3>
                  <span className="text-[9px] text-slate-450 uppercase font-mono font-bold tracking-wider">
                    Sponsored WT Partner
                  </span>
                </div>
              </div>

              {/* Countdown status */}
              <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-full border border-slate-850">
                <Timer className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-white font-mono shrink-0">
                  {adStage === 'playing' ? `${adSecondsRemaining}s remaining` : adStage === 'loading' ? 'Preloading ad...' : 'Completed!'}
                </span>
              </div>
            </div>

            {/* Ad Central Player Display Screen */}
            <div className="flex-grow flex items-center justify-center p-6 bg-slate-950 relative overflow-hidden">
              
              {/* Vague pulsing glow behind and dynamic grid */}
              <div 
                style={{ backgroundColor: activeAd.color }} 
                className="absolute inset-0 opacity-[0.04] blur-3xl pointer-events-none" 
              />

              <div className="relative max-w-sm w-full bg-slate-900 rounded-2xl border border-slate-800 p-6 flex flex-col items-center text-center space-y-6 shadow-2xl">
                
                {adStage === 'loading' ? (
                  <div className="py-8 space-y-4">
                    <div className="w-12 h-12 rounded-full border-3 border-slate-800 border-t-amber-500 animate-spin mx-auto" />
                    <div>
                      <p className="text-xs font-semibold text-slate-300">Loading Work Together Partner Video...</p>
                      <p className="text-[10px] text-slate-500">Retrieving active secure stream via AdMob CDN</p>
                    </div>
                  </div>
                ) : adStage === 'playing' ? (
                  <div className="space-y-4 py-4 w-full">
                    <div className="space-y-3">
                      <div className="bg-slate-950 p-1 rounded-xl border border-slate-800">
                        <AdSenseBanner slotIdKey="wt_adsense_slot_tasks" className="border-0" />
                      </div>
                      <p className="text-[10px] text-amber-400 font-mono font-bold animate-pulse">
                        ⚠️ Support Google sponsor ad block above. Keep active to authorize your $0.12 reward payout!
                      </p>
                    </div>
                    
                    {/* Animated progress bar beneath active video/ad panel */}
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden relative">
                      <motion.div 
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: localStorage.getItem('wt_adsense_mode') === 'live' ? 30 : 6, ease: 'linear' }}
                        className="h-full bg-amber-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-sm font-black text-white">{activeAd.videoTitle}</h4>
                      <p className="text-xs text-amber-300 font-mono font-medium">{activeAd.tagline}</p>
                      <p className="text-[11px] text-slate-400 leading-normal px-2">
                        {activeAd.description}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 space-y-5">
                    <div className="w-16 h-16 bg-gradient-to-tr from-amber-500 to-amber-300 rounded-full flex items-center justify-center text-3xl mx-auto shadow-lg shadow-amber-500/20 animate-bounce">
                      🪙
                    </div>
                    <div>
                      <h4 className="text-base font-black text-white">Full Video Completed!</h4>
                      <p className="text-xs text-slate-300 mt-1">Thank you for supporting our marketing partner partners.</p>
                      <p className="text-[11px] text-emerald-400 font-bold font-mono mt-2 bg-emerald-500/10 py-1 px-3 rounded-full border border-emerald-500/20 max-w-xs mx-auto">
                        ✨ Reward Authorized: $0.12 Work Together Balance
                      </p>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleClaimReward}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-black text-sm shadow-md cursor-pointer tracking-wider flex items-center justify-center gap-1 focus:outline-none"
                    >
                      <span>Claim Payout & Close Ads</span>
                    </motion.button>
                  </div>
                )}

              </div>
            </div>

            {/* Ad Bottom Footer */}
            <div className="px-5 py-4 bg-slate-900 border-t border-slate-800/80 text-center text-[10px] text-slate-500">
              <span className="block mb-0.5">Work Together Ad Exchange Core v2.4</span>
              <span>Withdrawals subject to 25-day hold. Click-to-call support: <b>+1 (251) 655-238-885</b></span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating toast notification banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-20 left-4 right-4 max-w-[416px] md:mx-auto z-50 bg-slate-800 border border-slate-700 p-3 rounded-xl shadow-2xl flex items-center space-x-2 text-xs leading-normal"
          >
            <span className="text-base">🔔</span>
            <span className="text-slate-200 font-semibold">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Bottom footer contact bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 bg-slate-950/95 backdrop-blur-lg border-t border-slate-850 flex items-center justify-center max-w-md mx-auto rounded-t-xl">
        <div className="text-center">
          <p className="text-[11px] text-slate-300">
            📞 Support: <a href="tel:+1251655238885" className="text-emerald-400 font-mono font-bold hover:underline">+1 (251) 655-238-885</a> | 📧 support@worktogether.com
          </p>
          <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase tracking-wider">
            © 2018-2026 Work Together Company. Licensed Android WebView Platform
          </p>
        </div>
      </footer>

    </div>
  );
}
