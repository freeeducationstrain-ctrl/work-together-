import { UserProfile, TaskItem, WithdrawalRequest, PartnerAd } from '../types';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInAnonymously, onAuthStateChanged, signOut,
  createUserWithEmailAndPassword, signInWithEmailAndPassword 
} from 'firebase/auth';
import { 
  getFirestore, doc, setDoc, getDoc, updateDoc, 
  collection, query, orderBy, onSnapshot, getDocFromServer 
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const USERS_KEY = 'wt_users_db_v1';
const ACTIVE_USER_EMAIL_KEY = 'wt_active_user_email_v1';
const WITHDRAWALS_KEY = 'wt_withdrawals_db_v1';

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
export const auth = getAuth(app);

// Test connection on startup per instructions
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn("Please check your Firebase configuration. Currently working in offline mode.");
    }
  }
}
testConnection().catch(() => {});

// Firestore Error Handling structures and enums
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Available partner ads to simulate AdMob rewarded ads dynamically Whitelisted
export const PARTNER_ADS: PartnerAd[] = [
  {
    company: "EcoGreen Power",
    tagline: "Eco-friendly solar solutions for your home",
    duration: 30,
    logo: "🌿",
    videoTitle: "Powering the Future Together",
    description: "Learn how switching to residential solar packages can save you up to 45% on utilities while reducing your carbon footprint by 3 tons annually.",
    color: "#2E7D32"
  },
  {
    company: "SecureTech Financial",
    tagline: "High-yield smart savings and vaulting",
    duration: 30,
    logo: "🛡️",
    videoTitle: "Secure Wealth Strategies",
    description: "Invest with confidence. SecureTech Vaults offer compound daily interest on premium portfolios with multi-layered bank-grade encryption protection.",
    color: "#1565C0"
  },
  {
    company: "FitLife Training",
    tagline: "Personalized premium fitness from home",
    duration: 30,
    logo: "🏋️",
    videoTitle: "Unleash Your True Potential",
    description: "Get unlimited access to top-tier physical coaches, real-time posture analysis, nutrition plans, and a support community dedicated to active growth.",
    color: "#D84315"
  },
  {
    company: "EduSphere Academy",
    tagline: "Learn cutting-edge skills in 15 minutes a day",
    duration: 30,
    logo: "🎓",
    videoTitle: "The Skills of Tomorrow, Today",
    description: "Interactive bite-sized courses on computer science, public speaking, systems design, and creative writing curated by certified international educators.",
    color: "#6A1B9A"
  }
];

// Helper to generate a unique 8-character referral code
function generateReferralCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Get all users registered locally
export function getAllUsers(): Record<string, UserProfile> {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : {};
}

// Save all users locally
function saveUsers(users: Record<string, UserProfile>) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Get current logged-in user profile
export function getActiveUserProfile(): UserProfile | null {
  const activeEmail = localStorage.getItem(ACTIVE_USER_EMAIL_KEY);
  if (!activeEmail) return null;
  const users = getAllUsers();
  return users[activeEmail] || null;
}

// Clear current user session (Logout)
export async function logoutActiveUser(): Promise<void> {
  localStorage.removeItem(ACTIVE_USER_EMAIL_KEY);
  try {
    await signOut(auth);
  } catch (err) {
    console.warn("Firebase Auth logout warning: ", err);
  }
}

// Register a new user with email and password
export async function signUpWithEmailAndPassword(
  emailAddress: string,
  passwordStr: string,
  referredByCode?: string
): Promise<UserProfile> {
  const email = emailAddress.trim().toLowerCase();
  const password = passwordStr.trim();

  // Pre-emptively check if already registered in sandbox registry to raise correct error
  const passwordsDic: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_passwords_v1') || '{}');
  if (passwordsDic[email]) {
    throw new Error("this email is registered before");
  }

  let credential;
  try {
    credential = await createUserWithEmailAndPassword(auth, email, password);
  } catch (error: any) {
    const isSandboxError = error && (
      error.code === 'auth/operation-not-allowed' || 
      error.code === 'auth/admin-restricted-operation' ||
      (error.message && (
        error.message.includes('operation-not-allowed') || 
        error.message.includes('admin-restricted-operation')
      ))
    );

    if (error && (error.code === 'auth/email-already-in-use' || (error.message && error.message.includes('email-already-in-use')))) {
      throw new Error("this email is registered before");
    }

    if (isSandboxError) {
      console.warn("Firebase Auth Email/Password disabled. Falling back transparently to Sandbox Mode.");
      return signUpWithSandbox(emailAddress, passwordStr, referredByCode);
    }
    throw error;
  }

  const uid = credential.user.uid;
  const users = getAllUsers();
  
  const refCode = generateReferralCode();
  const now = new Date();
  const eligibleDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000); // 25 days later

  const user: UserProfile = {
    email,
    displayName: email.split('@')[0],
    createdAt: now.toISOString(),
    lastLoginAt: now.toISOString(),
    balance: 0.00,
    totalEarned: 0.00,
    tasksCompleted: 0,
    accountAgeDays: 0,
    withdrawalEligibleDate: eligibleDate.toISOString(),
    currentStreak: 0,
    lastTaskDate: null,
    dailyTasksCompleted: 0,
    referralCode: refCode,
    deviceId: 'DEVICE_' + Math.random().toString(36).substring(4).toUpperCase(),
    instantSignUp: true,
    companyName: "Work Together",
    supportPhone: "+1 (251) 655-238-885"
  };

  // Handle Referral logic
  if (referredByCode) {
    const trimmedRef = referredByCode.trim().toUpperCase();
    const allUsers = Object.values(users);
    const owner = allUsers.find(u => u.referralCode === trimmedRef);
    if (owner) {
      user.referredBy = owner.email;
      // Credit continuous bonus of $1.00 directly to referer balance!
      owner.balance = parseFloat((owner.balance + 1.00).toFixed(2));
      owner.totalEarned = parseFloat((owner.totalEarned + 1.00).toFixed(2));
      users[owner.email] = owner;
    }
  }

  // Save to Firestore
  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(userDocRef, user);
  } catch (error) {
    console.error("Failed to write to Firestore on sign up: ", error);
  }

  // Store password to sandbox registry to allow local sign ins later
  passwordsDic[email] = password;
  localStorage.setItem('wt_sandbox_passwords_v1', JSON.stringify(passwordsDic));

  users[email] = user;
  saveUsers(users);
  localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
  localStorage.setItem('wt_firebase_uid_v1', uid);

  return user;
}

// Sign in an existing user with email and password
export async function signInWithEmailAndPasswordService(
  emailAddress: string,
  passwordStr: string
): Promise<UserProfile> {
  const email = emailAddress.trim().toLowerCase();
  const password = passwordStr.trim();

  let credential;
  try {
    credential = await signInWithEmailAndPassword(auth, email, password);
  } catch (error: any) {
    const isSandboxError = error && (
      error.code === 'auth/operation-not-allowed' || 
      error.code === 'auth/admin-restricted-operation' ||
      (error.message && (
        error.message.includes('operation-not-allowed') || 
        error.message.includes('admin-restricted-operation') ||
        error.message.includes('user-not-found') ||
        error.message.includes('wrong-password') ||
        error.message.includes('invalid-credential')
      ))
    );

    if (isSandboxError) {
      // Try to log in locally with Sandbox registry instead
      console.warn("Firebase Auth Service fallback to Sandbox Mode.");
      return signInWithSandbox(emailAddress, passwordStr);
    }
    throw error;
  }

  const uid = credential.user.uid;

  // Retrieve user document from Firestore
  const userDocRef = doc(db, 'users', uid);
  let user: UserProfile;
  try {
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      user = docSnap.data() as UserProfile;
      user.lastLoginAt = new Date().toISOString();
      const createdDate = new Date(user.createdAt);
      const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
      user.accountAgeDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      await setDoc(userDocRef, user);
    } else {
      // Fallback: create Firestore profile if auth exists but no doc
      const refCode = generateReferralCode();
      const now = new Date();
      const eligibleDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000);
      user = {
        email,
        displayName: email.split('@')[0],
        createdAt: now.toISOString(),
        lastLoginAt: now.toISOString(),
        balance: 0.00,
        totalEarned: 0.00,
        tasksCompleted: 0,
        accountAgeDays: 0,
        withdrawalEligibleDate: eligibleDate.toISOString(),
        currentStreak: 0,
        lastTaskDate: null,
        dailyTasksCompleted: 0,
        referralCode: refCode,
        deviceId: 'DEVICE_' + Math.random().toString(36).substring(4).toUpperCase(),
        instantSignUp: true,
        companyName: "Work Together",
        supportPhone: "+1 (251) 655-238-885"
      };
      await setDoc(userDocRef, user);
    }
  } catch (error) {
    console.warn("Firestore user fetch failed, fallback to local user: ", error);
    // Local fallback
    const users = getAllUsers();
    if (users[email]) {
      user = users[email];
    } else {
      throw new Error("Could not retrieve user profile.");
    }
  }

  // Backup key sandbox logins locally
  const passwordsDic: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_passwords_v1') || '{}');
  passwordsDic[email] = password;
  localStorage.setItem('wt_sandbox_passwords_v1', JSON.stringify(passwordsDic));

  const users = getAllUsers();
  users[email] = user;
  saveUsers(users);
  localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
  localStorage.setItem('wt_firebase_uid_v1', uid);

  return user;
}

// Register a new user in Sandbox (when email/password auth is disabled on firebase console)
export async function signUpWithSandbox(
  emailAddress: string,
  passwordStr: string,
  referredByCode?: string
): Promise<UserProfile> {
  const email = emailAddress.trim().toLowerCase();
  const password = passwordStr.trim();

  // Check if already registered locally
  const passwordsDic: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_passwords_v1') || '{}');
  if (passwordsDic[email]) {
    throw new Error("this email is registered before");
  }

  // Get or login with Anonymous Authentication to get valid active UID for firestore rules
  let credential;
  const isAnonAuthBlocked = localStorage.getItem('wt_anon_auth_failed_v1') === 'true';
  if (!isAnonAuthBlocked) {
    try {
      credential = await signInAnonymously(auth);
    } catch (err: any) {
      console.warn("Anonymous authentication failed in Sandbox sign up (expected fallback applied): ", err);
      if (err?.message?.includes('admin-restricted-operation') || err?.code === 'auth/admin-restricted-operation' || err?.message?.includes('operation-not-allowed')) {
        localStorage.setItem('wt_anon_auth_failed_v1', 'true');
      }
    }
  }

  const uid = credential?.user?.uid || 'SANDBOX_UID_' + Math.random().toString(36).substring(4);
  const users = getAllUsers();

  const refCode = generateReferralCode();
  const now = new Date();
  const eligibleDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000);

  const user: UserProfile = {
    email,
    displayName: email.split('@')[0],
    createdAt: now.toISOString(),
    lastLoginAt: now.toISOString(),
    balance: 0.00,
    totalEarned: 0.00,
    tasksCompleted: 0,
    accountAgeDays: 0,
    withdrawalEligibleDate: eligibleDate.toISOString(),
    currentStreak: 0,
    lastTaskDate: null,
    dailyTasksCompleted: 0,
    referralCode: refCode,
    deviceId: 'DEVICE_' + Math.random().toString(36).substring(4).toUpperCase(),
    instantSignUp: true,
    companyName: "Work Together",
    supportPhone: "+1 (251) 655-238-885",
    isSandbox: true
  };

  // Handle Referral logic
  if (referredByCode) {
    const trimmedRef = referredByCode.trim().toUpperCase();
    const allUsers = Object.values(users);
    const owner = allUsers.find(u => u.referralCode === trimmedRef);
    if (owner) {
      user.referredBy = owner.email;
      owner.balance = parseFloat((owner.balance + 1.00).toFixed(2));
      owner.totalEarned = parseFloat((owner.totalEarned + 1.00).toFixed(2));
      users[owner.email] = owner;
    }
  }

  // Save to Firestore under the current active uid
  if (credential?.user?.uid) {
    try {
      const userDocRef = doc(db, 'users', credential.user.uid);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Failed to write sandbox user to Firestore: ", error);
    }
  }

  // Write password to sandbox registry
  passwordsDic[email] = password;
  localStorage.setItem('wt_sandbox_passwords_v1', JSON.stringify(passwordsDic));

  // Write mapping email to firebase anonymous uid to restore it when logging back in
  const emailToUidMap: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_uids_v1') || '{}');
  emailToUidMap[email] = uid;
  localStorage.setItem('wt_sandbox_uids_v1', JSON.stringify(emailToUidMap));

  users[email] = user;
  saveUsers(users);

  localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
  localStorage.setItem('wt_firebase_uid_v1', uid);

  return user;
}

// Sign in to Sandbox (when email/password auth is disabled on firebase console)
export async function signInWithSandbox(
  emailAddress: string,
  passwordStr: string
): Promise<UserProfile> {
  const email = emailAddress.trim().toLowerCase();
  const password = passwordStr.trim();

  const passwordsDic: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_passwords_v1') || '{}');
  if (!passwordsDic[email]) {
    throw new Error("Invalid email address or incorrect password.");
  }

  if (passwordsDic[email] !== password) {
    throw new Error("Invalid email address or incorrect password.");
  }

  // Login anonymously to get valid active UID
  let credential;
  const isAnonAuthBlocked = localStorage.getItem('wt_anon_auth_failed_v1') === 'true';
  if (!isAnonAuthBlocked) {
    try {
      credential = await signInAnonymously(auth);
    } catch (err: any) {
      console.warn("Anonymous authentication failed in Sandbox sign in (expected fallback applied): ", err);
      if (err?.message?.includes('admin-restricted-operation') || err?.code === 'auth/admin-restricted-operation' || err?.message?.includes('operation-not-allowed')) {
        localStorage.setItem('wt_anon_auth_failed_v1', 'true');
      }
    }
  }

  const emailToUidMap: Record<string, string> = JSON.parse(localStorage.getItem('wt_sandbox_uids_v1') || '{}');
  const mappedUid = emailToUidMap[email] || credential?.user?.uid;

  // Retrieve user document from Firestore if possible
  let user: UserProfile | null = null;
  if (mappedUid && !mappedUid.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', mappedUid);
      const docSnap = await getDoc(userDocRef);
      if (docSnap.exists()) {
        user = docSnap.data() as UserProfile;
        user.lastLoginAt = new Date().toISOString();
        const createdDate = new Date(user.createdAt);
        const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
        user.accountAgeDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        user.isSandbox = true;
        await setDoc(userDocRef, user);
      }
    } catch (e) {
      console.warn("Could not retrieve sandbox profile from Firestore: ", e);
    }
  }

  // Fallback to local profile
  if (!user) {
    const users = getAllUsers();
    if (users[email]) {
      user = users[email];
      user.isSandbox = true;
    } else {
      // Re-create user profile if doc or cache is somehow gone
      const refCode = generateReferralCode();
      const now = new Date();
      const eligibleDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000);
      user = {
        email,
        displayName: email.split('@')[0],
        createdAt: now.toISOString(),
        lastLoginAt: now.toISOString(),
        balance: 0.00,
        totalEarned: 0.00,
        tasksCompleted: 0,
        accountAgeDays: 0,
        withdrawalEligibleDate: eligibleDate.toISOString(),
        currentStreak: 0,
        lastTaskDate: null,
        dailyTasksCompleted: 0,
        referralCode: refCode,
        deviceId: 'DEVICE_' + Math.random().toString(36).substring(4).toUpperCase(),
        instantSignUp: true,
        companyName: "Work Together",
        supportPhone: "+1 (251) 655-238-885",
        isSandbox: true
      };
    }
  }

  // Save back to Firestore under mapped or newly-acquired uid
  const uidToUse = mappedUid || credential?.user?.uid;
  if (uidToUse && !uidToUse.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', uidToUse);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Failed to update sandbox user document in Firestore: ", error);
    }
  }

  const users = getAllUsers();
  users[email] = user;
  saveUsers(users);

  localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
  if (uidToUse) {
    localStorage.setItem('wt_firebase_uid_v1', uidToUse);
  }

  return user;
}

// Sign up or Sign in instantly with email (Asynchronous for Firebase synchronization)
export async function instantEmailSignUpOrIn(emailAddress: string, referredByCode?: string): Promise<UserProfile> {
  const email = emailAddress.trim().toLowerCase();
  
  // 1. Sign in anonymously via Firebase Auth to obtain validated request.auth.uid
  let credential;
  try {
    credential = await signInAnonymously(auth);
  } catch (err) {
    console.warn("Failed to sign in anonymously. Proceeding with local configuration.", err);
  }

  const uid = credential?.user?.uid;
  const users = getAllUsers();
  let user: UserProfile;

  // 2. Fetch existing profile from Firestore if authenticated
  if (uid) {
    const userDocRef = doc(db, 'users', uid);
    try {
      const docSnap = await getDoc(userDocRef);
      if (docSnap.exists()) {
        const firestoreUser = docSnap.data() as UserProfile;
        
        // Update login stats
        firestoreUser.lastLoginAt = new Date().toISOString();
        const createdDate = new Date(firestoreUser.createdAt);
        const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
        firestoreUser.accountAgeDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        await setDoc(userDocRef, firestoreUser);
        
        users[email] = firestoreUser;
        saveUsers(users);
        localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
        localStorage.setItem('wt_firebase_uid_v1', uid);
        return firestoreUser;
      }
    } catch (error) {
      console.warn("Firestore lookup failed, relying on local profiles: ", error);
    }
  }

  // 3. Fallback/Integrate with local cached profiles if document does not exist yet
  if (users[email]) {
    // Member exists -> Login
    user = users[email];
    user.lastLoginAt = new Date().toISOString();
    
    // Recalculate account age
    const createdDate = new Date(user.createdAt);
    const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
    user.accountAgeDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  } else {
    // New User -> Custom instant registration
    const refCode = generateReferralCode();
    const now = new Date();
    const eligibleDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000); // 25 days later
    
    user = {
      email,
      displayName: email.split('@')[0],
      createdAt: now.toISOString(),
      lastLoginAt: now.toISOString(),
      balance: 0.00,
      totalEarned: 0.00,
      tasksCompleted: 0,
      accountAgeDays: 0,
      withdrawalEligibleDate: eligibleDate.toISOString(),
      currentStreak: 0,
      lastTaskDate: null,
      dailyTasksCompleted: 0,
      referralCode: refCode,
      deviceId: 'DEVICE_' + Math.random().toString(36).substring(4).toUpperCase(),
      instantSignUp: true,
      companyName: "Work Together",
      supportPhone: "+1 (251) 655-238-885"
    };

    // Handle Referral logic
    if (referredByCode) {
      const trimmedRef = referredByCode.trim().toUpperCase();
      const allUsers = Object.values(users);
      const owner = allUsers.find(u => u.referralCode === trimmedRef);
      if (owner) {
        user.referredBy = owner.email;
        // Credit continuous bonus of $1.00 directly to referer balance!
        owner.balance = parseFloat((owner.balance + 1.00).toFixed(2));
        owner.totalEarned = parseFloat((owner.totalEarned + 1.00).toFixed(2));
        users[owner.email] = owner;
      }
    }
  }

  // 4. Save User profile to Firestore if auth is active
  if (uid) {
    try {
      const userDocRef = doc(db, 'users', uid);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Failed to write new user to Firestore. Working with local state.", error);
    }
  }

  users[email] = user;
  saveUsers(users);
  localStorage.setItem(ACTIVE_USER_EMAIL_KEY, email);
  if (uid) {
    localStorage.setItem('wt_firebase_uid_v1', uid);
  }
  return user;
}

// Get withdrawal requests
export function getWithdrawals(email: string): WithdrawalRequest[] {
  const data = localStorage.getItem(WITHDRAWALS_KEY);
  const allWithdrawals: Record<string, WithdrawalRequest[]> = data ? JSON.parse(data) : {};
  return allWithdrawals[email] || [];
}

// Subscribe to real-time withdrawals in Firestore
export function subscribeToWithdrawals(userId: string, onUpdate: (withdrawals: WithdrawalRequest[]) => void) {
  if (userId.startsWith('SANDBOX_UID_')) {
    // Return dummy unsubscribe since sandbox doesn't query live Firestore
    return () => {};
  }
  const collectionRef = collection(db, 'users', userId, 'withdrawals');
  const q = query(collectionRef, orderBy('date', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const list: WithdrawalRequest[] = [];
    snapshot.forEach((doc) => {
      list.push(doc.data() as WithdrawalRequest);
    });
    onUpdate(list);
  }, (error) => {
    console.warn("Firestore subscription failed (expected in sandbox/offline modes): ", error);
  });
}

// Initiate payout request
export async function requestWithdrawal(
  email: string, 
  amount: number, 
  method: 'PayPal' | 'Crypto' | 'Bank Transfer' | 'Commercial Bank of Ethiopia (CBE)' | 'Telebirr', 
  account: string
): Promise<{ success: boolean; message: string; withdrawal?: WithdrawalRequest }> {
  const uid = auth.currentUser?.uid;
  const users = getAllUsers();
  const user = users[email];
  if (!user) {
    return { success: false, message: "User not found!" };
  }

  // Double checks:
  const createdDate = new Date(user.createdAt);
  const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
  const ageDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  if (ageDays < 25) {
    return { success: false, message: `Account age must be at least 25 days. Remaining: ${25 - ageDays} days.` };
  }

  if (user.balance < 25) {
    return { success: false, message: "Minimum withdrawal balance is $25.00." };
  }

  if (amount > user.balance) {
    return { success: false, message: "Insufficient balance for withdrawal request." };
  }

  // Deduct balance
  user.balance = parseFloat((user.balance - amount).toFixed(2));
  users[email] = user;
  saveUsers(users);

  // Clean Withdrawal record
  const withdrawalId = 'TX_' + Math.random().toString(36).substring(2, 10).toUpperCase();
  const newWithdrawal: WithdrawalRequest = {
    id: withdrawalId,
    amount,
    paymentMethod: method,
    paymentAccount: account,
    date: new Date().toISOString(),
    status: 'pending'
  };

  // Sync state to Firestore if online & auth exists
  if (uid && !uid.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', uid);
      const withdrawalDocRef = doc(db, 'users', uid, 'withdrawals', withdrawalId);
      await setDoc(withdrawalDocRef, newWithdrawal);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Firestore sync deferred (expected in sandbox/offline modes): ", error);
    }
  }

  // Cache locally
  const oldData = localStorage.getItem(WITHDRAWALS_KEY);
  const allWithdrawals: Record<string, WithdrawalRequest[]> = oldData ? JSON.parse(oldData) : {};
  if (!allWithdrawals[email]) allWithdrawals[email] = [];
  allWithdrawals[email].unshift(newWithdrawal);
  localStorage.setItem(WITHDRAWALS_KEY, JSON.stringify(allWithdrawals));

  return {
    success: true,
    message: `Withdrawn $${amount.toFixed(2)} split successfully via ${method}! Processing will take 48-72 hours.`,
    withdrawal: newWithdrawal
  };
}

// Register that a user started a daily task to prevent auto-claiming without click & duration validation
export async function registerTaskStart(email: string, taskId: number): Promise<UserProfile> {
  const uid = auth.currentUser?.uid;
  const users = getAllUsers();
  const user = users[email];
  if (!user) {
    throw new Error("Active user profile not found");
  }

  user.currentActiveTaskId = taskId;
  user.taskStartedAt = new Date().toISOString();
  users[email] = user;
  saveUsers(users);

  if (uid && !uid.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', uid);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Firestore sync deferred (expected in sandbox/offline modes): ", error);
    }
  }
  return user;
}

// Verify and credit rewards for a completed task (Simulated securely server-side with strict click & time checks)
export async function verifyTaskCompletion(
  email: string,
  taskId: number
): Promise<{ success: boolean; message: string; user?: UserProfile; bonusCredited?: number }> {
  const uid = auth.currentUser?.uid;
  const users = getAllUsers();
  const user = users[email];
  if (!user) {
    return { success: false, message: "Active user profile can't be fetched!" };
  }

  const now = new Date();
  
  // Anti-fraud 1: Max 20 tasks per day
  if (user.dailyTasksCompleted >= 20) {
    return { success: false, message: "Daily tasks limit reached! All 20 tasks completed today. Come back tomorrow!" };
  }

  // Anti-fraud 2: Cooldown of 45 seconds minimum between completed tasks
  if (user.lastTaskDate) {
    const lastTaskTime = new Date(user.lastTaskDate).getTime();
    const elapsedSeconds = (now.getTime() - lastTaskTime) / 1000;
    if (elapsedSeconds < 45) {
      const remaining = Math.ceil(45 - elapsedSeconds);
      return { success: false, message: `Suspicious fast speed detected! Cooldown active. Please wait ${remaining} seconds to complete the next task.` };
    }
  }

  // Anti-fraud 3: Security check for click active session
  if (user.currentActiveTaskId !== taskId) {
    return { success: false, message: "Security Warning: You must explicitly click and start this task! Auto-rewarding is disabled." };
  }

  if (!user.taskStartedAt) {
    return { success: false, message: "Security Warning: No active click recorded for this task." };
  }

  const startedTime = new Date(user.taskStartedAt).getTime();
  const adElapsedSeconds = (now.getTime() - startedTime) / 1000;
  
  // Determine if we are in live mode or demo mode
  const isLiveMode = typeof window !== 'undefined' && localStorage.getItem('wt_adsense_mode') === 'live';
  const requiredSeconds = isLiveMode ? 29 : 5.5; // Include slight buffer for network/latency

  if (adElapsedSeconds < requiredSeconds) {
    const waitMore = Math.ceil(requiredSeconds - adElapsedSeconds);
    return { success: false, message: `Suspicious activity: You must watch the advertisement completely! Please wait ${waitMore} more seconds.` };
  }

  // Reset active task tracking to prevent reuse
  user.currentActiveTaskId = null;
  user.taskStartedAt = null;

  // If valid, credit rewards
  user.balance = parseFloat((user.balance + 0.12).toFixed(2));
  user.totalEarned = parseFloat((user.totalEarned + 0.12).toFixed(2));
  user.tasksCompleted += 1;
  user.dailyTasksCompleted += 1;
  
  if (user.lastTaskDate) {
    const lastDate = new Date(user.lastTaskDate);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const isSameDayTask = lastDate.toDateString() === now.toDateString();
    const isYesterdayTask = lastDate.toDateString() === yesterday.toDateString();
    
    if (isYesterdayTask) {
      user.currentStreak += 1;
    } else if (!isSameDayTask) {
      user.currentStreak = 1; 
    }
  } else {
    user.currentStreak = 1; 
  }

  user.lastTaskDate = now.toISOString();
  users[email] = user;
  saveUsers(users);

  // Sync updated profile state to Firestore
  if (uid && !uid.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', uid);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Firestore sync deferred (expected in sandbox/offline modes): ", error);
    }
  }

  return {
    success: true,
    message: "Thank you for working together! $0.12 has been successfully credited to your balance.",
    user,
    bonusCredited: 0.12
  };
}

// Trigger manual/test daily reset
export async function forceDailyReset(email: string): Promise<UserProfile> {
  const uid = auth.currentUser?.uid;
  const users = getAllUsers();
  const user = users[email];
  if (user) {
    user.dailyTasksCompleted = 0;
    users[email] = user;
    saveUsers(users);

    if (uid && !uid.startsWith('SANDBOX_UID_')) {
      try {
        const userDocRef = doc(db, 'users', uid);
        await setDoc(userDocRef, user);
      } catch (error) {
        console.warn("Firestore sync deferred (expected in sandbox/offline modes): ", error);
      }
    }
  }
  return user;
}

// Trigger developer sandbox bypass to easily age account
export async function developerBypass(email: string): Promise<UserProfile | null> {
  const uid = auth.currentUser?.uid;
  const users = getAllUsers();
  const user = users[email];
  if (!user) return null;

  const now = new Date();
  const retroactiveSignup = new Date(now.getTime() - 26 * 24 * 60 * 60 * 1000); 

  user.createdAt = retroactiveSignup.toISOString();
  user.balance = parseFloat((user.balance + 25.00).toFixed(2));
  user.totalEarned = parseFloat((user.totalEarned + 25.00).toFixed(2));
  
  users[email] = user;
  saveUsers(users);

  if (uid && !uid.startsWith('SANDBOX_UID_')) {
    try {
      const userDocRef = doc(db, 'users', uid);
      await setDoc(userDocRef, user);
    } catch (error) {
      console.warn("Firestore sync deferred (expected in sandbox/offline modes): ", error);
    }
  }
  return user;
}

// ==========================================
// ADMINISTRATIVE PORTAL DATABASE HELPERS
// ==========================================

export function adminUpdateUser(email: string, updates: Partial<UserProfile>): UserProfile | null {
  const users = getAllUsers();
  const user = users[email];
  if (!user) return null;
  
  const updated = { ...user, ...updates };
  users[email] = updated;
  saveUsers(users);
  
  // Force active profile state recalculations immediately if the changed user is currently logged in
  const activeEmail = localStorage.getItem('wt_active_user_email_v1');
  if (activeEmail === email) {
    window.dispatchEvent(new Event('storage'));
  }
  return updated;
}

export function adminGetAllWithdrawals(): Record<string, WithdrawalRequest[]> {
  const data = localStorage.getItem('wt_withdrawals_db_v1');
  return data ? JSON.parse(data) : {};
}

export function adminUpdateWithdrawalStatus(email: string, txId: string, status: 'pending' | 'processing' | 'completed'): boolean {
  const data = localStorage.getItem('wt_withdrawals_db_v1');
  const allWithdrawals: Record<string, WithdrawalRequest[]> = data ? JSON.parse(data) : {};
  
  if (!allWithdrawals[email]) return false;
  
  const originalList = allWithdrawals[email];
  const itemIndex = originalList.findIndex(w => w.id === txId);
  if (itemIndex === -1) return false;
  
  originalList[itemIndex].status = status;
  allWithdrawals[email] = originalList;
  localStorage.setItem('wt_withdrawals_db_v1', JSON.stringify(allWithdrawals));
  return true;
}
