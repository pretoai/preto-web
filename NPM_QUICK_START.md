# NPM Quick Start Guide

## 🚀 Getting Started with npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

Access the app at: **http://localhost:5173**

### 3. Login
- Email: `demo@preto.ai`
- Password: `demo123`

## 📜 All Available Commands

### Development
```bash
npm run dev          # Development server (port 5173)
npm run dev:local    # Local development with .env.local
npm run dev:prod     # Dev server with production mode
```

### Production
```bash
npm run build        # Build for production
npm run build:dev    # Build with development mode
npm run preview      # Preview production build (port 4173)
npm run serve        # Alias for preview
```

### Code Quality
```bash
npm run lint         # Run TypeScript + Biome + AST-grep checks
```

## 🔧 Environment Setup

### Create Local Environment File
```bash
# Copy the template
cp .env.local.example .env.local

# Edit with your settings (optional)
nano .env.local

# Run with local settings
npm run dev:local
```

### Environment Variables
All environment variables must be prefixed with `VITE_`:

```env
VITE_APP_ID=app-9fjmrj3iqsch
VITE_USE_MOCK_DATA=true
VITE_LOG_LEVEL=debug
VITE_ENABLE_ANALYTICS=false
```

## 🎯 Common Workflows

### Standard Development
```bash
# Install dependencies (first time only)
npm install

# Start dev server
npm run dev

# Open browser to http://localhost:5173
```

### Build and Test Production
```bash
# Build the app
npm run build

# Preview the build
npm run preview

# Open browser to http://localhost:4173
```

### Add New Package
```bash
# Regular dependency
npm install <package-name>

# Dev dependency
npm install --save-dev <package-name>
```

### Remove Package
```bash
npm uninstall <package-name>
```

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Kill process using port 5173
lsof -ti:5173 | xargs kill -9

# Or use different port
npm run dev -- --port 5174
```

### Clear Cache
```bash
# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Vite cache
rm -rf node_modules/.vite
```

### Module Not Found
```bash
# Restart dev server
# Press Ctrl+C to stop, then:
npm run dev
```

## 📚 More Information

For detailed documentation, see:
- `DEV_GUIDE.md` - Comprehensive development guide
- `ENV_SETUP_SUMMARY.md` - Environment setup details
- `README.md` - Project overview

## ✨ Quick Tips

1. **Use `.env.local` for personal settings** - It's gitignored
2. **Run `npm run lint` before committing** - Catch errors early
3. **Test builds locally** - Run `npm run build` to ensure production works
4. **Check console for errors** - Browser DevTools console shows runtime errors

## 🎉 You're Ready!

Start coding:
```bash
npm run dev
```

Happy coding! 🚀
