import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

/**
 * Verify authentication for API routes
 * Returns a consistent response format for auth checks
 */
export async function verifyAuth() {
  const { user, error: authError } = await getCurrentUser();
  
  if (authError || !user) {
    return {
      success: false,
      user: null,
      response: NextResponse.json(
        { error: 'Authentication required: ' + (authError || 'No user found') },
        { status: 401 }
      )
    };
  }

  return {
    success: true,
    user,
    response: null
  };
}

/**
 * Middleware wrapper for API routes that require authentication
 * Usage:
 * 
 * export async function POST(request: NextRequest) {
 *   const auth = await verifyAuth();
 *   if (!auth.success) return auth.response;
 *   
 *   const user = auth.user;
 *   // ... rest of API logic
 * }
 */
export async function withAuth<T>(
  handler: (request: NextRequest, user: any, ...args: T[]) => Promise<NextResponse>,
  request: NextRequest,
  ...args: T[]
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if (!auth.success) return auth.response!;
  
  return handler(request, auth.user, ...args);
}

/**
 * Check if user has required security level
 */
export function checkSecurityLevel(user: any, requiredLevel: 'basic' | 'verified' | 'admin'): boolean {
  const levels = { basic: 0, verified: 1, admin: 2 };
  const userLevel = levels[user.security_level as keyof typeof levels] || 0;
  const required = levels[requiredLevel];
  
  return userLevel >= required;
}

/**
 * API route wrapper that includes auth and security level checks
 */
export async function withAuthAndSecurity<T>(
  handler: (request: NextRequest, user: any, ...args: T[]) => Promise<NextResponse>,
  request: NextRequest,
  requiredLevel: 'basic' | 'verified' | 'admin' = 'basic',
  ...args: T[]
): Promise<NextResponse> {
  const auth = await verifyAuth();
  if (!auth.success) return auth.response!;
  
  if (!checkSecurityLevel(auth.user, requiredLevel)) {
    return NextResponse.json(
      { error: `Insufficient privileges. Required: ${requiredLevel}` },
      { status: 403 }
    );
  }
  
  return handler(request, auth.user, ...args);
}
