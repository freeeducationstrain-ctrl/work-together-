export interface UserProfile {
  email: string;
  displayName?: string;
  createdAt: string; // ISO string
  lastLoginAt: string; // ISO string
  balance: number;
  totalEarned: number;
  tasksCompleted: number;
  accountAgeDays: number;
  withdrawalEligibleDate: string; // ISO string
  currentStreak: number;
  lastTaskDate: string | null; // ISO string or null
  dailyTasksCompleted: number;
  referralCode: string;
  referredBy?: string;
  deviceId: string;
  instantSignUp: boolean;
  companyName: string;
  supportPhone: string;
  isSandbox?: boolean;
  isAdmin?: boolean;
  currentActiveTaskId?: number | null;
  taskStartedAt?: string | null;
}

export interface TaskItem {
  id: number;
  title: string;
  reward: number;
  status: 'available' | 'completed' | 'locked';
  videoUrl?: string;
  partnerName: string;
}

export interface WithdrawalRequest {
  id: string;
  amount: number;
  paymentMethod: 'PayPal' | 'Crypto' | 'Bank Transfer' | 'Commercial Bank of Ethiopia (CBE)' | 'Telebirr';
  paymentAccount: string;
  date: string; // ISO string
  status: 'pending' | 'processing' | 'completed';
}

export interface PartnerAd {
  company: string;
  tagline: string;
  duration: number; // in seconds
  logo: string;
  videoTitle: string;
  description: string;
  color: string;
}
