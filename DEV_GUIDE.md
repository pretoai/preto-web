# Development Guide - Preto.ai

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
# Default development mode (uses .env.development)
npm run dev

# Or with local environment (uses .env.local)
npm run dev:local
```

The app will be available at: **http://localhost:5173**

## 📜 Available Scripts

### Development

| Command | Description | Port | Env File |
|---------|-------------|------|----------|
| `npm run dev` | Standard development mode | 5173 | `.env.development` |
| `npm run dev:local` | Local dev with custom settings | 5173 | `.env.local` |
| `npm run dev:prod` | Dev server with production mode | 5173 | `.env.production` |

### Production

| Command | Description |
|---------|-------------|
| `npm run build` | Build for production |
| `npm run build:dev` | Build with development mode |
| `npm run preview` | Preview production build (port 4173) |
| `npm run serve` | Alias for preview |

### Code Quality

| Command | Description |
|---------|-------------|
| `npm run lint` | Run TypeScript check, Biome linter, and AST-grep |

## 🔧 Environment Setup

### Environment Files

The project supports multiple environment configurations:

- **`.env.example`** - Template with all available variables (committed to git)
- **`.env.development`** - Development settings (committed to git)
- **`.env.local`** - Local overrides (gitignored, create from `.env.local.example`)
- **`.env.local.example`** - Template for local settings (committed to git)

### Creating Your Local Environment

1. Copy the example file:
   ```bash
   cp .env.local.example .env.local
   ```

2. Edit `.env.local` with your settings:
   ```bash
   # .env.local
   VITE_APP_ID=app-9fjmrj3iqsch
   VITE_USE_MOCK_DATA=true
   VITE_LOG_LEVEL=debug
   ```

3. Run with local settings:
   ```bash
   npm run dev:local
   ```

### Environment Variables

#### Application Settings
```bash
# Required - Miaoda App ID
VITE_APP_ID=app-9fjmrj3iqsch
```

#### API Configuration (Future Backend)
```bash
# Backend API endpoint (when ready)
VITE_API_URL=http://localhost:3000/api

# Toggle mock data vs real backend
VITE_USE_MOCK_DATA=true
```

#### Development Settings
```bash
# Logging level (debug, info, warn, error)
VITE_LOG_LEVEL=debug

# Feature flags
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_SENTRY=false
```

## 🏗️ Build Process

### Development Build
```bash
npm run build:dev
```
- Source maps included
- Development optimizations
- Faster build time

### Production Build
```bash
npm run build
```
- Minified and optimized
- Tree-shaking enabled
- Production-ready

### Preview Production Build
```bash
# Build first
npm run build

# Then preview
npm run preview
```
Access at: **http://localhost:4173**

## 🔍 Vite Configuration

The project uses two Vite configurations:

### `vite.config.ts` (Standard)
- Basic React + TypeScript setup
- SVG support via `vite-plugin-svgr`
- Path aliases (`@/` → `src/`)
- Used by: `dev`, `dev:local`, `build`

### `vite.config.dev.ts` (Miaoda Platform)
- Extended config for Miaoda platform development
- Hot Module Replacement (HMR) controls
- Monitoring and error tracking
- Custom middleware for HMR toggle

## 🎯 Development Workflow

### Typical Development Flow

1. **Start the dev server:**
   ```bash
   npm run dev
   ```

2. **Make changes to code**
   - Changes auto-reload via HMR
   - Check browser console for errors

3. **Check code quality:**
   ```bash
   npm run lint
   ```

4. **Build for testing:**
   ```bash
   npm run build
   npm run preview
   ```

### Working with Mock Data

The app currently uses mock authentication and data (no backend required):

- **Mock Auth Service:** `/src/services/auth.ts`
- **Mock Data Service:** `/src/services/mockData.ts`
- **API Abstraction:** `/src/services/api.ts`

Test accounts:
- `demo@preto.ai` / `demo123`
- `admin@test.com` / `admin123`

### Switching to Real Backend

When your backend is ready:

1. **Set environment variables:**
   ```bash
   # .env.local
   VITE_API_URL=http://localhost:3000/api
   VITE_USE_MOCK_DATA=false
   ```

2. **Update API service:**
   Edit `/src/services/api.ts` to use real HTTP client instead of MockDataService

3. **Test the integration:**
   ```bash
   npm run dev:local
   ```

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Error: Port 5173 is already in use

# Solution 1: Kill the process
lsof -ti:5173 | xargs kill -9

# Solution 2: Use different port
npm run dev -- --port 5174
```

### Module Not Found
```bash
# Error: Cannot find module '@/...'

# Solution: Restart dev server
npm run dev
```

### Build Errors
```bash
# Clear cache and rebuild
rm -rf node_modules/.vite
npm run build
```

### Environment Variables Not Loading
```bash
# Check file naming
ls -la .env*

# Ensure variables start with VITE_
# ✅ VITE_API_URL=...
# ❌ API_URL=...

# Restart dev server after changes
```

## 📦 Package Manager

This project uses **npm** for package management.

### Common commands:
```bash
# Install dependencies
npm install

# Add a package
npm install <package-name>

# Add dev dependency
npm install --save-dev <package-name>

# Remove a package
npm uninstall <package-name>

# Update dependencies
npm update

# Check for outdated packages
npm outdated
```

## 🔒 Security Notes

- **Never commit `.env.local`** - Contains sensitive local settings
- **Never commit API keys or secrets** - Use environment variables
- **Mock authentication** - Current setup uses localStorage (dev only)
- **Production auth** - Will require real JWT backend

## 📚 Additional Resources

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [npm Documentation](https://docs.npmjs.com/)

## 🎉 Happy Coding!

For questions or issues:
- Check `SUPABASE_REMOVAL_SUMMARY.md` for recent changes
- Review `README.md` for project overview
- See `QUICKSTART.md` for feature walkthrough
