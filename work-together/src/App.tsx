/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { UserProfile } from './types';
import { getActiveUserProfile, instantEmailSignUpOrIn, auth, db } from './services/db';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import LandingView from './components/LandingView';
import SuccessView from './components/SuccessView';
import DashboardView from './components/DashboardView';
import TasksView from './components/TasksView';
import WithdrawalView from './components/WithdrawalView';
import ProfileView from './components/ProfileView';
import SupportView from './components/SupportView';
import AdminView from './components/AdminView';
import OnboardingTour from './components/OnboardingTour';
import { playSound } from './utils/audio';

type ActiveTab = 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [showSuccessRedirect, setShowSuccessRedirect] = useState(false);
  const [successEmail, setSuccessEmail] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isAdminPreviewingUserPage, setIsAdminPreviewingUserPage] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Check onboarding status automatically for new/existing users
  useEffect(() => {
    if (user && !user.isAdmin) {
      const completed = localStorage.getItem(`wt_onboarding_${user.email}`) === 'completed';
      if (!completed) {
        setShowOnboarding(true);
      }
    } else {
      setShowOnboarding(false);
    }
  }, [user]);

  // Resume session & listen to real-time updates from Firebase
  useEffect(() => {
    // 1. Initial quick recovery from localStorage cache for zero-latency start
    const activeProfile = getActiveUserProfile();
    if (activeProfile) {
      setUser(activeProfile);
      setActiveTab('dashboard');
    }

    // 2. Establish Firebase Auth and Firestore state listener
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      const activeLoc = getActiveUserProfile();
      
      if (fbUser) {
        const userDocRef = doc(db, 'users', fbUser.uid);
        const unsubDoc = onSnapshot(userDocRef, (snapshot) => {
          if (snapshot.exists()) {
            const updatedProfile = snapshot.data() as UserProfile;
            if (activeLoc?.isSandbox) {
              updatedProfile.isSandbox = true;
            }
            setUser(updatedProfile);
            
            // Sync cache
            const users = { [updatedProfile.email]: updatedProfile };
            localStorage.setItem('wt_users_db_v1', JSON.stringify(users));
            localStorage.setItem('wt_active_user_email_v1', updatedProfile.email);
            localStorage.setItem('wt_firebase_uid_v1', fbUser.uid);
          }
        }, (error) => {
          console.warn("Firestore onSnapshot subscription failed (expected in sandbox/offline modes): ", error);
        });
        return () => unsubDoc();
      } else {
        // If logged out from firebase, but we physically have a local session active, login anonymously in background
        // strictly bypass if user is in Sandbox Mode or anonymous auth is disabled
        if (activeLoc && !activeLoc.isSandbox) {
          const isAnonAuthBlocked = localStorage.getItem('wt_anon_auth_failed_v1') === 'true';
          if (!isAnonAuthBlocked) {
            signInAnonymously(auth).catch((error) => {
              console.warn("Backlogged anonymous authentication failed (falling back silently to local-first mode): ", error);
              if (error?.message?.includes('admin-restricted-operation') || error?.code === 'auth/admin-restricted-operation' || error?.message?.includes('operation-not-allowed')) {
                localStorage.setItem('wt_anon_auth_failed_v1', 'true');
              }
            });
          }
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Handle successful login or register
  const handleAuthSuccess = (authUser: UserProfile, isNewUser: boolean) => {
    setUser(authUser);
    if (isNewUser) {
      setSuccessEmail(authUser.email);
      setShowSuccessRedirect(true);
    } else {
      setShowSuccessRedirect(false);
      setActiveTab('dashboard');
    }
  };

  // Callback from SuccessView redirecting into the tab navigator
  const handleRedirectToDashboard = () => {
    setShowSuccessRedirect(false);
    setActiveTab('dashboard');
  };

  // Securely clear state on logout click
  const handleLogoutSuccess = () => {
    setUser(null);
    setShowSuccessRedirect(false);
    setActiveTab('dashboard');
    setIsAdminPreviewingUserPage(false);
  };

  // Handle tab switching inside bottom nav
  const handleTabChange = (tab: ActiveTab) => {
    playSound('click');
    setActiveTab(tab);
  };

  if (!user) {
    return <LandingView onAuthSuccess={handleAuthSuccess} />;
  }

  // Admin intercept
  if (user.isAdmin && !isAdminPreviewingUserPage) {
    return (
      <AdminView 
        onSwitchToUserPage={() => setIsAdminPreviewingUserPage(true)} 
        onLogout={handleLogoutSuccess} 
      />
    );
  }

  if (showSuccessRedirect) {
    return (
      <SuccessView 
        email={successEmail} 
        onRedirect={handleRedirectToDashboard} 
      />
    );
  }

  return (
    <div id="wt_global_app_container" className="min-h-screen bg-slate-950 flex justify-center items-stretch">
      <div className={`w-full max-w-md bg-slate-900 pb-16 ${user.isAdmin ? 'pt-14' : ''} shadow-2xl relative min-h-screen border-x border-slate-800/40 flex flex-col`}>
      
      {/* Admin Simulator Header Overlay */}
      {user.isAdmin && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-slate-950 px-4 py-2.5 flex items-center justify-between font-bold text-xs shadow-lg font-sans max-w-md mx-auto rounded-b-xl">
          <div className="flex items-center gap-1.5 font-black uppercase tracking-wider text-[10px]">
            <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping inline-block" />
            <span>⚡ PREVIEWING USER MODE</span>
          </div>
          <button
            onClick={() => { playSound('success'); setIsAdminPreviewingUserPage(false); }}
            className="bg-slate-950 text-amber-500 hover:text-white font-black px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-wider border border-transparent hover:border-white transition-all cursor-pointer focus:outline-none"
          >
            Switch back to Admin Panel 🧑‍💻
          </button>
        </div>
      )}
      
      {/* Dynamic Screen Selector */}
      {activeTab === 'dashboard' && (
        <DashboardView 
          user={user} 
          onNavigate={handleTabChange} 
          onTriggerOnboarding={() => { playSound('click'); setShowOnboarding(true); }}
        />
      )}

      {activeTab === 'tasks' && (
        <TasksView 
          user={user} 
          onUpdateUser={setUser} 
          onNavigate={handleTabChange} 
        />
      )}

      {activeTab === 'withdraw' && (
        <WithdrawalView 
          user={user} 
          onUpdateUser={setUser} 
          onNavigate={handleTabChange} 
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView 
          user={user} 
          onLogout={handleLogoutSuccess} 
          onNavigate={handleTabChange} 
        />
      )}

      {activeTab === 'support' && (
        <SupportView 
          user={user} 
          onNavigate={handleTabChange} 
          onTriggerOnboarding={() => { playSound('click'); setShowOnboarding(true); }}
        />
      )}

      {/* Onboarding Tour Overlay Backdrop */}
      {showOnboarding && user && (
        <OnboardingTour 
          userEmail={user.email} 
          onClose={() => setShowOnboarding(false)} 
        />
      )}

      {/* Persistent Bottom Tab Sticky Navigator (Styled like native Android layout) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950 border-t border-slate-850 px-2 py-1.5 flex justify-around shadow-2xl backdrop-blur-xl bg-slate-950/95 max-w-md mx-auto rounded-t-xl">
        
        {/* Tab 1: Home */}
        <button
          onClick={() => handleTabChange('dashboard')}
          className={`flex flex-col items-center justify-center w-14 py-1 text-[10px] font-bold transition-all focus:outline-none cursor-pointer ${
            activeTab === 'dashboard' ? 'text-emerald-400 font-extrabold scale-105' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">🏠</span>
          <span className="mt-0.5">Home</span>
        </button>

        {/* Tab 2: Daily Tasks */}
        <button
          onClick={() => handleTabChange('tasks')}
          className={`flex flex-col items-center justify-center w-14 py-1 text-[10px] font-bold transition-all focus:outline-none cursor-pointer ${
            activeTab === 'tasks' ? 'text-emerald-400 font-extrabold scale-105' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">🎯</span>
          <span className="mt-0.5">Tasks</span>
        </button>

        {/* Tab 3: Withdraw */}
        <button
          onClick={() => handleTabChange('withdraw')}
          className={`flex flex-col items-center justify-center w-14 py-1 text-[10px] font-bold transition-all focus:outline-none cursor-pointer ${
            activeTab === 'withdraw' ? 'text-emerald-400 font-extrabold scale-105' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">💰</span>
          <span className="mt-0.5">Payout</span>
        </button>

        {/* Tab 4: Profile */}
        <button
          onClick={() => handleTabChange('profile')}
          className={`flex flex-col items-center justify-center w-14 py-1 text-[10px] font-bold transition-all focus:outline-none cursor-pointer ${
            activeTab === 'profile' ? 'text-emerald-400 font-extrabold scale-105' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">👤</span>
          <span className="mt-0.5">Profile</span>
        </button>

        {/* Tab 5: Help */}
        <button
          onClick={() => handleTabChange('support')}
          className={`flex flex-col items-center justify-center w-14 py-1 text-[10px] font-bold transition-all focus:outline-none cursor-pointer ${
            activeTab === 'support' ? 'text-emerald-400 font-extrabold scale-105' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <span className="text-lg">💬</span>
          <span className="mt-0.5">Support</span>
        </button>

      </nav>
      </div>

    </div>
  );
}

