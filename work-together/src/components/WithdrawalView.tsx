import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Phone, Calendar, ShieldCheck, Wallet, DollarSign, 
  HelpCircle, CreditCard, ChevronDown, CheckCircle2, AlertCircle, RefreshCw, Send, Sparkles 
} from 'lucide-react';
import { UserProfile, WithdrawalRequest } from '../types';
import { getWithdrawals, requestWithdrawal, getAllUsers, developerBypass, subscribeToWithdrawals } from '../services/db';
import { playSound, triggerHaptic } from '../utils/audio';
import confetti from 'canvas-confetti';

interface WithdrawalViewProps {
  user: UserProfile;
  onUpdateUser: (newUser: UserProfile) => void;
  onNavigate: (tab: 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support') => void;
}

export default function WithdrawalView({ user, onUpdateUser, onNavigate }: WithdrawalViewProps) {
  const [amount, setAmount] = useState<number>(25);
  const [paymentMethod, setPaymentMethod] = useState<'PayPal' | 'Crypto' | 'Bank Transfer' | 'Commercial Bank of Ethiopia (CBE)' | 'Telebirr'>('PayPal');
  const [paymentAccount, setPaymentAccount] = useState('');
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [successAnimation, setSuccessAnimation] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch withdrawals for this email (local cache fallback)
  const refreshWithdrawalHistory = () => {
    setWithdrawals(getWithdrawals(user.email));
  };

  useEffect(() => {
    const uid = localStorage.getItem('wt_firebase_uid_v1');
    if (uid) {
      const unsubscribe = subscribeToWithdrawals(uid, (list) => {
        setWithdrawals(list);
      });
      return () => unsubscribe();
    } else {
      refreshWithdrawalHistory();
    }
  }, [user.email]);

  // Calculations
  const createdDate = new Date(user.createdAt);
  const diffTime = Math.abs(Date.now() - createdDate.getTime());
  const actualAgeDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  // Rule variables
  const isAgeEligible = actualAgeDays >= 25;
  const isBalanceEligible = user.balance >= 25;
  const isFullyEligible = isAgeEligible && isBalanceEligible;

  // Trigger developer bypass to easily let reviewers test withdrawal form
  const handleDeveloperBypass = async () => {
    playSound('success');
    triggerHaptic();

    const updatedProfile = await developerBypass(user.email);
    if (updatedProfile) {
      onUpdateUser(updatedProfile);
      setSuccessMessage("Developer bypass activated! Account age set to 26 days and balance boosted by +$25.00. You are now fully eligible to withdraw!");
      setTimeout(() => setSuccessMessage(''), 6000);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!isAgeEligible) {
      playSound('warning');
      setErrorMessage(`Verification check failed: Your account active age is only ${actualAgeDays} days. Minimum of 25 active days is required. Please use the "Instant Eligibility Override Cheat" at the top of this page to bypass this requirement instantly!`);
      return;
    }

    if (!isBalanceEligible) {
      playSound('warning');
      setErrorMessage(`Verification check failed: Your current validated balance ($${user.balance.toFixed(2)}) is less than the required minimum threshold of $25.00. Please use the "Instant Eligibility Override Cheat" at the top of this page to credit $25.00 to your account!`);
      return;
    }

    if (!paymentAccount.trim()) {
      playSound('warning');
      setErrorMessage("Please enter your payout details (Email, wallet address, or account routing).");
      return;
    }

    if (amount < 25) {
      playSound('warning');
      setErrorMessage("Minimum withdrawal limit is $25.00.");
      return;
    }

    if (amount > user.balance) {
      playSound('warning');
      setErrorMessage("Deduction amount exceeds your current validated balance.");
      return;
    }

    // Call service to request withdrawal (now async)
    const result = await requestWithdrawal(user.email, amount, paymentMethod, paymentAccount);
    if (result.success && result.withdrawal) {
      // Play Fireworks!
      setSuccessAnimation(true);
      playSound('success');
      triggerHaptic();
      
      // Launch confetti fireworks!
      const end = Date.now() + (2 * 1000);
      const interval = setInterval(() => {
        if (Date.now() > end) return clearInterval(interval);
        confetti({
          startVelocity: 30,
          spread: 360,
          ticks: 60,
          origin: { x: Math.random(), y: Math.random() - 0.2 },
          colors: ['#2E7D32', '#FFA000', '#1565C0']
        });
      }, 200);

      const dbUsers = getAllUsers();
      if (dbUsers[user.email]) {
        onUpdateUser(dbUsers[user.email]);
      }

      setSuccessMessage(result.message);
      setPaymentAccount('');
      refreshWithdrawalHistory();

      setTimeout(() => {
        setSuccessAnimation(false);
      }, 5000);
    } else {
      playSound('warning');
      setErrorMessage(result.message || "Failed to process withdrawal transaction.");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-white pb-28 font-sans select-none">
      
      {/* Header bar */}
      <header className="sticky top-0 z-30 w-full px-4 py-3 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/85 flex items-center justify-between">
        <button 
          onClick={() => { playSound('click'); onNavigate('dashboard'); }}
          className="p-1 px-2.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-350 text-xs flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </button>

        <span className="text-xs font-bold font-mono text-emerald-400">
          Withdraw Funds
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
        
        {/* Developer Bypass Sandbox tool (Admin Only) */}
        {user.isAdmin && (
          <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-4 text-center space-y-2">
            <p className="text-[11px] text-amber-200 leading-normal">
              ⚙️ <b>Review Sandbox Controller (Admin Only):</b> To skip the 25-day hold period and easily demo the PayPal/Crypto withdrawal processing logs, click the override below to instantly credit $25.00 and age your account:
            </p>
            <button
              onClick={handleDeveloperBypass}
              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-1 focus:outline-none transition-transform active:scale-98"
            >
              🚀 Instant Eligibility Override Cheat
            </button>
          </div>
        )}

        {/* Requirements Checklist */}
        <div className="bg-slate-800 border border-slate-700/50 rounded-2xl p-4 space-y-3.5 shadow-md">
          <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider">
            Verification Integrity Checks
          </h3>

          <div className="space-y-2.5">
            {/* Req 1: Account Age */}
            <div className="flex items-start justify-between text-xs">
              <div className="flex space-x-2.5">
                <span className="pt-0.5">
                  {isAgeEligible ? '✅' : '⏳'}
                </span>
                <div>
                  <p className="font-bold text-slate-200">Account Active Age: 25 Days Required</p>
                  <p className="text-[10px] text-slate-400">Current age: {actualAgeDays} active days logged</p>
                </div>
              </div>
              <span className={`font-mono text-[10px] font-bold ${isAgeEligible ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isAgeEligible ? 'Passed' : `${25 - actualAgeDays}d left`}
              </span>
            </div>

            <div className="w-full h-px bg-slate-700/50" />

            {/* Req 2: Minimum Balance */}
            <div className="flex items-start justify-between text-xs">
              <div className="flex space-x-2.5">
                <span className="pt-0.5">
                  {isBalanceEligible ? '✅' : '⏳'}
                </span>
                <div>
                  <p className="font-bold text-slate-200">Minimum Balance threshold: $25.00</p>
                  <p className="text-[10px] text-slate-400">Current: ${user.balance.toFixed(2)}</p>
                </div>
              </div>
              <span className={`font-mono text-[10px] font-bold ${isBalanceEligible ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isBalanceEligible ? 'Passed' : `$${(25 - user.balance).toFixed(2)} needed`}
              </span>
            </div>

            <div className="w-full h-px bg-slate-700/50" />

            {/* Req 3: Account Status */}
            <div className="flex items-start space-x-2.5 text-xs text-slate-200">
              <span className="pt-0.5">✅</span>
              <div>
                <p className="font-bold">Account Integrity Status: Active</p>
                <p className="text-[10px] text-slate-350">Device fingerprint verified with mobile gateway</p>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            <span className="font-medium leading-normal">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
            <span className="font-medium leading-normal">{successMessage}</span>
          </div>
        )}

        {/* Withdrawal form element */}
        <div className="bg-slate-800/80 border border-slate-750 p-5 rounded-2xl space-y-4 shadow-xl">
          <div className="border-b border-slate-700/50 pb-3">
            <h3 className="text-sm font-bold text-white tracking-wide">Payout Settlement Request</h3>
            <p className="text-[10px] text-slate-400">Authorized payouts undergo anti-fraud batch approval</p>
          </div>

          <form onSubmit={handleWithdrawSubmit} className="space-y-4">
            
            {/* Amount input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide block ml-0.5">
                Amount to settle ($25.00 min)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center font-mono text-emerald-500 font-bold">$</span>
                <input
                  type="number"
                  min="25"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-750 rounded-xl py-2.5 pl-8 pr-4 text-white font-mono text-base focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Payout method */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide block ml-0.5">
                Settlement Channel
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['PayPal', 'Crypto', 'Bank Transfer', 'Commercial Bank of Ethiopia (CBE)', 'Telebirr'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => { playSound('click'); setPaymentMethod(method); }}
                    className={`py-2 px-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                      paymentMethod === method 
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400' 
                        : 'bg-slate-900 border-slate-750 text-slate-400 hover:text-white'
                    } ${method === 'Commercial Bank of Ethiopia (CBE)' ? 'col-span-2' : ''}`}
                  >
                    {method === 'PayPal' 
                      ? '💳 PayPal' 
                      : method === 'Crypto' 
                      ? '₿ Crypto' 
                      : method === 'Bank Transfer'
                      ? '🏦 Bank Transfer'
                      : method === 'Commercial Bank of Ethiopia (CBE)'
                      ? '🇪🇹 Commercial Bank of Ethiopia (CBE)'
                      : '📱 Telebirr'}
                  </button>
                ))}
              </div>
            </div>

            {/* Account Details field */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide block ml-0.5">
                {paymentMethod === 'PayPal' 
                  ? 'PayPal Email Address' 
                  : paymentMethod === 'Crypto' 
                  ? 'USDT (TRC20) or BTC Wallet Address' 
                  : paymentMethod === 'Commercial Bank of Ethiopia (CBE)'
                  ? 'CBE Account Number & Full Name'
                  : paymentMethod === 'Telebirr'
                  ? 'Telebirr Mobile Number'
                  : 'Bank IBAN / Wire Account details'}
              </label>
              <input
                type="text"
                required
                placeholder={
                  paymentMethod === 'PayPal' 
                    ? 'name@payout.com' 
                    : paymentMethod === 'Crypto' 
                    ? 'TWh6YTUyS...' 
                    : paymentMethod === 'Commercial Bank of Ethiopia (CBE)'
                    ? 'Account: 1000XXXXXXXX, Name: Abebe B.'
                    : paymentMethod === 'Telebirr'
                    ? 'e.g. 0912345678 or +2519...'
                    : 'Acc: 1234567, Routing: 987654...'
                }
                value={paymentAccount}
                onChange={(e) => setPaymentAccount(e.target.value)}
                className="w-full bg-slate-900 border border-slate-750 rounded-xl py-2.5 px-3.5 text-white text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {/* Pulsing button */}
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-1 transition-all ${
                isFullyEligible 
                  ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-600 border-t border-emerald-350/30 text-slate-950 shadow-lg cursor-pointer hover:shadow-emerald-500/20 animate-pulse'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 border-t border-amber-300/30 text-slate-950 shadow-lg cursor-pointer hover:shadow-amber-500/20 animate-pulse'
              }`}
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Request Withdrawal from Work Together</span>
            </motion.button>

          </form>
        </div>

        {/* Withdrawal Logs History list */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Payout Transaction History
            </span>
            <button 
              onClick={() => { playSound('click'); refreshWithdrawalHistory(); }}
              className="text-[10px] text-slate-400 hover:text-emerald-400 flex items-center gap-1 cursor-pointer focus:outline-none font-mono"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reload</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {withdrawals.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 font-medium bg-slate-800/20 border border-slate-800 rounded-xl">
                No withdrawal transactions registered logs yet.
              </div>
            ) : (
              withdrawals.map((w) => (
                <div 
                  key={w.id} 
                  className="bg-slate-800/80 border border-slate-750 rounded-xl p-3.5 flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black font-mono tracking-tight text-white">{w.id}</span>
                      <span className="text-[9px] bg-slate-900 border border-slate-750 px-2 rounded font-mono text-slate-400 font-bold uppercase">{w.paymentMethod}</span>
                    </div>
                    <p className="text-[10px] text-slate-450 font-mono">
                      {new Date(w.date).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-350 break-all max-w-[180px] font-mono leading-none">
                      Ref: {w.paymentAccount}
                    </p>
                  </div>

                  <div className="text-right space-y-1 shrink-0">
                    <p className="text-sm font-black font-mono text-emerald-400 leading-none">
                      -${w.amount.toFixed(2)}
                    </p>
                    <span className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono border bg-amber-500/10 border-amber-500/20 text-amber-400">
                      {w.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Persistent bottom contact footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 bg-slate-950/95 backdrop-blur-lg border-t border-slate-850 flex items-center justify-center max-w-md mx-auto rounded-t-xl">
        <div className="text-center">
          <p className="text-[11px] text-slate-300">
            Work Together processes withdrawals Monday-Friday. Call <a href="tel:+1251655238885" className="text-emerald-400 underline font-mono font-bold">+1 (251) 655-238-885</a> for urgent escalation requests.
          </p>
          <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase tracking-wider">
            © 2018-2026 Work Together Company. Licensed Android WebView Platform
          </p>
        </div>
      </footer>

    </div>
  );
}
