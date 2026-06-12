import { useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Check, CheckCircle2, ShieldAlert } from 'lucide-react';
import { playSound, triggerHaptic } from '../utils/audio';

interface SuccessViewProps {
  email: string;
  onRedirect: () => void;
}

export default function SuccessView({ email, onRedirect }: SuccessViewProps) {
  useEffect(() => {
    // Fire green and gold confetti (Work Together colors)
    const duration = 1.5 * 1000;
    const end = Date.now() + duration;

    // Trigger Success Sound & Haptic
    playSound('success');
    triggerHaptic();

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.8 },
        colors: ['#2E7D32', '#FFA000', '#1565C0', '#FFFFFF']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.8 },
        colors: ['#2E7D32', '#FFA000', '#1565C0', '#FFFFFF']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();

    // Redirect after 1.5 second delay
    const timer = setTimeout(() => {
      onRedirect();
    }, 1800);

    return () => clearTimeout(timer);
  }, [onRedirect]);

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh bg-slate-950 text-white px-6 font-sans">
      <div className="w-full max-w-sm text-center space-y-6">
        
        {/* Animated Checkmark Bubble */}
        <div className="flex justify-center">
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: [0.3, 1.15, 1], opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="w-24 h-24 rounded-full bg-emerald-500/20 border-3 border-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20"
          >
            <motion.div
              initial={{ rotate: -45, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.3 }}
            >
              <Check className="w-12 h-12 text-emerald-400 stroke-[3]" />
            </motion.div>
          </motion.div>
        </div>

        {/* Welcome Text */}
        <div className="space-y-2">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-amber-400 font-mono text-xs uppercase tracking-widest font-semibold"
          >
            Access Authorized
          </motion.p>
          
          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-2xl font-black text-white leading-tight"
          >
            Welcome to Work Together!
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-xs text-slate-300 font-mono break-all max-w-xs mx-auto px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800"
          >
            {email}
          </motion.p>
        </div>

        {/* Loading Spinner */}
        <div className="pt-2 flex flex-col items-center gap-2">
          <div className="relative">
            <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-emerald-500 animate-spin" />
          </div>
          <span className="text-slate-400 text-xs font-medium tracking-wide">
            Setting up your earnings dashboard...
          </span>
        </div>

        {/* Quick Phone Support Line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs inline-flex flex-col items-center gap-1 w-full"
        >
          <span>Need help during operation?</span>
          <a
            href="tel:+1251655238885"
            className="text-emerald-400 font-bold underline font-mono hover:text-emerald-300 transition-colors"
          >
            📞 Call +1 (251) 655-238-885
          </a>
        </motion.div>

      </div>
    </div>
  );
}
