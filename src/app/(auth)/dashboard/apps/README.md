# Apps Dashboard Page

This directory contains the complete apps dashboard implementation for the Base App Store.

## Overview

The apps dashboard allows users to:
- View all their previously generated apps
- See app status (generating, completed, failed)
- Preview completed apps in a modal
- Refresh status of generating apps
- Retry failed apps
- Navigate to external app URLs

## Structure

```
src/app/(auth)/dashboard/apps/
├── page.tsx                 # Main page component
├── actions.ts              # Server actions for data fetching
├── components/
│   ├── index.ts            # Component exports
│   ├── apps-list.tsx       # Main apps list with state management
│   ├── app-card.tsx        # Individual app card component
│   ├── app-preview-modal.tsx # Modal for app preview
│   ├── empty-state.tsx     # Empty state when no apps exist
│   └── apps-loading.tsx    # Loading skeleton components
└── README.md               # This file
```

## Components

### `page.tsx`
- Main page component with authentication check
- Fetches user apps and passes to AppsList
- Handles loading states with Suspense

### `actions.ts`  
- `getUserApps()`: Fetches user's apps with category relations
- `refreshAppStatus()`: Updates single app status from database

### `AppsList`
- Client component managing apps display and preview modal
- Handles app refresh functionality
- Manages preview modal state

### `AppCard`
- Displays individual app information
- Shows app type, status, platforms, creation date
- Handles different states (generating, completed, failed)
- Provides action buttons (Preview, Check Status, Retry)

### `AppPreviewModal`
- Full-screen modal for app preview
- Displays app in iframe with metadata
- Shows original prompt, platforms, creation date
- External link button for opening in new tab

### `EmptyState`
- Clean empty state for users with no apps
- Call-to-action buttons to create first app

### `AppsLoading`
- Skeleton loading states for app cards
- Shows realistic loading placeholders

## Features

### App Status Handling
- **Generating**: Shows "Check Status" button with refresh capability
- **Completed**: Shows "Preview" button and external link
- **Failed**: Shows "Retry" button linking to create page with pre-filled data

### Preview System
- Modal overlay with iframe display
- App metadata display (prompt, platforms, dates)
- External link for opening in new tab
- Proper iframe sandboxing for security

### Responsive Design
- Grid layout adapts to screen size
- Mobile-friendly cards and modals
- Proper touch interactions

## Database Schema

The page expects apps with this structure:
```typescript
interface App {
  id: string;
  user_id: string;
  status: 'generating' | 'completed' | 'failed';
  demo_url?: string;
  app_type: 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao';
  selected_platforms: string[];
  user_prompt: string;
  created_at: string;
  categories?: { name: string; icon: string };
}
```

## Usage

The page is automatically routed at `/dashboard/apps` and requires authentication. Users can:

1. **View Apps**: See all their generated apps in a responsive grid
2. **Preview Apps**: Click "Preview" on completed apps to see them in a modal
3. **Check Status**: Refresh generating apps to check for completion
4. **Retry Failed**: Click "Retry" on failed apps to restart generation
5. **External Access**: Open apps in new tabs via external link buttons

## Dependencies

- Next.js 15 with App Router
- React 19 with hooks (useState, useTransition)
- TailwindCSS for styling
- Lucide React for icons
- date-fns for date formatting
- Supabase for database operations
- Radix UI components (Dialog, Card, Badge, Button)

## Security

- Server-side authentication checks
- Iframe sandboxing for app previews
- Proper CORS handling for external URLs
- User data isolation (only shows user's own apps)
