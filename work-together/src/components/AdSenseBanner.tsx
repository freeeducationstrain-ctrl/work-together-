import React, { useEffect, useState } from 'react';
import { Eye, ShieldCheck, HelpCircle, Code, Settings } from 'lucide-react';

interface AdSenseBannerProps {
  slotIdKey?: string; // Optional specific slot ID
  type?: 'banner' | 'infeed' | 'multiplex';
  className?: string;
}

export default function AdSenseBanner({ slotIdKey = 'wt_adsense_slot_dashboard', type = 'banner', className = '' }: AdSenseBannerProps) {
  const [pubId, setPubId] = useState(() => localStorage.getItem('wt_adsense_publisher_id') || '');
  const [slotId, setSlotId] = useState(() => localStorage.getItem(slotIdKey) || '');
  const [adsenseEnabled, setAdsenseEnabled] = useState(() => localStorage.getItem('wt_adsense_enabled') === 'true');
  const [isBlocked, setIsBlocked] = useState(false);
  const [adLoaded, setAdLoaded] = useState(false);

  // Sync state with local storage updates
  useEffect(() => {
    const handleStorageChange = () => {
      setPubId(localStorage.getItem('wt_adsense_publisher_id') || '');
      setSlotId(localStorage.getItem(slotIdKey) || '');
      setAdsenseEnabled(localStorage.getItem('wt_adsense_enabled') === 'true');
    };

    window.addEventListener('storage', handleStorageChange);
    // Let's also poll briefly because storage event only fires on other windows
    const interval = setInterval(handleStorageChange, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [slotIdKey]);

  // Handle Google ad script injection
  useEffect(() => {
    if (!adsenseEnabled || !pubId) {
      return;
    }

    try {
      // Check if adsbygoogle script already exists
      let script = document.querySelector('script[src*="pagead2.googlesyndication.com"]');
      if (!script) {
        script = document.createElement('script');
        script.setAttribute('src', `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}`);
        script.setAttribute('async', 'true');
        script.setAttribute('crossorigin', 'anonymous');
        document.head.appendChild(script);
      }

      // Check if ad blocker is active by checking if adsbygoogle was loaded or blocked
      setTimeout(() => {
        if (window.hasOwnProperty('adsbygoogle')) {
          setIsBlocked(false);
        } else {
          // Check if resource blocked
          fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', { mode: 'no-cors' })
            .catch(() => setIsBlocked(true));
        }
      }, 2000);

    } catch (e) {
      console.warn('AdSense script initialization warning:', e);
    }
  }, [pubId, adsenseEnabled]);

  // Attempt to push the ad block to Google
  useEffect(() => {
    if (adsenseEnabled && pubId && slotId && !isBlocked) {
      try {
        const adsbygoogle = (window as any).adsbygoogle || [];
        adsbygoogle.push({});
        setAdLoaded(true);
      } catch (err) {
        console.warn('Google AdSense block push error:', err);
      }
    }
  }, [pubId, slotId, adsenseEnabled, isBlocked]);

  // If Adsense is turned off or not configured, show a beautiful, professional, informative Google AdSense Earning Sandbox Banner
  if (!adsenseEnabled || !pubId || !slotId) {
    return (
      <div className={`bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 border border-emerald-500/20 rounded-2xl p-4.5 text-slate-300 relative overflow-hidden shadow-2xl ${className}`}>
        {/* Decorative micro badge */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 text-[8px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded-full font-sans tracking-widest font-black uppercase">
          <Eye className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
          <span>AdSense Area</span>
        </div>

        <div className="flex items-start gap-3 mt-1">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <span className="text-xl">📊</span>
          </div>
          <div className="space-y-1 text-left">
            <h4 className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-wide">
              Google AdSense Monetization Hub
            </h4>
            <p className="text-[10px] text-slate-400 leading-relaxed max-w-md">
              Earning ready. Go to <b>Profile &gt; Google AdSense Setup Panel</b> and enter your <b>Publisher ID</b> (`ca-pub-xxx`) and <b>Slot ID</b> to start replacing placeholders with actual live Google Web ads.
            </p>
          </div>
        </div>

        {/* Demo Ad Placeholder resembling a real responsive Ad banner */}
        <div className="mt-3.5 bg-slate-950/90 border border-dashed border-slate-750/70 p-3 rounded-lg flex items-center justify-between text-[10px] font-mono select-none">
          <div className="space-y-0.5">
            <p className="text-slate-400 font-bold flex items-center gap-1 uppercase tracking-wider text-[9px]">
              <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full inline-block animate-ping" />
              Simulated Premium CPM Video Sponsored Banner
            </p>
            <p className="text-slate-500 text-[9px] font-medium">Auto-responsive interstitial slot (336x280 / fluid mobile/desktop layout)</p>
          </div>
          <span className="text-emerald-400 font-black tracking-normal select-none uppercase text-[9px] bg-emerald-400/5 px-2 py-0.5 border border-emerald-400/20 rounded-md">
            $0.12 CPM Ready
          </span>
        </div>
      </div>
    );
  }

  // If ad blocker is active
  if (isBlocked) {
    return (
      <div className={`bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 rounded-2xl p-4 text-left ${className}`}>
        <p className="text-xs font-bold text-amber-500 flex items-center gap-1.5 uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Ad-Blocker Active
        </p>
        <p className="text-[10px] text-slate-400 leading-normal mt-1">
          We detected that you have an Ad-Blocker enabled. Please disable it to watch live Google rewarded video ads and start logging payouts successfully.
        </p>
      </div>
    );
  }

  // Render the actual live Google HTML ins element
  return (
    <div className={`bg-slate-950/20 border border-slate-800/50 rounded-2xl p-2 text-center relative overflow-hidden ${className}`}>
      <span className="absolute top-1 left-2 text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest">
        SPONSORED GOOGLE AD
      </span>
      <div className="p-0.5 flex justify-center items-center min-h-[90px] w-full">
        <ins className="adsbygoogle"
          style={{ display: 'block', minWidth: '120px', minHeight: '90px', width: '100%' }}
          data-ad-client={pubId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true">
        </ins>
      </div>
      <p className="text-[8px] text-slate-600 font-mono mt-1 font-bold uppercase tracking-widest">
        Revenue linked to publisher: {pubId.slice(0, 10)}... | Slot ID: {slotId}
      </p>
    </div>
  );
}
