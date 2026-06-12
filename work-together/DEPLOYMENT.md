# Work Together - Deployment & Testing Guide

This documentation specifies the configuration, security, anti-fraud parameters, and Android WebView deployment strategies designed for **Work Together** Corporation.

---

## 📞 Primary Contact Information
* **Company Name:** Work Together
* **Official Hotline:** `+1 (251) 655-238-885`
* **Official Support Email:** `support@worktogether.com`
* **Click-to-Call (URI):** `tel:+1251655238885`
* **SMS Gateway (URI):** `sms:+1251655238885`

---

## 🛠️ Testing Instructions (Step-by-Step)

### 1. Instant Email Sign Up & Onboarding
1. Load the landing page.
2. Enter any standard email address (e.g., `tester@worktogether.com`).
   * *Note: NO passwords or OTPs required, as requested.*
3. Click the **"Start Earning with Work Together"** button.
4. Watch the custom **Green & Gold Confetti Celebration** and success checkmark overlay (Screen 2) complete, and verify the redirect into the Home Dashboard is automated within 1.5 seconds.
5. Notice the persistence: Refresh the browser or reload the tab. The application detects the active login under your specific email and resumes your session.

### 2. Sandbox Payout & Eligibility Testing Override
To allow immediate validation without waiting 25 days, we built a **Review Sandbox Bypass Controller**:
1. Turn to the **Payout** tab at the bottom, or click the **"Request Payout"** Quick Action.
2. Read the eligibility checks checklist:
   * ⏳ Account Active Age: **25 Days Required**
   * ⏳ Minimum Balance: **$25.00 Required**
3. Locate the yellow controller box at the top and click **"🚀 Instant Eligibility Override Cheat"**.
4. The system retrospectively shifts your signup date to 26 days ago and adds **+$25.00** directly to your active ledger balance!
5. Observe that the verification checklist switches immediately to **Passed (✅)** and unlocks the withdrawal form.
6. Enter high-contrast payout details (e.g. entering a PayPal email or USDT wallet address), select your payment method, and click **"Request Withdrawal"** to see it instantly append to the **Payout Transaction History** with a `pending` state flag block.

### 3. Watching Partner Sponsor Ads
1. Go to the **Tasks** tab.
2. Observe the grid of **20 sequential tasks**. Only Task #1 is initially unlocked.
3. Click **Task #1** to launch the Ad Player overlay:
   * See the **"Preloading ad..."** spinner.
   * View the 30-second countdown play out on the simulated ad screen representing high-yield sponsored campaigns.
   * On completion, observe the **"Claim Payout"** action trigger, firing a coin-explosion animation.
   * Click **"Claim Payout"** and verify that your wallet balance is immediately incremented by **+$0.12**!
   * Task #1 is marked completed (green `✓`), and Task #2 is unlocked.

### 4. Anti-Fraud Rate Limiter Verification
1. Right after claiming Task #1, immediately click **Task #2**.
2. Notice the anti-fraud banner triggers immediately:
   * **⚠️ Suspicious action speed detected! Cooldown active.**
   * This is our **45-second minimum wait throttle**, preventing bots/emulators from spam-clicking ad links.
   * Wait for the timer to tick down to 0, which unlocks Task #2!

---

## 🔒 Firebase Security Rules Details
The generated `firestore.rules` file enforces Zero-Trust security guarantees:
* **Relational Identity:** Read/write actions are strictly constrained to (`request.auth.uid == userId`) so no user can read, intercept, or modify another user's balance, streak counts, or emails.
* **Master Gate updates:** Protects immutable schema lines (like user email or creation timestamps).
* **PII Isolation:** Read access is restricted to the owner (`isOwner()`) with direct validation.
* **Denial of Wallet:** Order of operations processes cheap local parameter validations prior to hitting expensive O(n) document fetch lookups.

---

## 📱 Android WebView Wrapper Setup
To build the native Android container and deploy the app package on Google Play, follow these development steps:

1. Create a modern Android Studio project using a **MainActivity** routing an standard `WebView` element.
2. In `AndroidManifest.xml`, configure network permissions:
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
   ```
3. Inside your java or kotlin activity controller (e.g. `MainActivity.kt`), secure optimal loading configurations and route the Dev App URL value:
   ```kotlin
   val webView = findViewById<WebView>(R.id.webview)
   webView.settings.javaScriptEnabled = true
   webView.settings.domStorageEnabled = true
   webView.settings.userAgentString = "WorkTogetherWebView/1.0 (Android)"
   
   // Handle direct telephone calls (our tel:+1251655238885 linkages)
   webView.webViewClient = object : WebViewClient() {
       override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
           val url = request.url.toString()
           if (url.startsWith("tel:") || url.startsWith("sms:") || url.startsWith("mailto:")) {
               val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
               view.context.startActivity(intent)
               return true
           }
           return false
       }
   }
   
   webView.loadUrl("https://ais-dev-bcghm36iuq4c72m7km5t5x-334237812262.europe-west2.run.app")
   ```
