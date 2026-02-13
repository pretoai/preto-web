# Quick Start Guide - Preto.ai

## Getting Started

### 1. First Time Setup

The application is fully configured and ready to use! Here's what's already set up:

✅ **Mock Authentication**: JWT-based auth with localStorage persistence
✅ **Mock Data**: 500 requests, 3 recommendations, 2 alerts
✅ **Test Accounts**: Pre-configured demo accounts ready to use
✅ **All Pages**: 15+ pages fully implemented
✅ **Lint**: All TypeScript errors resolved
✅ **Ready for Backend**: Clean API layer for easy backend integration

### 2. Login or Create Account

**Option A: Use Pre-configured Demo Account**
1. Navigate to the application
2. Click "Log In"
3. Email: `demo@preto.ai`
4. Password: `demo123`
5. You'll be redirected to the dashboard (or onboarding if not completed)

**Option B: Create Your Own Account**
1. Navigate to the application
2. Click "Sign Up"
3. Enter any email and password
4. Your account is created with **Owner** role
5. You'll be redirected to the onboarding wizard

### 3. Onboarding Wizard

**Step 1: Connect Provider**
- Copy the proxy URL: `https://proxy.preto.ai/v1/openai`
- Copy your Preto API key
- Update your code to use the proxy

**Step 2: First Request Detection**
- The system will listen for your first API call
- You can test with the provided command
- Or skip and come back later

**Step 3: Request Tagging (Optional)**
- Learn about custom headers for better tracking
- Skip if you want to explore first

### 4. Explore the Dashboard

After onboarding, you'll see:

📊 **KPI Cards**
- Total Spend: $XXX.XX
- Total Requests: XXX
- Avg Cost per Request: $X.XXXX
- Available Savings: $XX.XX

📈 **Charts**
- Spend Over Time (last 7/30 days)
- Cost by Model (donut chart)
- Cost by Feature (bar chart)

💡 **Top Recommendations**
- Model downgrade opportunities
- Caching suggestions
- Prompt optimization tips

📝 **Recent Activity**
- Last 10 API requests
- Real-time updates

### 5. Key Features to Try

#### Usage Explorer
- Navigate to "Usage Explorer" in the sidebar
- Switch between tabs: Model, Feature, User, Day, Hour
- Apply filters to drill down
- Export data to CSV

#### Recommendations
- Click "Recommendations" in the sidebar
- Review each recommendation card
- Click for detailed analysis
- Mark as implemented or dismiss

#### Request Logs
- View all API requests
- Search and filter
- Click any request for full details
- Export to CSV for analysis

#### Alerts
- Set up budget alerts
- Configure spend spike notifications
- Choose notification channels (Email, Slack, Webhook)

#### Settings
- **General**: Configure workspace settings
- **API Keys**: Manage your Preto API keys
- **Team**: Invite team members (Admin/Viewer roles)
- **Billing**: View plans and upgrade
- **Privacy**: Control data logging and retention

### 6. Invite Your Team

1. Go to Settings → Team
2. Click "Invite Member"
3. Enter email and select role:
   - **Viewer**: Read-only access
   - **Admin**: Can manage alerts and team
   - **Owner**: Full access including billing
4. Send invitation

### 7. Integration Examples

#### Python
```python
from openai import OpenAI

client = OpenAI(
    base_url="https://proxy.preto.ai/v1/openai",
    api_key="YOUR_OPENAI_KEY",
    default_headers={
        "X-Preto-Key": "YOUR_PRETO_KEY",
        "X-Preto-Feature": "chat",
        "X-Preto-Environment": "production"
    }
)
```

#### Node.js
```javascript
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://proxy.preto.ai/v1/openai',
  apiKey: 'YOUR_OPENAI_KEY',
  defaultHeaders: {
    'X-Preto-Key': 'YOUR_PRETO_KEY',
    'X-Preto-Feature': 'chat',
    'X-Preto-Environment': 'production'
  }
});
```

### 8. Understanding the Mock Data

The application comes with centralized mock data to help you explore:

- **Mock Authentication**: JWT tokens stored in localStorage (24h expiry)
- **Mock Requests**: 8 sample requests with realistic timestamps
- **3 Models**: GPT-4, GPT-3.5 Turbo, GPT-4 Turbo
- **4 Features**: chat-completion, summarization, code-generation, translation
- **3 Environments**: production, staging, development
- **3 Recommendations**: Model downgrade, caching, prompt optimization
- **2 Alerts**: Daily limit, error rate
- **API Simulation**: Network delays simulated for realistic UX

### 9. Tips for Success

✨ **Use Feature Tags**: Add `X-Preto-Feature` headers to track costs by feature
👥 **Track Users**: Use `X-Preto-User-Id` to see per-user costs
🔔 **Set Alerts**: Configure budget alerts to avoid surprises
📊 **Review Weekly**: Check recommendations every week
💰 **Start Small**: Implement one recommendation at a time
📈 **Monitor Impact**: Track savings after each optimization

### 10. Common Tasks

#### View Today's Spending
1. Go to Dashboard
2. Select "Today" in the date picker
3. View KPI cards and charts

#### Find Expensive Requests
1. Go to Request Logs
2. Sort by Cost (descending)
3. Click to view details

#### Export Usage Data
1. Go to Usage Explorer
2. Select your filters
3. Click "Export CSV"

#### Change Your Role
Only the Owner can change roles:
1. Go to Settings → Team
2. Find the user
3. Select new role from dropdown

#### Delete Your Workspace
⚠️ This is permanent!
1. Go to Settings → Privacy
2. Scroll to "Danger Zone"
3. Click "Delete Workspace"
4. Confirm deletion

### 11. Troubleshooting

**Can't log in?**
- Try the demo account: demo@preto.ai / demo123
- Or create a new account with any email/password
- Sessions persist for 24 hours in localStorage

**No data showing?**
- Mock data is automatically loaded
- Check browser console for errors
- Try refreshing the page
- Clear localStorage and log in again

**Charts not loading?**
- Check browser console for errors
- Ensure you're logged in

**Can't invite team members?**
- Only Admins and Owners can invite
- Check your role in Settings → Team

### 12. Next Steps

1. ✅ Create your account
2. ✅ Complete onboarding
3. ✅ Explore the dashboard
4. ✅ Review recommendations
5. ✅ Set up alerts
6. ✅ Invite your team
7. ✅ Integrate with your app
8. ✅ Monitor and optimize!

## Need Help?

- 📧 Email: support@preto.ai
- 📚 Documentation: See README.md
- 🐛 Issues: Check browser console

## What's Next?

- Implement your first recommendation
- Set up Slack notifications
- Export your first report
- Upgrade to Pro for more features

---

**Welcome to Preto.ai!** 🎉

Start cutting your AI costs today without cutting your features.
