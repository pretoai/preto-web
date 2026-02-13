# ✅ WORKING TEST CREDENTIALS

## Issue Fixed
The email validation error has been resolved. The system now accepts full email addresses like `demo@preto.ai`.

## Test These Credentials

### 🎯 Primary Test Account
```
Email: demo@preto.ai
Password: Demo1234
Name: Demo User
Company: Preto Demo (optional)
```

### 🎯 Alternative Test Accounts

**Account 2:**
```
Email: test@company.com
Password: Test1234
Name: Test User
```

**Account 3:**
```
Email: user@startup.io
Password: Secure123
Name: Startup User
```

**Account 4:**
```
Email: admin@test.com
Password: Admin123
Name: Admin User
```

## How to Test

### Sign Up Flow (First Time)
1. Navigate to `/signup`
2. Enter credentials:
   - Email: `demo@preto.ai`
   - Password: `Demo1234`
   - Name: `Demo User`
   - Company: `Preto Demo` (optional)
3. Click "Create account"
4. ✅ Should redirect to `/onboarding/connect`

### Log In Flow (Returning User)
1. Navigate to `/login`
2. Enter the SAME credentials you used for sign up:
   - Email: `demo@preto.ai`
   - Password: `Demo1234`
3. Click "Log in"
4. ✅ Should redirect to `/dashboard`

## Password Requirements

All passwords must have:
- ✅ Minimum 8 characters
- ✅ At least 1 uppercase letter (A-Z)
- ✅ At least 1 number (0-9)

### Valid Password Examples
- `Demo1234` ✅
- `Test1234` ✅
- `Secure123` ✅
- `Admin123` ✅
- `Password1` ✅
- `MyPass99` ✅

### Invalid Password Examples
- `demo1234` ❌ (no uppercase)
- `DEMO1234` ❌ (no lowercase)
- `DemoPass` ❌ (no number)
- `Demo123` ❌ (less than 8 chars)

## Complete Test Journey

### Full Onboarding Test
```
Step 1: Sign Up
→ Email: demo@preto.ai
→ Password: Demo1234
→ Name: Demo User
→ Click "Create account"

Step 2: Onboarding - Connect
→ View your unique API key (auto-generated)
→ Copy proxy URL
→ Click "I've updated my code"

Step 3: Onboarding - Verify
→ Wait 3 seconds (auto-completes)
→ See mock request data
→ Click "Continue"

Step 4: Onboarding - Tags
→ Review optional headers
→ Click "Go to Dashboard"

Step 5: Dashboard
→ View all features and mock data
→ ✅ Complete!
```

### Quick Skip Test
```
Step 1: Sign Up
→ Email: test@company.com
→ Password: Test1234
→ Name: Test User

Step 2: Skip Onboarding
→ Click "Skip for now"

Step 3: Dashboard
→ See "Finish Setup" banner
→ Can complete later
→ ✅ Complete!
```

## Troubleshooting

### Still Getting Email Error?
1. Make sure you're using a valid email format: `name@domain.com`
2. Check for typos in the email address
3. Try one of the test accounts listed above
4. Clear browser cache and try again

### Can't Log In?
1. Make sure you're using the EXACT same email and password from sign up
2. Passwords are case-sensitive
3. Try signing up with a new email if you forgot your password

### Onboarding Issues?
1. You can skip any step using "Skip for now" button
2. You can go back using "← Back" button
3. You can return to onboarding from dashboard banner

## What Gets Created

When you sign up, the system automatically:
1. Creates your Supabase auth account
2. Generates unique API key: `pk_live_[32 hex chars]`
3. Stores API key in localStorage
4. Sets onboarding status to incomplete
5. Redirects to onboarding flow

## Data Storage

- **Supabase**: Email, password (hashed), user profile
- **localStorage**: API key, onboarding status
- **Session**: Authentication token

---

**Ready to test?** Use `demo@preto.ai` / `Demo1234` and start at `/signup`!
