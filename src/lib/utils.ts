import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a date string or Date object for display
 * Uses consistent UTC formatting to prevent hydration mismatches
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'No date'
  
  try {
    const d = typeof date === 'string' ? new Date(date) : date
    
    // Check if date is valid
    if (isNaN(d.getTime())) {
      return 'Invalid date'
    }
    
    // Use UTC to ensure consistent server/client rendering
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC' // Force UTC to prevent hydration issues
    })
  } catch (error) {
    console.error('Date formatting error:', error)
    return 'Invalid date'
  }
}

/**
 * Format a date for relative display (e.g., "2 hours ago")
 */
export function formatRelativeDate(date: string | Date): string {
  try {
    const d = typeof date === 'string' ? new Date(date) : date
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000)
    
    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
    
    return formatDate(d)
  } catch {
    return 'Invalid date'
  }
}