import { NextRequest, NextResponse } from 'next/server'
import { verifySiweSignature, createSiweMessage } from '@/lib/siwe/siwe-server'

/**
 * Generate SIWE message endpoint
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const address = searchParams.get('address')
    
    if (!address) {
      return NextResponse.json(
        { error: 'Address parameter required' },
        { status: 400 }
      )
    }

    // Validate address format
    if (!address.match(/^0x[a-fA-F0-9]{40}$/)) {
      return NextResponse.json(
        { error: 'Invalid address format' },
        { status: 400 }
      )
    }

    const domain = request.headers.get('host') || 'localhost:3000'
    
    const { message, nonce } = await createSiweMessage(address, domain)

    return NextResponse.json({
      success: true,
      message,
      nonce,
      domain
    })

  } catch (error) {
    console.error('❌ SIWE message generation error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate authentication message' 
      },
      { status: 500 }
    )
  }
}

/**
 * SIWE authentication endpoint
 */
export async function POST(request: NextRequest) {
  try {
    const { address, signature, message, domain } = await request.json()

    if (!address || !signature || !message) {
      return NextResponse.json(
        { error: 'Missing required fields: address, signature, message' },
        { status: 400 }
      )
    }

    console.log('🔐 SIWE authentication API called for:', address)

    // Extract domain from request if not provided
    const authDomain = domain || request.headers.get('host') || 'localhost:3000'

    // Verify SIWE signature and create session
    const result = await verifySiweSignature(message, signature, address, authDomain)

    if (!result.success) {
      console.error('❌ SIWE verification failed:', result.error)
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Authentication failed' 
        }, 
        { status: 401 }
      )
    }

    console.log('✅ SIWE authentication successful via API')

    // Return success response (session cookie already set by verifySiweSignature)
    return NextResponse.json({
      success: true,
      user: result.user,
      profile: result.profile,
      message: 'SIWE authentication successful'
    })

  } catch (error) {
    console.error('❌ SIWE API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Authentication failed - please try again' 
      },
      { status: 500 }
    )
  }
}
