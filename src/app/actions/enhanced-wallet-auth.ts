'use server'

import { createClient } from '@/utils/supabase/server'
import { headers } from 'next/headers'

interface SecurityDevice {
  id: string
  fingerprint: string
  first_seen: string
  last_seen: string
  user_agent: string
  trusted: boolean
}

interface Profile {
  id: string
  wallet_address: string
  display_name?: string
  username?: string
  bio?: string
  is_creator: boolean
  created_at: string
  updated_at: string
}

interface User {
  id: string
  wallet_address: string
}

interface GetProfileResult {
  success: boolean
  profile?: Profile
  user?: User
  error?: string
}

interface GetDevicesResult {
  success: boolean
  devices?: SecurityDevice[]
  error?: string
}

/**
 * Get user profile by wallet address
 */
export async function getProfileByWallet(walletAddress: string): Promise<GetProfileResult> {
  try {
    if (!walletAddress || !walletAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      return { success: false, error: 'Invalid wallet address format' }
    }

    const supabase = await createClient()

    // First, try to get the user from auth_users table
    const { data: user, error: userError } = await supabase
      .from('auth_users')
      .select('*')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single()

    if (userError && userError.code !== 'PGRST116') {
      console.error('Error fetching user:', userError)
      return { success: false, error: 'Failed to fetch user data' }
    }

    if (!user) {
      return { success: false, error: 'User not found' }
    }

    // Get the user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single()

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Error fetching profile:', profileError)
      return { success: false, error: 'Failed to fetch profile data' }
    }

    return {
      success: true,
      profile: profile || null,
      user: user
    }

  } catch (error) {
    console.error('Error in getProfileByWallet:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Get security devices for a user
 */
export async function getUserSecurityDevices(userId: string): Promise<GetDevicesResult> {
  try {
    if (!userId) {
      return { success: false, error: 'User ID is required' }
    }

    const supabase = await createClient()

    // First check if the user_security_devices table exists and get devices
    const { data: devices, error: devicesError } = await supabase
      .from('user_security_devices')
      .select('*')
      .eq('user_id', userId)
      .order('last_seen', { ascending: false })

    if (devicesError && devicesError.code !== 'PGRST116') {
      console.error('Error fetching security devices:', devicesError)
      
      // If table doesn't exist, return empty array instead of error
      if (devicesError.message?.includes('relation') && devicesError.message?.includes('does not exist')) {
        console.warn('Security devices table does not exist, returning empty array')
        return { success: true, devices: [] }
      }
      
      return { success: false, error: 'Failed to fetch security devices' }
    }

    return {
      success: true,
      devices: devices || []
    }

  } catch (error) {
    console.error('Error in getUserSecurityDevices:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Create or update a security device fingerprint
 */
export async function createOrUpdateSecurityDevice(
  userId: string,
  fingerprint: string,
  trusted: boolean = false
): Promise<{ success: boolean; device?: SecurityDevice; error?: string }> {
  try {
    const supabase = await createClient()
    const headersList = await headers()
    const userAgent = headersList.get('user-agent') || 'Unknown'

    // Check if device already exists
    const { data: existingDevice } = await supabase
      .from('user_security_devices')
      .select('*')
      .eq('user_id', userId)
      .eq('fingerprint', fingerprint)
      .single()

    if (existingDevice) {
      // Update last seen time
      const { data: updatedDevice, error: updateError } = await supabase
        .from('user_security_devices')
        .update({
          last_seen: new Date().toISOString(),
          user_agent: userAgent
        })
        .eq('id', existingDevice.id)
        .select()
        .single()

      if (updateError) {
        return { success: false, error: 'Failed to update device' }
      }

      return { success: true, device: updatedDevice }
    } else {
      // Create new device record
      const now = new Date().toISOString()
      const { data: newDevice, error: createError } = await supabase
        .from('user_security_devices')
        .insert({
          user_id: userId,
          fingerprint,
          first_seen: now,
          last_seen: now,
          user_agent: userAgent,
          trusted
        })
        .select()
        .single()

      if (createError) {
        return { success: false, error: 'Failed to create device record' }
      }

      return { success: true, device: newDevice }
    }

  } catch (error) {
    console.error('Error in createOrUpdateSecurityDevice:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Update device trust status
 */
export async function updateDeviceTrust(
  deviceId: string,
  trusted: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('user_security_devices')
      .update({ trusted })
      .eq('id', deviceId)

    if (error) {
      return { success: false, error: 'Failed to update device trust status' }
    }

    return { success: true }

  } catch (error) {
    console.error('Error in updateDeviceTrust:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Remove a security device
 */
export async function removeSecurityDevice(
  deviceId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('user_security_devices')
      .delete()
      .eq('id', deviceId)

    if (error) {
      return { success: false, error: 'Failed to remove device' }
    }

    return { success: true }

  } catch (error) {
    console.error('Error in removeSecurityDevice:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}

/**
 * Get device activity for a user
 */
export async function getUserDeviceActivity(
  userId: string,
  limit: number = 50
): Promise<{ success: boolean; activities?: any[]; error?: string }> {
  try {
    const supabase = await createClient()

    const { data: activities, error } = await supabase
      .from('user_activity_log')
      .select('*')
      .eq('user_id', userId)
      .in('activity_type', ['login', 'device_added', 'device_trusted', 'device_removed'])
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Error fetching device activity:', error)
      return { success: false, error: 'Failed to fetch device activity' }
    }

    return { success: true, activities: activities || [] }

  } catch (error) {
    console.error('Error in getUserDeviceActivity:', error)
    return { success: false, error: 'An unexpected error occurred' }
  }
}
