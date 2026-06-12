import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, PlayCircle, ShieldCheck, Timer, Wallet, 
  PhoneCall, ChevronRight, ChevronLeft, X, Check, Award
} from 'lucide-react';
import { playSound, triggerHaptic } from '../utils/audio';

interface OnboardingTourProps {
  userEmail: string;
  onClose: () => void;
}

interface TourStep {
  title: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
  colorClass: string;
  accentBg: string;
  tip: string;
}

export default function OnboardingTour({ userEmail, onClose }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const TOUR_STEPS: TourStep[] = [
    {
      title: "Welcome to Work Together! 🌟",
      badge: "GETTING STARTED",
      description: "Welcome to our Android-certified monetization workspace! Here, you can earn consistent micro-income simply by watching daily sponsored sponsor video advertisements.",
      icon: <Sparkles className="w-8 h-8 text-amber-400" />,
      colorClass: "from-amber-500 to-orange-500",
      accentBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      tip: "Payout Rate: Earn a guaranteed $0.12 for every 30-second brand video completed!"
    },
    {
      title: "Complete 20 Daily Tasks 📺",
      badge: "EARN REWARDS",
      description: "Navigate to the 'Tasks' tab to find your daily grid. Tap any active task button characterized by a blinking play head. Your video streams immediately for simple verification.",
      icon: <PlayCircle className="w-8 h-8 text-emerald-400" />,
      colorClass: "from-emerald-500 to-teal-500",
      accentBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      tip: "Tasks Completed successfully turn bright green. You can complete up to 20 tasks daily."
    },
    {
      title: "Anti-Fraud Partnership Cooldown ⏳",
      badge: "SECURITY ENGINE",
      description: "To safeguard our advertising channels and guarantee legitimate advertiser engagement, our system enforces a 45-second cooldown interval between completing task rewards.",
      icon: <Timer className="w-8 h-8 text-indigo-400" />,
      colorClass: "from-indigo-500 to-pink-500",
      accentBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300",
      tip: "Fraud protection helps guard your ledger so we can guarantee payout liquidity."
    },
    {
      title: "Cashing Out Your Balance 💰",
      badge: "WITHDRAW FUNDS",
      description: "Once your balance crosses the standard $25.00 threshold, you may order PayPal or cryptocurrency payouts in the 'Payout' tab. For ultimate network integrity, withdrawals unlock after a 25-day hold period.",
      icon: <Wallet className="w-8 h-8 text-blue-400" />,
      colorClass: "from-blue-500 to-sky-500",
      accentBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      tip: "Look out for Sandbox features! Developers can skip holding parameters for quick testing."
    },
    {
      title: "Direct Support is Active 📞",
      badge: "24/7 HELPLINE",
      description: "Encounter an error, payout freeze, or want to partner with us? We offer genuine 24/7 telephone backup! Call our direct voice line at any hour or visit the Help tab.",
      icon: <PhoneCall className="w-8 h-8 text-rose-400" />,
      colorClass: "from-rose-500 to-red-500",
      accentBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      tip: "Tap 'Call support' overlay at the bottom margin to dial our team immediately!"
    }
  ];

  const handleNext = () => {
    playSound('click');
    triggerHaptic();
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    playSound('click');
    triggerHaptic();
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    playSound('success');
    triggerHaptic();
    localStorage.setItem(`wt_onboarding_${userEmail}`, 'completed');
    onClose();
  };

  const step = TOUR_STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      
      {/* Tour Dialogue Box container */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.92, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative max-w-sm w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
      >
        
        {/* Step progress bar background accent */}
        <div className="h-1.5 w-full bg-slate-800">
          <motion.div 
            className={`h-full bg-gradient-to-r ${step.colorClass}`}
            animate={{ width: `${((currentStep + 1) / TOUR_STEPS.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Close Button top-right corner */}
        <button
          onClick={handleComplete}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-950/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer focus:outline-none"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Dynamic Card Area */}
        <div className="p-6 space-y-5 text-center">
          
          {/* Badge indicator */}
          <div className="flex justify-center">
            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${step.accentBg}`}>
              {step.badge}
            </span>
          </div>

          {/* Central Animated Graphic Spot */}
          <div className="flex justify-center py-2">
            <motion.div 
              key={currentStep}
              initial={{ scale: 0.6, rotate: -5, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center shadow-inner relative"
            >
              {/* Outer pulsing color circle */}
              <div className={`absolute inset-0 bg-gradient-to-tr ${step.colorClass} opacity-10 rounded-2xl blur-md pointer-events-none`} />
              {step.icon}
            </motion.div>
          </div>

          {/* Titles & Texts */}
          <div className="space-y-2">
            <h3 className="text-base font-black text-white tracking-tight leading-snug">
              {step.title}
            </h3>
            <p className="text-xs text-slate-350 leading-relaxed font-semibold">
              {step.description}
            </p>
          </div>

          {/* Step custom tip panel */}
          <div className="p-3 bg-slate-950/80 border border-slate-850 rounded-2xl text-left">
            <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Pro Smart Tip:</p>
            <p className="text-[11px] text-slate-300 leading-normal font-medium mt-1">
              💡 {step.tip}
            </p>
          </div>

        </div>

        {/* Action Controls Footer */}
        <div className="px-6 py-4 bg-slate-950/90 border-t border-slate-850 flex items-center justify-between">
          
          {/* Progress dots */}
          <div className="flex space-x-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <span 
                key={idx} 
                className={`w-1.5 h-1.5 rounded-full ${idx === currentStep ? 'bg-amber-400 w-3' : 'bg-slate-700'} transition-all`} 
              />
            ))}
          </div>

          {/* Navigation controls */}
          <div className="flex items-center space-x-2">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="py-1.5 px-3 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white font-mono text-[10px] font-bold uppercase transition-all flex items-center gap-1 cursor-pointer focus:outline-none"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              onClick={handleNext}
              className={`py-2 px-4 rounded-xl font-bold uppercase text-[10px] tracking-wider transition-all flex items-center gap-1 cursor-pointer focus:outline-none ${
                currentStep === TOUR_STEPS.length - 1
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 font-black shadow-lg shadow-emerald-500/10'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400 font-extrabold'
              }`}
            >
              <span>{currentStep === TOUR_STEPS.length - 1 ? "Get Started!" : "Next Step"}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </motion.div>
    </div>
  );
}
