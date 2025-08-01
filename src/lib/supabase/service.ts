import { createClient } from '@supabase/supabase-js'

/**
 * Service role client for admin operations
 * Use only in server-side contexts for privileged operations
 * This bypasses RLS policies - use with extreme caution
 */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}

/**
 * Service role client with user context
 * Impersonates a user for operations that need elevated privileges
 * but should maintain user context for audit trails
 */
export function createServiceClientWithUser(userId: string) {
  const client = createServiceClient()
  
  // Set the user context for audit purposes
  client.auth.admin.getUserById(userId).then(({ data: { user } }) => {
    if (user) {
      // Note: This doesn't actually impersonate the user,
      // but provides user context for operations
      console.log(`Service operation for user: ${user.id}`)
    }
  })
  
  return client
}
