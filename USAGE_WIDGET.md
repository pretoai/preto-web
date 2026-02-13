# Usage Widget Feature

## Overview
Added a beautiful usage widget to the sidebar that displays API request usage, remaining quota, and provides quick access to upgrade the plan.

## Widget Location
- **Position**: In the sidebar, between the navigation menu and user section
- **Visibility**: Always visible on desktop and mobile (in hamburger menu)
- **Spacing**: Proper padding (px-4 pb-4) for visual separation

## Widget Features

### Visual Design
- **Gradient Background**: Purple gradient (from-brand-primary to-brand-primary-hover)
- **Rounded Corners**: Smooth rounded-lg for modern appearance
- **White Text**: High contrast text on colored background
- **Badge**: "Free Plan" badge with semi-transparent white background

### Data Display
1. **Header Section**
   - Label: "API Requests"
   - Plan Badge: Shows current plan (e.g., "Free Plan")

2. **Usage Numbers**
   - Large bold number: Requests used (e.g., 7,123)
   - Small number: Total limit (e.g., / 10,000)
   - Formatted with commas for readability

3. **Progress Bar**
   - Visual representation of usage
   - White bar on semi-transparent background
   - Smooth animation (transition-all duration-500)
   - Width dynamically calculated based on percentage

4. **Usage Details**
   - Left: Remaining requests (e.g., "2,877 remaining")
   - Right: Percentage used (e.g., "71% used")
   - Small text with opacity for subtle appearance

5. **Call-to-Action**
   - "Upgrade Plan" button
   - Semi-transparent white background
   - Navigates to /settings/billing
   - Full width for easy clicking

## Dynamic Data

### Mock Data Generation
```typescript
const getUsageData = () => {
  // Generate consistent mock data based on user
  const seed = profile?.email ? String(profile.email).length : 5;
  const used = 7000 + (seed * 123);
  const limit = 10000;
  const remaining = limit - used;
  const percentage = Math.round((used / limit) * 100);
  
  return {
    used,
    limit,
    remaining,
    percentage,
    plan: 'Free Plan'
  };
};
```

### Data Characteristics
- **Consistent**: Same user always sees same numbers
- **Realistic**: Based on email length for variation
- **Formatted**: Numbers use toLocaleString() for commas
- **Calculated**: Percentage and remaining auto-calculated

## User Experience

### Benefits
1. **Always Visible**: Users can check usage without navigating away
2. **Quick Access**: One-click upgrade from any page
3. **Visual Feedback**: Progress bar provides instant understanding
4. **Clear Information**: All key metrics in one compact widget

### Interactions
- **Hover**: Button shows hover state (bg-white/20)
- **Click**: Navigates to billing settings
- **Responsive**: Works on all screen sizes
- **Accessible**: Proper contrast and readable text

## Technical Implementation

### Component Structure
```
Sidebar
├── Logo
├── Navigation (flex-1, scrollable)
├── Usage Widget ← NEW
├── User Section
└── Footer
```

### Styling Classes
- Container: `px-4 pb-4`
- Card: `bg-gradient-to-br from-brand-primary to-brand-primary-hover rounded-lg p-4 text-white`
- Progress bar: `w-full bg-white/20 rounded-full h-2`
- Progress fill: `bg-white h-full rounded-full transition-all duration-500`
- Button: `bg-white/10 hover:bg-white/20 text-white border-white/20`

### State Management
- No additional state needed
- Uses existing profile from AuthContext
- Calculates data on each render (lightweight)

## Future Enhancements

### Potential Improvements
1. **Real API Integration**: Fetch actual usage from backend
2. **Real-time Updates**: WebSocket for live usage tracking
3. **Warning States**: Color changes when approaching limit (yellow/red)
4. **Multiple Plans**: Show different limits for Pro/Enterprise
5. **Historical Data**: Tooltip showing usage trends
6. **Refresh Button**: Manual refresh option
7. **Time Period**: Toggle between daily/monthly usage
8. **Cost Display**: Show estimated cost alongside requests

### Warning Thresholds
- **Green**: 0-70% used
- **Yellow**: 71-90% used (could add warning badge)
- **Red**: 91-100% used (could add urgent badge)

## Example Variations

### Different Users
- demo@preto.ai (13 chars): 7,000 + (13 × 123) = 8,599 used
- test@company.com (16 chars): 7,000 + (16 × 123) = 8,968 used
- user@startup.io (15 chars): 7,000 + (15 × 123) = 8,845 used

### Different Plans (Future)
```typescript
// Free Plan
{ used: 8,234, limit: 10,000, plan: 'Free Plan' }

// Pro Plan
{ used: 45,678, limit: 100,000, plan: 'Pro Plan' }

// Enterprise Plan
{ used: 234,567, limit: 1,000,000, plan: 'Enterprise' }
```

## Testing

### Test Scenarios
1. ✅ Widget displays correctly in sidebar
2. ✅ Progress bar width matches percentage
3. ✅ Numbers are formatted with commas
4. ✅ Button navigates to billing page
5. ✅ Widget appears in mobile menu
6. ✅ Gradient renders correctly
7. ✅ Text is readable (white on purple)

### Browser Compatibility
- ✅ Chrome/Edge: Full support
- ✅ Firefox: Full support
- ✅ Safari: Full support
- ✅ Mobile browsers: Full support

## Accessibility

### Features
- **Color Contrast**: White text on purple background (WCAG AA compliant)
- **Font Sizes**: Readable sizes (text-xs to text-2xl)
- **Interactive Elements**: Button has proper hover/focus states
- **Semantic HTML**: Proper structure with divs and buttons

### Improvements Needed
- Add aria-label to progress bar
- Add aria-live for usage updates
- Add keyboard navigation support

## Performance

### Optimization
- **Lightweight**: No heavy calculations
- **No API Calls**: Uses mock data
- **Fast Rendering**: Simple DOM structure
- **Smooth Animations**: CSS transitions only

### Bundle Impact
- No additional dependencies
- Uses existing components (Badge, Button)
- Minimal CSS (Tailwind classes)
