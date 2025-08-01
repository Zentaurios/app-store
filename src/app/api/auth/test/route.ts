import { NextRequest, NextResponse } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase-service';
import { getCurrentUser } from '@/lib/auth'; // Use your custom auth

export async function GET(request: NextRequest) {
  try {
    console.log('🔐 Testing custom authentication...');
    
    // Test your custom auth system
    const { user, profile, walletAddress, error: authError } = await getCurrentUser();
    
    if (authError || !user) {
      console.error('❌ Custom auth failed:', authError || 'No user');
      return NextResponse.json(
        { 
          error: 'Authentication failed', 
          details: authError || 'No user found',
          authSystem: 'custom JWT + wallet'
        },
        { status: 401 }
      );
    }
    
    console.log('✅ User authenticated via custom auth:', {
      id: user.id,
      wallet: user.wallet_address,
      securityLevel: user.security_level
    });
    
    // Test database connection (using service role to bypass RLS)
    const supabase = createServiceRoleClient();
    console.log('✅ Database client created (service role)');
    
    const { data: categories, error: dbError } = await supabase
      .from('categories')
      .select('id, name')
      .limit(5);
    
    if (dbError) {
      console.error('❌ Database error:', dbError);
      return NextResponse.json(
        { 
          user: { 
            id: user.id, 
            wallet_address: user.wallet_address,
            security_level: user.security_level
          },
          profile: profile ? { id: profile.id } : null,
          database: { error: dbError.message },
          success: false,
          authSystem: 'custom JWT + wallet'
        },
        { status: 200 }
      );
    }
    
    console.log('✅ Database connection successful');
    
    return NextResponse.json({
      user: { 
        id: user.id, 
        wallet_address: user.wallet_address,
        security_level: user.security_level
      },
      profile: profile ? {
        id: profile.id,
        username: profile.username || null,
        role: profile.role || null
      } : null,
      walletAddress,
      database: { categories: categories?.length || 0 },
      environment: {
        hasV0ApiKey: !!process.env.V0_API_KEY,
        hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasSupabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        hasWalletSecret: !!process.env.WALLET_HASH_SECRET,
      },
      authSystem: 'custom JWT + wallet',
      success: true
    });
    
  } catch (error) {
    console.error('💥 Unexpected error in auth test:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error instanceof Error ? error.message : 'Unknown error',
        authSystem: 'custom JWT + wallet'
      },
      { status: 500 }
    );
  }
}
