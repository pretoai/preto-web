# Environment & Dev Scripts Setup - Summary

## ✅ Changes Completed

### 1. Updated `package.json` Scripts

**Before:**
```json
"scripts": {
  "dev": "echo 'Do not use this command, only use lint to check'",
  "build": "echo 'Do not use this command, only use lint to check'",
  "lint": "tsgo -p tsconfig.check.json; biome lint --only=correctness/noUndeclaredDependencies; ast-grep scan"
}
```

**After:**
```json
"scripts": {
  "dev": "vite --config vite.config.ts --mode development --port 5173",
  "dev:local": "vite --config vite.config.ts --mode local --port 5173",
  "dev:prod": "vite --config vite.config.ts --mode production --port 5173",
  "build": "vite build --config vite.config.ts",
  "build:dev": "vite build --config vite.config.ts --mode development",
  "preview": "vite preview --port 4173",
  "serve": "vite preview --port 4173",
  "lint": "tsgo -p tsconfig.check.json; biome lint --only=correctness/noUndeclaredDependencies; ast-grep scan"
}
```

### 2. Created Environment Files

#### `.env.example` ✅
Template file with all available environment variables (committed to git)

#### `.env.development` ✅
Development environment configuration:
```env
VITE_APP_ID=app-9fjmrj3iqsch
VITE_USE_MOCK_DATA=true
VITE_LOG_LEVEL=debug
VITE_ENABLE_ANALYTICS=false
```

#### `.env.local.example` ✅
Template for local development (committed to git)

Users can copy this to `.env.local` for their local overrides:
```bash
cp .env.local.example .env.local
```

### 3. Created `.gitignore` ✅

Ensures sensitive files are not committed:
- `.env.local` - Local environment overrides
- `.env.*.local` - Any local environment files
- `node_modules/` - Dependencies
- `dist/` - Build output
- `.vite/` - Vite cache

### 4. Created `DEV_GUIDE.md` ✅

Comprehensive development guide covering:
- Quick start instructions
- All available scripts
- Environment setup
- Build process
- Development workflow
- Troubleshooting guide
- Package manager usage

## 📋 Available Scripts

### Development Commands

| Command | Description | Port | Uses Env File |
|---------|-------------|------|---------------|
| `npm run dev` | Standard development | 5173 | `.env.development` |
| `npm run dev:local` | Local development | 5173 | `.env.local` |
| `npm run dev:prod` | Dev with prod mode | 5173 | `.env.production` |

### Build Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Production build |
| `npm run build:dev` | Development build |
| `npm run preview` | Preview build (port 4173) |
| `npm run serve` | Alias for preview |

### Code Quality

| Command | Description |
|---------|-------------|
| `npm run lint` | TypeScript + Biome + AST-grep checks |

## 🚀 Quick Start Guide

### 1. First Time Setup
```bash
# Install dependencies
npm install

# Optional: Create local env file
cp .env.local.example .env.local
```

### 2. Start Development Server
```bash
# Standard development mode
npm run dev
```

The app will be available at: **http://localhost:5173**

### 3. Login with Test Account
- Navigate to: `http://localhost:5173/login`
- Email: `demo@preto.ai`
- Password: `demo123`

## 🔧 Environment Variables Guide

### Current Environment Variables

All variables must be prefixed with `VITE_` to be accessible in the app:

```env
# Application ID (Required)
VITE_APP_ID=app-9fjmrj3iqsch

# Mock Data Toggle
VITE_USE_MOCK_DATA=true

# Backend API (for future integration)
VITE_API_URL=http://localhost:3000/api

# Development Settings
VITE_LOG_LEVEL=debug
VITE_ENABLE_ANALYTICS=false
```

### Environment File Priority

Vite loads environment files in this order (later ones override earlier):

1. `.env` - Shared across all modes
2. `.env.local` - Local overrides (gitignored)
3. `.env.[mode]` - Mode-specific (e.g., `.env.development`)
4. `.env.[mode].local` - Mode-specific local overrides (gitignored)

### Creating Local Environment

```bash
# Copy the template
cp .env.local.example .env.local

# Edit with your settings
nano .env.local

# Run with local settings
npm run dev:local
```

## 📁 File Structure

```
preto-web/
├── .env.example              # Template with all variables
├── .env.development          # Development configuration
├── .env.local.example        # Template for local settings
├── .env.local               # Your local overrides (gitignored)
├── .gitignore               # Git ignore rules
├── package.json             # Updated with new scripts
├── vite.config.ts           # Vite configuration
├── DEV_GUIDE.md             # Comprehensive dev guide
└── ENV_SETUP_SUMMARY.md     # This file
```

## 🎯 Common Workflows

### Standard Development
```bash
npm run dev
# Uses .env.development
# Runs on http://localhost:5173
```

### Local Development with Custom Settings
```bash
cp .env.local.example .env.local
# Edit .env.local with your settings
npm run dev:local
```

### Build and Preview Production
```bash
npm run build
npm run preview
# Preview at http://localhost:4173
```

### Check Code Quality
```bash
npm run lint
```

## 🔍 Testing the Setup

### Verify Scripts Work
```bash
# Test dev server (Ctrl+C to stop)
npm run dev

# Test build
npm run build

# Test lint
npm run lint
```

### Verify Environment Loading
```bash
# Start dev server
npm run dev

# In browser console, check:
console.log(import.meta.env.VITE_APP_ID)
// Should output: app-9fjmrj3iqsch

console.log(import.meta.env.VITE_USE_MOCK_DATA)
// Should output: true
```

## 💡 Pro Tips

### Tip 1: Use Local Env for Backend Testing
```bash
# .env.local
VITE_API_URL=http://localhost:3000/api
VITE_USE_MOCK_DATA=false
```

### Tip 2: Debug Mode
```bash
# .env.local
VITE_LOG_LEVEL=debug
```

### Tip 3: Custom Port
```bash
# Run on different port
npm run dev -- --port 5174
```

### Tip 4: Open Browser Automatically
```bash
# Add to package.json scripts:
"dev:open": "vite --config vite.config.ts --mode development --port 5173 --open"
```

## 🐛 Troubleshooting

### Issue: Port 5173 Already in Use
```bash
# Kill the process
lsof -ti:5173 | xargs kill -9

# Or use different port
npm run dev -- --port 5174
```

### Issue: Environment Variables Not Loading
1. Check variable name starts with `VITE_`
2. Restart dev server after changing .env files
3. Check file is in the right location (preto-web/.env.*)

### Issue: Module Not Found
```bash
# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

## 📚 Related Documentation

- `DEV_GUIDE.md` - Detailed development guide
- `SUPABASE_REMOVAL_SUMMARY.md` - Recent Supabase removal changes
- `README.md` - Project overview
- `QUICKSTART.md` - Feature walkthrough
- `DEMO_CREDENTIALS.md` - Test account credentials

## ✅ Verification Checklist

- [x] Package.json scripts updated
- [x] .env.example created
- [x] .env.development created
- [x] .env.local.example created
- [x] .gitignore created
- [x] DEV_GUIDE.md created
- [x] ENV_SETUP_SUMMARY.md created

## 🎉 Setup Complete!

You can now run:
```bash
npm run dev
```

And access the app at: **http://localhost:5173**

Login with: `demo@preto.ai` / `demo123`
