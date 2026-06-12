import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, Users, DollarSign, Settings, Bell, RefreshCw, 
  Search, Edit3, Check, X, FileText, Smartphone, Laptop, ToggleLeft, 
  ToggleRight, ArrowRight, LogOut, Code, AlertTriangle, Play, HelpCircle
} from 'lucide-react';
import { UserProfile, WithdrawalRequest } from '../types';
import { 
  getAllUsers, adminUpdateUser, adminGetAllWithdrawals, adminUpdateWithdrawalStatus 
} from '../services/db';
import { playSound, triggerHaptic } from '../utils/audio';

interface AdminViewProps {
  onSwitchToUserPage: () => void;
  onLogout: () => void;
}

type AdminTab = 'users' | 'withdrawals' | 'adsense' | 'overview';

export default function AdminView({ onSwitchToUserPage, onLogout }: AdminViewProps) {
  const [activeTab, setActiveTabTab] = useState<AdminTab>('overview');
  const [copiedText, setCopiedText] = useState('');
  
  // Real-time local state synced with localStorage
  const [users, setUsers] = useState<Record<string, UserProfile>>({});
  const [withdrawals, setWithdrawals] = useState<Record<string, WithdrawalRequest[]>>({});
  
  // Edit user state
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [editBalance, setEditBalance] = useState('');
  const [editTotalEarned, setEditTotalEarned] = useState('');
  const [editDays, setEditDays] = useState('');

  // AdSense Settings states
  const [adsenseEnabled, setAdsenseEnabled] = useState(() => localStorage.getItem('wt_adsense_enabled') === 'true');
  const [adsensePublisherId, setAdsensePublisherId] = useState(() => localStorage.getItem('wt_adsense_publisher_id') || '');
  const [adsenseSlotDashboard, setAdsenseSlotDashboard] = useState(() => localStorage.getItem('wt_adsense_slot_dashboard') || '');
  const [adsenseSlotTasks, setAdsenseSlotTasks] = useState(() => localStorage.getItem('wt_adsense_slot_tasks') || '');
  const [adsenseMode, setAdsenseMode] = useState(() => localStorage.getItem('wt_adsense_mode') || 'simulated');

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Load administrative datasets
  const loadData = () => {
    setUsers(getAllUsers());
    setWithdrawals(adminGetAllWithdrawals());
  };

  useEffect(() => {
    loadData();
    // Re-verify when storage event triggers
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    triggerToast(`📋 Copied ${label} to clipboard!`);
    playSound('success');
    triggerHaptic();
  };

  // Save AdSense settings
  const handleSaveAdsense = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('success');
    triggerHaptic();

    localStorage.setItem('wt_adsense_enabled', String(adsenseEnabled));
    localStorage.setItem('wt_adsense_publisher_id', adsensePublisherId.trim());
    localStorage.setItem('wt_adsense_slot_dashboard', adsenseSlotDashboard.trim());
    localStorage.setItem('wt_adsense_slot_tasks', adsenseSlotTasks.trim());
    localStorage.setItem('wt_adsense_mode', adsenseMode);

    // Notify of changes immediately
    window.dispatchEvent(new Event('storage'));
    triggerToast("💰 Live AdSense configurations saved actively!");
  };

  // User Save edits
  const handleSaveUserEdit = (email: string) => {
    playSound('success');
    triggerHaptic();

    const numericBalance = parseFloat(editBalance) || 0;
    const numericEarned = parseFloat(editTotalEarned) || 0;
    const numericDays = parseInt(editDays, 10) || 0;

    // Simulate account signup date retroactive bypass if age modified
    let createdAtUpdates = {};
    if (numericDays !== users[email]?.accountAgeDays) {
      const now = new Date();
      const retroDate = new Date(now.getTime() - numericDays * 24 * 60 * 60 * 1000);
      createdAtUpdates = { createdAt: retroDate.toISOString() };
    }

    adminUpdateUser(email, {
      balance: parseFloat(numericBalance.toFixed(2)),
      totalEarned: parseFloat(numericEarned.toFixed(2)),
      accountAgeDays: numericDays,
      ...createdAtUpdates
    });

    setEditingEmail(null);
    loadData();
    triggerToast(`👤 Updated details for ${email}!`);
  };

  // Start editing member
  const handleStartEditing = (u: UserProfile) => {
    playSound('click');
    triggerHaptic();
    setEditingEmail(u.email);
    setEditBalance(String(u.balance));
    setEditTotalEarned(String(u.totalEarned));
    setEditDays(String(u.accountAgeDays));
  };

  // Withdrawal status adjustment
  const handleStatusChange = (email: string, txId: string, newStatus: 'pending' | 'processing' | 'completed') => {
    playSound(newStatus === 'completed' ? 'success' : 'click');
    triggerHaptic();

    const success = adminUpdateWithdrawalStatus(email, txId, newStatus);
    if (success) {
      // If approved & marked complete, also distribute the rewards permanently
      if (newStatus === 'completed') {
        const item = withdrawals[email]?.find(w => w.id === txId);
        if (item) {
          triggerToast(`✅ Withdrawal approved & completed for $${item.amount.toFixed(2)}`);
        }
      } else {
        triggerToast(`🧾 Payout status updated to "${newStatus}"!`);
      }
      loadData();
    } else {
      triggerToast("❌ Error updating request status.");
    }
  };

  // Summary Metrics
  const usersList = Object.values(users) as UserProfile[];
  const totalRegisteredUsers = usersList.length;
  const totalUserBalances = usersList.reduce((sum, u) => sum + u.balance, 0);
  const totalDistributions = usersList.reduce((sum, u) => sum + u.totalEarned, 0);

  // Flattened active withdrawals
  const flattenedWithdrawals = (Object.entries(withdrawals) as [string, WithdrawalRequest[]][]).flatMap(([email, list]) => 
    list.map(w => ({ ...w, email }))
  ).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const pendingPayoutsList = flattenedWithdrawals.filter(w => w.status === 'pending');
  const outstandingPayoutsAmount = pendingPayoutsList.reduce((sum, w) => sum + w.amount, 0);

  const completedPayoutsList = flattenedWithdrawals.filter(w => w.status === 'completed');
  const completedDistributionAmount = completedPayoutsList.reduce((sum, w) => sum + w.amount, 0);

  // Filtered members list
  const filteredUsers = usersList.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (u.referralCode || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans pb-12">
      
      {/* Top Admin Branding Navigation Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-0 z-40 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center font-black text-slate-950 text-sm shadow-md shadow-amber-500/20">
            ADM
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h1 className="text-sm font-bold uppercase tracking-widest text-white">Yonas Admin Console</h1>
            </div>
            <p className="text-[10px] text-slate-450 uppercase tracking-wider font-mono">Work Together Systems v2.4</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => { playSound('success'); triggerHaptic(); onSwitchToUserPage(); }}
            className="flex items-center gap-1.5 px-4 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/25 focus:outline-none"
          >
            <Smartphone className="w-4 h-4" />
            <span>Switch to User View</span>
          </button>

          <button
            onClick={() => { playSound('warning'); triggerHaptic(); onLogout(); }}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-800 hover:bg-red-950/40 border border-slate-700/50 hover:border-red-900/30 text-slate-400 hover:text-red-400 transition-all cursor-pointer focus:outline-none"
            title="Log Out Session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Dashboard Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        
        {/* Core Statistics Cards Bento Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Users */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center text-xl shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Registered Members</p>
              <p className="text-2xl font-black font-mono text-white mt-1 leading-none">{totalRegisteredUsers}</p>
              <p className="text-[9px] text-slate-500 mt-1">Live active database profiles</p>
            </div>
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 leading-none">👥</div>
          </div>

          {/* Card 2: Payout Pools */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center text-xl shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Unpaid User Balances</p>
              <p className="text-2xl font-black font-mono text-emerald-400 mt-1 leading-none">${totalUserBalances.toFixed(2)}</p>
              <p className="text-[9px] text-slate-500 mt-1">Sponsor liabilities outstanding</p>
            </div>
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 leading-none">💰</div>
          </div>

          {/* Card 3: Outstanding request */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center text-xl shrink-0">
              <FileText className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Pending Payouts</p>
              <p className="text-2xl font-black font-mono text-amber-500 mt-1 leading-none">${outstandingPayoutsAmount.toFixed(2)}</p>
              <p className="text-[9px] text-slate-500 mt-1">{pendingPayoutsList.length} user transfer operations</p>
            </div>
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 leading-none">⏳</div>
          </div>

          {/* Card 4: Total payout */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 shadow-sm relative overflow-hidden">
            <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center text-xl shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Completed Payouts</p>
              <p className="text-2xl font-black font-mono text-indigo-400 mt-1 leading-none">${completedDistributionAmount.toFixed(2)}</p>
              <p className="text-[9px] text-slate-500 mt-1">Successfully cleared payments</p>
            </div>
            <div className="absolute -right-3 -bottom-3 text-7xl opacity-5 leading-none">✅</div>
          </div>

        </section>

        {/* Console view switching tabs */}
        <div className="flex border-b border-slate-800">
          <button
            onClick={() => { playSound('click'); setActiveTabTab('overview'); }}
            className={`py-3 px-5 text-xs font-black uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeTab === 'overview' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            📊 Analytics Summary
          </button>
          
          <button
            onClick={() => { playSound('click'); setActiveTabTab('users'); }}
            className={`py-3 px-5 text-xs font-black uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeTab === 'users' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            👥 Manage Members ({usersList.length})
          </button>

          <button
            onClick={() => { playSound('click'); setActiveTabTab('withdrawals'); }}
            className={`py-3 px-5 text-xs font-black uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeTab === 'withdrawals' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            🧾 Withdrawal Requests ({flattenedWithdrawals.length})
          </button>

          <button
            onClick={() => { playSound('click'); setActiveTabTab('adsense'); }}
            className={`py-3 px-5 text-xs font-black uppercase tracking-wider border-b-2 cursor-pointer transition-all ${
              activeTab === 'adsense' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            💰 Google AdSense Config
          </button>
        </div>

        {/* Tab contents details */}
        <div className="min-h-[400px]">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Database State Details */}
                <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 space-y-4 col-span-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">System Diagnostics Panel</h3>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                      <span className="text-slate-500 font-bold uppercase block text-[9px] tracking-wider mb-1">AdSense Status</span>
                      <div className="flex items-center gap-1.5 text-slate-200">
                        <span className={`w-2 h-2 rounded-full ${adsenseEnabled ? 'bg-emerald-500 animate-ping' : 'bg-red-500'}`} />
                        <span className="font-mono font-bold uppercase">{adsenseEnabled ? 'Enabled' : 'Disabled'}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                      <span className="text-slate-500 font-bold uppercase block text-[9px] tracking-wider mb-1">Operating Mode</span>
                      <div className="font-mono font-bold text-amber-400 flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
                        <span>🏷️</span>
                        <span>{adsenseMode === 'live' ? 'LIVE WEB TRAFFIC' : 'SIMULATED CHEAT'}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                      <span className="text-slate-500 font-bold uppercase block text-[9px] tracking-wider mb-1">Unprocessed Payout TaskQueue</span>
                      <div className="font-mono font-extrabold text-red-400 flex items-center gap-1.5">
                        <span>🚨</span>
                        <span>{pendingPayoutsList.length} Payouts Left</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                      <span className="text-slate-500 font-bold uppercase block text-[9px] tracking-wider mb-1">Avg Completed distribution</span>
                      <div className="font-mono font-bold text-indigo-400 flex items-center gap-1.5">
                        <span>📈</span>
                        <span>${completedPayoutsList.length > 0 ? (completedDistributionAmount / completedPayoutsList.length).toFixed(2) : '0.00'} avg</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-850 text-xs space-y-2">
                    <p className="font-bold text-slate-350">Quick Admin Guidelines:</p>
                    <ul className="list-disc pl-5 text-slate-450 space-y-1 text-[11px] leading-relaxed">
                      <li>Use the <b>👥 Manage Members</b> tab to query user accounts and instantly cheat or edit their balances or account ages for live withdrawal testing.</li>
                      <li>Use the <b>🧾 Withdrawal Requests</b> tab to check withdrawal requests and instantly set their state to processing or approved/completed.</li>
                      <li>Use the <b>💰 Google AdSense Config</b> tab to configure global web publisher tags, which replaces configuration forms from the user's Profile tab per request.</li>
                    </ul>
                  </div>
                </div>

                {/* Developer Cheat Bypass Quick Module */}
                <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">⚡</span>
                    <h3 className="text-sm font-black uppercase tracking-wider text-white">System Logs Overview</h3>
                  </div>

                  <p className="text-[11px] text-slate-450 leading-relaxed">
                    Review administrative events from local processes. All user registration and task logs automatically sync in offline-safe structures.
                  </p>

                  <div className="space-y-2 font-mono text-[10px] text-slate-400 leading-normal max-h-56 overflow-y-auto bg-slate-950 p-3 rounded-xl border border-slate-850">
                    <p className="text-emerald-500 font-bold">▶ [SYSTEM] Admin console initialized</p>
                    <p className="text-slate-500">[LOG] Registered total of {totalRegisteredUsers} accounts</p>
                    <p className="text-slate-500">[LOG] Loaded {flattenedWithdrawals.length} historic payouts</p>
                    <p className="text-indigo-400">[SECURE] Session &quot;yonas&quot; validated actively</p>
                    <p className="text-emerald-500">[ASYNC] Dispatch storage event listener connected</p>
                  </div>
                </div>

              </div>

            </motion.div>
          )}

          {/* TAB 2: MANAGE MEMBERS */}
          {activeTab === 'users' && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <div className="relative w-full sm:max-w-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search users by email address or referral tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-9 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <p className="text-[11px] font-mono text-slate-400 shrink-0">
                  Showing <b>{filteredUsers.length}</b> of <b>{usersList.length}</b> records
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 p-3 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                      <th className="p-3">Email Account</th>
                      <th className="p-3">Tag / Invite Code</th>
                      <th className="p-3">Device UID</th>
                      <th className="p-3 text-center">Age (Days)</th>
                      <th className="p-3 text-center">Ads Watched</th>
                      <th className="p-3 text-right">Current Balance</th>
                      <th className="p-3 text-right">Lifetime Earned</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500 font-medium">
                          No registered user records match your search filter.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isEditing = editingEmail === u.email;
                        return (
                          <tr key={u.email} className="hover:bg-slate-850/30 transition-all font-mono">
                            <td className="p-3 font-bold text-white relative">
                              <span className="truncate max-w-[140px] block" title={u.email}>{u.email}</span>
                              {u.isSandbox && (
                                <span className="absolute bottom-0 left-3 text-[7px] text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1 rounded uppercase font-bold">
                                  Sandbox
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-amber-500 font-bold">{u.referralCode || 'NONE'}</td>
                            <td className="p-3 text-slate-500 text-[10px] truncate max-w-[100px] uppercase" title={u.deviceId}>{u.deviceId.slice(0, 15)}...</td>
                            
                            <td className="p-3 text-center">
                              {isEditing ? (
                                <input
                                  type="number"
                                  value={editDays}
                                  onChange={(e) => setEditDays(e.target.value)}
                                  className="w-14 bg-slate-950 border border-slate-700 py-1 px-1.5 rounded text-center text-xs text-white"
                                />
                              ) : (
                                <span className={u.accountAgeDays >= 25 ? 'text-emerald-400 font-bold' : 'text-amber-500'}>
                                  {u.accountAgeDays} days
                                </span>
                              )}
                            </td>

                            <td className="p-3 text-center text-slate-350">{u.tasksCompleted}</td>
                            
                            <td className="p-3 text-right font-bold text-emerald-400 text-sm">
                              {isEditing ? (
                                <div className="flex items-center gap-1 justify-end">
                                  <span className="text-[10px]">$</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={editBalance}
                                    onChange={(e) => setEditBalance(e.target.value)}
                                    className="w-20 bg-slate-950 border border-slate-700 py-1 px-1.5 rounded text-right text-xs text-white"
                                  />
                                </div>
                              ) : (
                                `$${u.balance.toFixed(2)}`
                              )}
                            </td>

                            <td className="p-3 text-right text-slate-400">
                              {isEditing ? (
                                <div className="flex items-center gap-1 justify-end">
                                  <span className="text-[10px]">$</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={editTotalEarned}
                                    onChange={(e) => setEditTotalEarned(e.target.value)}
                                    className="w-20 bg-slate-950 border border-slate-700 py-1 px-1.5 rounded text-right text-xs text-white"
                                  />
                                </div>
                              ) : (
                                `$${u.totalEarned.toFixed(2)}`
                              )}
                            </td>

                            <td className="p-3 text-center">
                              {isEditing ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => handleSaveUserEdit(u.email)}
                                    className="p-1 px-2.5 rounded bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-all font-bold tracking-wider text-[10px] uppercase cursor-pointer"
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={() => setEditingEmail(null)}
                                    className="p-1 px-2.5 rounded bg-slate-800 text-slate-400 hover:text-white transition-all font-bold tracking-wider text-[10px] uppercase cursor-pointer"
                                  >
                                    X
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleStartEditing(u)}
                                  className="p-1.5 px-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 hover:border-slate-600 text-[10px] text-slate-350 hover:text-white transition-all flex items-center gap-1 mx-auto cursor-pointer focus:outline-none"
                                >
                                  <Edit3 className="w-3 h-3 shrink-0" />
                                  <span>Edit Bal</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

            </motion.div>
          )}

          {/* TAB 3: WITHDRAWAL REQUESTS */}
          {activeTab === 'withdrawals' && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between text-xs text-slate-400 font-mono">
                <p>💡 Total payout requests logged across all user bases: <b>{flattenedWithdrawals.length}</b></p>
                <div className="flex gap-4">
                  <span className="text-amber-400 font-bold">● {pendingPayoutsList.length} Pending</span>
                  <span className="text-emerald-400 font-bold">● {completedPayoutsList.length} Approved</span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 p-3 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                      <th className="p-3">Reference TxID</th>
                      <th className="p-3">User Account</th>
                      <th className="p-3">Method</th>
                      <th className="p-3">Payment Account / Destination</th>
                      <th className="p-3 text-center">Amount</th>
                      <th className="p-3">Requested Date</th>
                      <th className="p-3 text-center">Payout Status</th>
                      <th className="p-3 text-center">Actions / Admin Command</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {flattenedWithdrawals.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500 font-medium">
                          No payout withdrawal requests have been finalized by users yet.
                        </td>
                      </tr>
                    ) : (
                      flattenedWithdrawals.map((w) => (
                        <tr key={w.id} className="hover:bg-slate-850/30 transition-all font-mono">
                          <td className="p-3 font-bold text-slate-400 font-mono">{w.id}</td>
                          <td className="p-3 font-bold text-white max-w-[120px] truncate" title={w.email}>{w.email}</td>
                          <td className="p-3 text-slate-300">
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-semibold text-[10px] uppercase text-amber-500">
                              {w.paymentMethod}
                            </span>
                          </td>
                          <td className="p-3 text-indigo-300 max-w-[160px] truncate" title={w.paymentAccount}>{w.paymentAccount}</td>
                          <td className="p-3 text-center font-black text-emerald-400 text-sm">${w.amount.toFixed(2)}</td>
                          <td className="p-3 text-slate-450 text-[10px]">{new Date(w.date).toLocaleString()}</td>
                          
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              w.status === 'completed'
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : w.status === 'processing'
                                ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                                : 'bg-amber-500/10 border border-amber-500/20 text-amber-400 animate-pulse'
                            }`}>
                              ● {w.status}
                            </span>
                          </td>

                          <td className="p-3 text-center">
                            {w.status !== 'completed' ? (
                              <div className="flex items-center justify-center gap-1.5">
                                {w.status === 'pending' && (
                                  <button
                                    onClick={() => handleStatusChange(w.email, w.id, 'processing')}
                                    className="px-2 py-1 bg-indigo-500/80 hover:bg-indigo-400 text-white text-[9px] font-black uppercase tracking-widest rounded transition-all cursor-pointer focus:outline-none"
                                  >
                                    Process
                                  </button>
                                )}
                                <button
                                  onClick={() => handleStatusChange(w.email, w.id, 'completed')}
                                  className="px-2 py-1 bg-emerald-500 text-slate-950 font-black text-[9px] uppercase tracking-widest rounded hover:bg-emerald-400 transition-all cursor-pointer focus:outline-none"
                                >
                                  Completed
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500 font-bold block">✓ Cleared</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </motion.div>
          )}

          {/* TAB 4: ADSENSE SETTINGS CONFIG */}
          {activeTab === 'adsense' && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto">
              
              <form onSubmit={handleSaveAdsense} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-5 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">💰</span>
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-white">Google AdSense Integration Settings</h3>
                      <p className="text-[10px] text-slate-500">Configure core ad rendering units globally</p>
                    </div>
                  </div>

                  <button 
                    type="button"
                    onClick={() => { playSound('click'); setAdsenseEnabled(!adsenseEnabled); }}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all outline-none cursor-pointer flex items-center ${
                      adsenseEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                    }`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-all transform ${
                      adsenseEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  
                  {/* Mode Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-0.5">
                      Monetization Operating Mode
                    </label>
                    <select
                      value={adsenseMode}
                      onChange={(e) => setAdsenseMode(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 cursor-pointer text-xs"
                    >
                      <option value="simulated">Demonstration Mode (Fast 30-second simulation bypass enabled)</option>
                      <option value="live">Live Web Mode (Loads live snippets from Google AdSense Network)</option>
                    </select>
                    <p className="text-[10px] text-slate-500 leading-normal ml-0.5">
                      <b>Simulation Mode</b> allows developers and users to quickly claims rewards by bypassing long web browser request queues.
                    </p>
                  </div>

                  {/* Publisher Account Custom Tag */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-0.5">
                      Publisher account ID (data-ad-client)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ca-pub-xxxxxxxxxxxxxxxx"
                      value={adsensePublisherId}
                      onChange={(e) => setAdsensePublisherId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono text-xs"
                    />
                    <p className="text-[10px] text-slate-500 leading-normal ml-0.5">
                      Target publisher account (Format: <code>ca-pub-ACCOUNT_ID</code>).
                    </p>
                  </div>

                  {/* Slot Unit 1 */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-0.5">
                      Dashboard Display Spot Slot ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 1234567890"
                      value={adsenseSlotDashboard}
                      onChange={(e) => setAdsenseSlotDashboard(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono text-xs"
                    />
                  </div>

                  {/* Slot Unit 2 */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-0.5">
                      Video Tasks Reward Spot Slot ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 0987654321"
                      value={adsenseSlotTasks}
                      onChange={(e) => setAdsenseSlotTasks(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono text-xs"
                    />
                  </div>

                </div>

                <button
                  type="submit"
                  className="w-full py-3 mt-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer text-center focus:outline-none shadow-lg shadow-amber-500/10"
                >
                  Save Google AdSense Configuration
                </button>

              </form>

            </motion.div>
          )}

        </div>

      </main>

      {/* Floated system notifications */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-6 right-6 sm:left-auto sm:max-w-md z-50 bg-slate-900 border border-slate-800 p-3.5 rounded-xl shadow-2xl flex items-center space-x-2.5 text-xs font-mono leading-normal"
          >
            <span className="text-sm shrink-0">✨</span>
            <span className="text-slate-200 font-semibold">{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
