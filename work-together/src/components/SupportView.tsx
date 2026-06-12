import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Phone, Mail, Send, ChevronDown, CheckCircle2, MessageSquare, 
  MapPin, Clock, ExternalLink, HelpCircle, ArrowRight 
} from 'lucide-react';
import { UserProfile } from '../types';
import { playSound, triggerHaptic } from '../utils/audio';

interface SupportViewProps {
  user: UserProfile;
  onNavigate: (tab: 'dashboard' | 'tasks' | 'withdraw' | 'profile' | 'support') => void;
  onTriggerOnboarding?: () => void;
}

const FAQS = [
  {
    q: "How does Work Together sponsor my payouts?",
    a: "Our verified partner network hosts 30-second product showcases on your terminal. Ads sponsor cash distributions directly. In return, we distribute $0.12 exactly into your balance."
  },
  {
    q: "What is the 25 days and $25 payout requirement?",
    a: "To ensure partner retention and verify human device interactions, payouts unlock strictly after 25 days of registration age and upon reaching the $25.00 balance threshold."
  },
  {
    q: "What triggers the Anti-Fraud speed limiter?",
    a: "Our mobile security gateway checks for device emulation, duplicate IP pools, and click script bots. An active cooldown of 45 seconds is required between completing any tasks."
  }
];

export default function SupportView({ user, onNavigate, onTriggerOnboarding }: SupportViewProps) {
  // Live Chat state simulator
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    { sender: 'bot', text: `Hello! Welcome to Work Together Support. I see you are logged in from ${user.email}. How can I assist you with your tasks or payouts today?`, time: 'Just now' }
  ]);
  const [isBotTyping, setIsBotTyping] = useState(false);

  // Email form state
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [faqExpanded, setFaqExpanded] = useState<number | null>(null);

  const phoneDisplay = "+1 (251) 655-238-885";
  const phoneHref = "tel:+1251655238885";

  // Bot response dispatcher
  const dispatchBotResponseMessage = (userText: string) => {
    setIsBotTyping(true);
    let botReplyText = "Got it! Your inquiry has been forwarded to our help desk. An agent can call you at +1 (251) 655-238-885 for live troubleshooting.";

    const text = userText.toLowerCase();
    if (text.includes('payout') || text.includes('withdraw') || text.includes('money') || text.includes('cash')) {
      botReplyText = "Withdrawals are processed Monday through Friday in 48-72 hours. Note that account age must be 25 active days and balance >= $25.00 to request payout.";
    } else if (text.includes('ad') || text.includes('task') || text.includes('earn')) {
      botReplyText = "Each task watched rewards exactly $0.12. Ensure you wait at least 45 seconds between task clicks to prevent triggering our anti-fraud limiter!";
    } else if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
      botReplyText = "Hello! Hope your earnings are going green! Let me know if you need help with withdrawals, tasks, or profile configurations.";
    }

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'bot', text: botReplyText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
      ]);
      setIsBotTyping(false);
      playSound('success');
      triggerHaptic();
    }, 1500);
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    playSound('click');
    triggerHaptic();

    const userMsg = chatInput.trim();
    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text: userMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ]);
    setChatInput('');

    // Trigger typing block
    dispatchBotResponseMessage(userMsg);
  };

  const handleEmailFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('success');
    triggerHaptic();
    setTicketSubmitted(true);
    setSubject('');
    setMessage('');
    
    setTimeout(() => {
      setTicketSubmitted(false);
    }, 5000);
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
          Work Together Support
        </span>

        <a 
          href={phoneHref}
          onClick={() => { playSound('click'); triggerHaptic(); }}
          className="p-1 px-2 text-slate-350 hover:text-white rounded-lg border border-transparent hover:border-slate-800 text-xs flex items-center gap-1 cursor-pointer font-bold"
        >
          <Phone className="w-3.5 h-3.5 shrink-0 animate-bounce text-emerald-400" />
          <span>Call WT</span>
        </a>
      </header>

      {/* Main Container */}
      <div className="px-5 py-6 max-w-sm mx-auto w-full space-y-5">
        
        {/* Prominent Direct Phone Support Card */}
        <div className="relative bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 rounded-3xl p-6 text-center space-y-4 shadow-xl border border-emerald-500/20 overflow-hidden">
          <div className="absolute top-2 right-4 text-3xl opacity-10">📞</div>
          
          <div className="space-y-1">
            <span className="text-[10px] text-emerald-200 font-bold uppercase tracking-widest block font-mono">
              Live Voice Assistance
            </span>
            <h3 className="text-lg font-black text-white">
              Call Work Together Support
            </h3>
            <p className="text-xs text-emerald-100 max-w-xs mx-auto leading-normal">
              Direct hotlines open 24/7/365. Instant connection to certified compensation managers.
            </p>
          </div>

          <div className="py-2 inline-block">
            <a 
              href={phoneHref}
              onClick={() => { playSound('click'); triggerHaptic(); }}
              className="text-2xl font-black font-mono text-white underline block tracking-wide hover:text-amber-300 transition-colors"
            >
              {phoneDisplay}
            </a>
          </div>

          <div>
            <a 
              href={phoneHref}
              onClick={() => { playSound('click'); triggerHaptic(); }}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-widest cursor-pointer shadow-lg hover:shadow-amber-500/10 inline-flex items-center justify-center gap-1 focus:outline-none transition-transform active:scale-98"
            >
              📞 Direct Click to Call
            </a>
          </div>

          <div className="text-[10px] text-emerald-200/80 font-mono">
            Typical Wait Time: <span className="font-bold">Under 60 seconds</span>
          </div>
        </div>

        {/* Onboarding walkthrough interactive tour replay guide banner */}
        {onTriggerOnboarding && (
          <div className="bg-slate-800/60 border border-slate-750/70 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-md">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-white flex items-center gap-1">
                <span>📖</span> New to Work Together?
              </h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                Replay our interactive walkthrough tour to master daily rewards, cooldown rules, and cashouts.
              </p>
            </div>
            <button
              onClick={onTriggerOnboarding}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-black text-[10px] uppercase tracking-wider shrink-0 transition-transform active:scale-95 focus:outline-none cursor-pointer"
            >
              Start Tour 🚀
            </button>
          </div>
        )}

        {/* Live Chat Launcher Button */}
        <div>
          <button
            onClick={() => { playSound('click'); setChatOpen(!chatOpen); }}
            className="w-full h-14 bg-slate-800 hover:bg-slate-750 border border-slate-750 rounded-2xl flex items-center justify-between px-5 text-left cursor-pointer focus:outline-none transition-colors shadow-md"
          >
            <div className="flex items-center space-x-3">
              <span className="text-lg bg-emerald-500/10 border border-emerald-500/30 w-8 h-8 rounded-lg flex items-center justify-center text-emerald-400">💬</span>
              <div>
                <p className="text-xs font-bold text-white">Live Operations Chat</p>
                <p className="text-[9px] text-slate-400 font-mono">Interactive quick virtual agent response</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              {chatOpen ? 'Hide Chat ▲' : 'Open Chat ▼'}
            </span>
          </button>
        </div>

        {/* Live Chat Interactive Terminal Area */}
        <AnimatePresence>
          {chatOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-slate-850 border border-slate-750 rounded-2xl overflow-hidden shadow-xl"
            >
              <div className="bg-slate-800 py-2.5 px-4 flex items-center justify-between border-b border-slate-700/60">
                <span className="text-[10px] uppercase font-bold text-slate-350 tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-ping" />
                  <span>Interactive Ops Console</span>
                </span>
                <span className="text-[9.5px] font-mono text-slate-450">Active 24/7/365</span>
              </div>

              {/* Chat history output */}
              <div className="p-4 h-52 overflow-y-auto space-y-3.5 text-xs bg-slate-900 border-b border-slate-800 flex flex-col">
                {chatMessages.map((m, i) => (
                  <div 
                    key={i} 
                    className={`flex flex-col max-w-[85%] ${m.sender === 'user' ? 'self-end items-end' : 'self-start items-start'}`}
                  >
                    <div className={`p-2.5 rounded-2xl leading-relaxed font-sans ${
                      m.sender === 'user' 
                        ? 'bg-emerald-600 text-white rounded-tr-none' 
                        : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700/60'
                    }`}>
                      {m.text}
                    </div>
                    <span className="text-[8px] text-slate-500 font-mono mt-0.5">{m.time}</span>
                  </div>
                ))}

                {isBotTyping && (
                  <div className="self-start items-start max-w-[85%]">
                    <div className="p-2.5 rounded-2xl bg-slate-800 text-slate-400 rounded-tl-none border border-slate-700/40 flex items-center space-x-1">
                      <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce delay-100" />
                      <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce delay-200" />
                      <div className="w-1 h-1 bg-slate-400 rounded-full animate-bounce delay-300" />
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleSendChatMessage} className="p-2.5 bg-slate-850 flex items-center space-x-2">
                <input
                  type="text"
                  required
                  placeholder="Ask a question..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-grow bg-slate-900 border border-slate-750 text-xs rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer focus:outline-none shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Email Support Ticket Form */}
        <div className="bg-slate-800/80 border border-slate-750 p-5 rounded-2xl space-y-4 shadow-xl">
          <div className="border-b border-slate-700/50 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Submit Email Query</h3>
              <p className="text-[9.5px] text-slate-450">Receiving inbox: support@worktogether.com</p>
            </div>
            <Mail className="w-5 h-5 text-emerald-400 shrink-0" />
          </div>

          {ticketSubmitted ? (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center space-y-2"
            >
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-emerald-400">Ticket Dispatched Successfully!</p>
              <p className="text-[10px] text-slate-350 leading-normal">
                An executive manager has been assigned. Expect an answer at <b>{user.email}</b> within 12 hours.
              </p>
            </motion.div>
          ) : (
            <form onSubmit={handleEmailFormSubmit} className="space-y-3.5">
              
              {/* Subject */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wide">
                  Topic Subject
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Withdrawal Delay"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-75F rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wide">
                  Detailed Explanation
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Hello, I have completed all my 20 tasks..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-75F rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-xs uppercase tracking-widest cursor-pointer shadow-md select-none focus:outline-none"
              >
                Dispatch Email Ticket
              </motion.button>

            </form>
          )}
        </div>

        {/* FAQ Section */}
        <div className="space-y-2">
          <span className="text-[10px] text-slate-450 font-bold uppercase tracking-widest pl-1">
            Frequently Asked Questions
          </span>

          <div className="space-y-2">
            {FAQS.map((faq, idx) => {
              const isExpanded = faqExpanded === idx;
              return (
                <div 
                  key={idx} 
                  className="bg-slate-850 hover:bg-slate-800 rounded-xl border border-slate-800 overflow-hidden cursor-pointer"
                  onClick={() => {
                    playSound('click');
                    setFaqExpanded(isExpanded ? null : idx);
                  }}
                >
                  <div className="py-3 px-4 flex items-center justify-between text-xs font-semibold select-none">
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transform transition-transform duration-200 ${isExpanded ? 'rotate-180 text-white' : ''}`} />
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-4 pb-3.5 text-[11px] text-slate-350 leading-relaxed font-sans border-t border-slate-800/40 pt-2"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Headquarters Details */}
        <div className="bg-slate-800/40 border border-slate-800/80 rounded-2xl p-4 space-y-3.5">
          <h4 className="text-[10px] text-slate-450 font-bold uppercase tracking-widest pl-0.5">
            Operational Headquarters
          </h4>

          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex items-start space-x-2.5">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white leading-none">Work Together Inc.</p>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal">
                  545 Exchange Block St, Mobile, AL 36602, United States
                </p>
              </div>
            </div>

            <div className="w-full h-px bg-slate-800/60" />

            <div className="flex items-center space-x-2.5">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <p className="font-semibold text-white leading-none">Operating Hours</p>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-none">
                  Available 24/7/365 (Including public holidays)
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Persistent Bottom Contact Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 bg-slate-950/95 backdrop-blur-lg border-t border-slate-850 flex items-center justify-center max-w-md mx-auto rounded-t-xl">
        <div className="text-center">
          <p className="text-[11px] text-slate-300">
            📞 Helpline: <a href="tel:+1251655238885" className="text-emerald-400 font-mono font-bold hover:underline">+1 (251) 655-238-885</a> | 📧 support@worktogether.com
          </p>
          <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase tracking-wider">
            © 2018-2026 Work Together Company. Licensed Android WebView Platform
          </p>
        </div>
      </footer>

    </div>
  );
}
