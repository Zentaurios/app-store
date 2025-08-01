import { createServiceRoleClient } from '@/lib/supabase-service'
import { getCurrentUser } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Quick endpoint to check app status by chat ID
 * Useful for debugging generation issues
 */
export async function GET(request: NextRequest) {
      try {
        const { user, error: authError } = await getCurrentUser()
    
    if (authError || !user) {
          return NextResponse.json(
            { error: 'Authentication required: ' + (authError || 'No user found') },
        { status: 401 }
      )
    }
    
    const url = new URL(request.url)
        const chatId = url.searchParams.get('chatId')
        
    if (!chatId) {
          return NextResponse.json(
            { error: 'chatId parameter is required' },
            { status: 400 }
    
      )
    }
    
    const supabase = createServiceRoleClient()
        
     // Look up the app by chat ID
     const { data: app, error: appError } = await supabase
       .from('apps')
       .select('*')
       .eq('v0_chat_id', chatId)
       .eq('creator_id', user.id)
       .single()
     
     if (appError || !app) {
       return NextResponse.json(
         { error: 'App not found or access denied' },
         { status: 404 }
       )
     }
     
      // Return full app details
     return NextResponse.json({
       success: true,
       app: {
         id: app.id,
         title: app.title,
         description: app.description,
         status: app.status,
         demo_url: app.demo_url,
         v0_chat_id: app.v0_chat_id,
         created_at: app.created_at,
         updated_at: app.updated_at,
         creator_id: app.creator_id,
         category_id: app.category_id,
         app_type: app.app_type,
         supported_platforms: app.supported_platforms,
         primary_platform: app.primary_platform
       },
       user: {
         id: user.id,
         wallet_address: user.wallet_address
       }
     })
     
   } catch (error) {
     console.error('App status check error:', error)
     return NextResponse.json({
       success: false,
       error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
     }, { status: 500 })
   }
 }
 
 // Show usage info
 export async function POST() {
   return NextResponse.json({
     endpoint: '/api/creator/check-app-status',
     usage: 'GET /api/creator/check-app-status?chatId=YOUR_CHAT_ID',
     description: 'Check the current status of an app by its V0 chat ID',
     example: '/api/creator/check-app-status?chatId=hlxqd6fnBaN'
   })
 }
