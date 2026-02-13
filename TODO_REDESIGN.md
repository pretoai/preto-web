# Task: Redesign Preto.ai with Stripe-Inspired UX Specification

## Overview
Complete redesign of Preto.ai to match the detailed UX specification with Stripe-inspired design system.

## Plan

- [x] Step 1: Design System Foundation (COMPLETED)
  - [x] Update index.css with new color tokens (Stripe-inspired)
  - [x] Update tailwind.config.js with semantic tokens
  - [x] Verify typography scale and spacing

- [x] Step 2: Fix P0 Critical Issues (COMPLETED)
  - [x] Fix workspace "Loading..." bug - now loads actual workspace name
  - [x] Fix "User" label - now shows actual username
  - [x] Fix Settings > General loading state - now shows skeleton loader
  - [x] Add workspace to AuthContext
  - [x] Create reusable Skeleton and EmptyState components

- [x] Step 3: Fix Global Navigation Issues (COMPLETED)
  - [x] Fix sidebar active state color (use brand-primary-light #E8E6FF)
  - [x] Add divider between main nav and Settings/Docs
  - [x] Improve role badge styling
  - [x] Update sidebar colors to use new design system
  - [x] Fix active state left border indicator (absolute positioned element)

- [x] Step 4: Fix Dashboard (COMPLETED)
  - [x] Add missing "Cost by Feature" card
  - [x] Reorganize layout: Full-width Spend Over Time, then Model + Feature side-by-side
  - [x] Improve KPI card styling with icon backgrounds
  - [x] Replace spinners with proper skeleton loaders
  - [x] Add contextual empty states with helpful messages
  - [x] Update all colors to use new design system
  - [x] Fix severity badge colors (solid red/amber/blue)
  - [x] Change date picker default to "This Month"

- [x] Step 5: Fix Settings Page Tabs (COMPLETED)
  - [x] Left-align tabs instead of full-width stretch
  - [x] Update tab styling to use gray-100 background
  - [x] Update text colors to use new design system

- [x] Step 6: Fix Usage Explorer (COMPLETED)
  - [x] Narrow search bar and improve filter layout
  - [x] Add Status filter to default visible filters
  - [x] Replace broken empty chart with EmptyState component
  - [x] Add proper table empty state message
  - [x] Update tab styling with bottom border indicator
  - [x] Add Tag icon to By Feature empty state
  - [x] Add User icon to By User empty state
  - [x] Change code blocks to dark theme (gray-900 bg, gray-100 text)
  - [x] Update "View Integration Guide" to ghost button style
  - [x] Update all colors to use new design system

- [x] Step 7: Fix Recommendations Page (COMPLETED)
  - [x] Fix severity circles to use solid colors (bg-danger, bg-warning, bg-info) with white numbers
  - [x] Change filter default from "Medium Impact" to "All Impact Levels"
  - [x] Add tabs for Active/Implemented/Dismissed recommendations
  - [x] Replace spinner with skeleton loaders mimicking recommendation cards
  - [x] Add progress bar empty state for <100 requests
  - [x] Add success empty state for 100+ requests with no opportunities
  - [x] Update all colors to use new design system

- [x] Step 8: Fix Request Logs Page (COMPLETED)
  - [x] Update search placeholder to "Search by prompt content, request ID, user ID..."
  - [x] Add date range picker (7d/30d/90d)
  - [x] Replace spinner with skeleton table rows
  - [x] Add proper empty state with setup CTA
  - [x] Update all colors to use new design system
  - [x] Fix badge colors (success for 200, danger for errors)

- [x] Step 9: Fix Alerts Page (COMPLETED)
  - [x] Update tab styling to left-aligned with gray-100 background
  - [x] Replace spinner with skeleton alert cards
  - [x] Add positive empty state with CheckCircle icon and "No active alerts — You're all good!"
  - [x] Update Create Alert Rule button to use brand-primary color
  - [x] Update all colors to use new design system
  - [x] Fix severity badge to use solid danger color

- [x] Step 10: Fix Settings Privacy Page (COMPLETED)
  - [x] Make "Save Changes" button disabled until settings change
  - [x] Add state tracking for initial vs current promptLogging value
  - [x] Improve ON/OFF explanation blocks with conditional styling
  - [x] Active state (ON) gets green-tinted background (bg-success-light border-success)
  - [x] Inactive state gets muted gray background
  - [x] Reduce description text size to text-xs for better readability
  - [x] Wrap description in max-w-2xl container
  - [x] Make Data Retention info bar more prominent with left border (border-l-4 border-warning)
  - [x] Use warning-light background for better visibility
  - [x] Add async export behavior with "Preparing export..." state
  - [x] Add Loader2 spinner icon during export
  - [x] Update all colors to use new design system

## Notes

All major pages have been updated with:
- Stripe-inspired design system (indigo-violet #635BFF primary color)
- Proper skeleton loaders instead of spinners
- Contextual empty states with helpful messages and icons
- Consistent color usage (gray-900, gray-600, gray-200, brand-primary, success, danger, warning, info)
- Left-aligned tabs with proper styling
- Solid severity badges (danger/warning/info with white text)
- Improved UX with progress bars, action buttons, and clear messaging
- Disabled state management for form buttons
- Conditional styling for active/inactive states
- Prominent info bars with left borders for important messages
- Async operation feedback with loading states
  - [ ] Update Button component (5 variants: Primary, Secondary, Ghost, Danger, Success)
  - [ ] Update Input component with new styling
  - [ ] Update Card component
  - [ ] Update Badge component (5 types with dots)
  - [ ] Update Table component
  - [ ] Create Toast notification system
  - [ ] Create Skeleton loader components

- [ ] Step 3: Auth Pages Redesign
  - [ ] Redesign SignUp page (split-panel layout)
  - [ ] Redesign LogIn page (split-panel layout)
  - [ ] Create ForgotPassword page

- [ ] Step 4: Onboarding Flow Redesign
  - [ ] Redesign Step 1: Connect Provider
  - [ ] Redesign Step 2: Verify Connection
  - [ ] Redesign Step 3: Tag Usage

- [ ] Step 5: Dashboard Redesign
  - [ ] Update KPI cards with new styling
  - [ ] Update Spend Over Time chart
  - [ ] Update Cost by Model donut chart
  - [ ] Update Cost by Feature bar chart
  - [ ] Update Recommendations summary
  - [ ] Update Recent Activity feed
  - [ ] Add Date Range Picker component

- [ ] Step 6: Usage Explorer Redesign
  - [ ] Update filter bar
  - [ ] Update analysis tabs
  - [ ] Update trend chart
  - [ ] Update breakdown table
  - [ ] Update empty states

- [ ] Step 7: Recommendations Redesign
  - [ ] Update Recommendations List page
  - [ ] Update Recommendation Detail page
  - [ ] Update recommendation cards

- [ ] Step 8: Request Logs Redesign
  - [ ] Update logs table
  - [ ] Update search and filters
  - [ ] Update Request Detail modal

- [ ] Step 9: Alerts Redesign
  - [ ] Update Alerts List page
  - [ ] Update Create Alert modal
  - [ ] Update Alert History

- [ ] Step 10: Settings Redesign
  - [ ] Update Settings layout with left nav
  - [ ] Update General Settings
  - [ ] Update API Keys page
  - [ ] Update Team Management
  - [ ] Update Billing page
  - [ ] Update Privacy Settings

- [ ] Step 11: Global Components
  - [ ] Create Notification Bell component
  - [ ] Create Plan Limit Banners
  - [ ] Update AppLayout with new styling
  - [ ] Update Sidebar with new styling

- [ ] Step 12: Validation & Testing
  - [ ] Run npm run lint
  - [ ] Fix all TypeScript errors
  - [ ] Test all user flows
  - [ ] Verify responsive design

## Key Design Changes

### Color System
- **Old**: Macaron pastels (coral, lavender, mint)
- **New**: Stripe-inspired (indigo-violet #635BFF, professional neutrals)

### Typography
- **Font**: Inter (was Inter)
- **Scale**: Updated to match spec (xs: 12px, sm: 13px, base: 14px, etc.)

### Components
- **Buttons**: 5 variants with specific use cases
- **Cards**: Subtle shadows, 8px radius
- **Badges**: Pill-shaped with colored dots
- **Tables**: Cleaner header styling

### Layout
- **Auth**: Split-panel (50/50) with brand panel on left
- **Dashboard**: Updated grid system
- **Settings**: Left nav instead of tabs

## Notes
- Database schema is already complete
- Focus on visual redesign and UX improvements
- Maintain existing functionality while updating appearance
- Follow accessibility guidelines from spec
