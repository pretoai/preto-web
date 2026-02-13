# Demo Credentials for Preto.ai

## How Authentication Works

The application uses **mock JWT-based authentication** stored in localStorage. You can sign up with any email and password, or use the pre-configured test accounts below.

### Password Requirements
- ✅ Any password (no specific requirements for mock auth)
- ℹ️  Passwords are validated client-side only

## Quick Test Credentials

### ✅ Pre-configured Mock Accounts (Works Immediately)

**Option 1 - Recommended:**
```
Email: demo@preto.ai
Password: demo123
```

**Option 2:**
```
Email: admin@test.com
Password: admin123
```

These accounts are pre-configured in the mock authentication service and will work immediately without signup.

### ✨ Or Create Your Own
You can use **ANY email address** with any password:
- Email: `yourname@example.com` (any valid email format)
- Password: Any password (stored locally, not validated)
- Name: Any name

## Important Notes

### First Time Users (Sign Up)
1. Go to `/signup`
2. Enter any email (e.g., `newuser@test.com`)
3. Enter any password (e.g., `mypassword`)
4. Fill in your name (e.g., `Test User`)
5. Optionally add company name (e.g., `My Company`)
6. Click "Create account"
7. Your account is created and stored in localStorage
8. You'll be redirected to `/onboarding/connect`

### Returning Users (Log In)
1. Go to `/login`
2. Use the **same email and password** you used during sign up
3. Click "Log in"
4. If you completed onboarding → Dashboard
5. If you skipped onboarding → Dashboard with "Finish Setup" banner

### Testing the Complete Flow

**Full Journey Test:**
```
1. Sign Up (or use pre-configured account)
   Email: demo@preto.ai
   Password: demo123
   
2. Onboarding Step 1 (Connect)
   - View your unique API key (auto-generated)
   - Copy proxy URL: https://proxy.preto.ai/v1/openai
   - Click "I've updated my code"
   
3. Onboarding Step 2 (Verify)
   - Wait 3 seconds (auto-completes)
   - See mock request data
   - Click "Continue"
   
4. Onboarding Step 3 (Tags)
   - Review optional headers
   - Click "Go to Dashboard"
   
5. Dashboard
   - View all mock data and charts
   - Full access to all features
```

## Features Available

### Without Account
- ❌ Cannot access any pages (redirected to login)

### With Account (Onboarding Incomplete)
- ✅ Access to onboarding steps
- ✅ Access to dashboard (with "Finish Setup" banner)
- ✅ Can skip onboarding steps
- ✅ Can return to complete onboarding later

### With Account (Onboarding Complete)
- ✅ Full dashboard access
- ✅ All features unlocked
- ✅ No setup banner
- ✅ Complete user experience

## Mock Data Generated

When you sign up, the system automatically generates:

1. **Unique API Key**: `pk_live_[32 random hex characters]`
   - Stored in localStorage
   - Displayed in onboarding Step 1
   - Used in code examples

2. **Onboarding Status**: Tracked in localStorage
   - `false` on signup
   - `true` after completing Step 3
   - Persists across sessions

3. **Request Verification Data** (Step 2):
   - Random model: gpt-4, gpt-4-turbo, or gpt-3.5-turbo
   - Random tokens: 500-2500
   - Calculated cost based on model
   - Random latency: 1000-4000ms

## Troubleshooting

### "Email already registered" Error
- This means you already created an account with that email
- Solution: Use the **Log In** page instead
- Or: Use a different email address

### Password Not Accepted
- Any password is accepted for mock authentication
- If you're having issues, try using one of the pre-configured accounts:
  - demo@preto.ai / demo123
  - admin@test.com / admin123

### Can't Log In
- Make sure you're using the **exact same credentials** from sign up
- Passwords are case-sensitive
- Email must match exactly

### Onboarding Stuck
- You can skip any step using the "Skip" button
- You can go back using the "← Back" button
- You can return to onboarding from the dashboard banner

## Data Storage

All data is stored locally in the browser:
- **localStorage**: JWT tokens, user data, API key, onboarding status
- **Mock Authentication**: User credentials validated against mock user database
- **No backend calls**: All authentication and data is mocked
- **Session Persistence**: Login state persists across browser sessions (24 hour expiry)

## Example Test Scenarios

### Scenario 1: Using Pre-configured Account
```
1. Log in: demo@preto.ai / demo123
2. Complete all 3 onboarding steps (or skip)
3. Access dashboard with full mock data
```

### Scenario 2: Create New Account
```
1. Sign up: newuser@test.com / anypassword
2. Your account is created in-memory
3. Complete onboarding or skip
4. Access dashboard with mock data
```

### Scenario 3: Session Persistence
```
1. Log in with any account
2. Close browser
3. Reopen browser and navigate to app
4. You're still logged in (session persists for 24 hours)
```

## Quick Reference

| Action | Email | Password |
|--------|-------|----------|
| Sign Up | Any valid email | Any password |
| Log In (Pre-configured) | demo@preto.ai | demo123 |
| Log In (Pre-configured) | admin@test.com | admin123 |
| Custom Account | yourname@test.com | yourpassword |

---

**Ready to test?** Start at `/signup` and create your account!
