'use server';

import { createClient } from '@/utils/supabase/server';
import { cookies, headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { 
  CookiePreferences, 
  CookieConsentData, 
  SecuritySettings, 
  SecuritySettingsUpdateRequest,
  CookiePreferencesUpdateRequest,
  ConflictDetectionResult,
  UserActivityLog,
  DataExportRequest,
  SecurityConflict,
  ApiResponse,
  validateCookiePreferences,
  validateSecuritySettings,
  DEFAULT_SECURITY_SETTINGS
} from '@/types/security';

// Helper function to get client info
async function getClientInfo() {
  const headersList = await headers();
  const userAgent = headersList.get('user-agent') || 'Unknown';
  const forwarded = headersList.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : headersList.get('x-real-ip') || '127.0.0.1';
  
  return { userAgent, ip };
}

// Helper function to log activity
async function logActivity(
  supabase: any,
  userId: string,
  activityType: UserActivityLog['activity_type'],
  details?: Record<string, any>,
  riskLevel: UserActivityLog['risk_level'] = 'low'
) {
  const { userAgent, ip } = await getClientInfo();
  
  const { error } = await supabase
    .from('user_activity_log')
    .insert({
      user_id: userId,
      activity_type: activityType,
      details,
      ip_address: ip,
      user_agent: userAgent,
      risk_level: riskLevel
    });
    
  if (error) {
    console.error('Failed to log activity:', error);
  }
}

// Cookie Preferences Actions
export async function getCookiePreferences(): Promise<ApiResponse<CookieConsentData>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    // If no Supabase session, this might be wallet-based auth - handle gracefully
    if (authError || !user) {
      // For wallet-based auth, we don't have cookie preferences in the database yet
      // Return null to indicate no stored preferences (will fall back to localStorage)
      return { data: null };
    }

    const { data, error } = await supabase
      .from('cookie_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') { // Not found error
      return { error: 'Failed to fetch cookie preferences' };
    }

    return { data: data || null };
  } catch (error) {
    console.error('Error getting cookie preferences:', error);
    return { error: 'An unexpected error occurred' };
  }
}

export async function updateCookiePreferences(
  request: CookiePreferencesUpdateRequest
): Promise<ApiResponse<CookieConsentData>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    // Validate preferences
    const validatedPreferences = validateCookiePreferences(request.preferences);
    const { userAgent, ip } = await getClientInfo();

    // Check if preferences exist
    const { data: existing } = await supabase
      .from('cookie_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single();

    let result;
    if (existing) {
      // Update existing preferences
      const { data, error } = await supabase
        .from('cookie_preferences')
        .update({
          preferences: validatedPreferences,
          consent_method: request.consent_method || 'settings',
          ip_address: ip,
          user_agent: userAgent,
          last_updated: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        return { error: 'Failed to update cookie preferences' };
      }
      result = data;
    } else {
      // Create new preferences
      const { data, error } = await supabase
        .from('cookie_preferences')
        .insert({
          user_id: user.id,
          preferences: validatedPreferences,
          consent_method: request.consent_method || 'settings',
          ip_address: ip,
          user_agent: userAgent,
          consent_version: '1.0'
        })
        .select()
        .single();

      if (error) {
        return { error: 'Failed to create cookie preferences' };
      }
      result = data;
    }

    // Log the activity
    await logActivity(
      supabase,
      user.id,
      'cookie_preferences_updated',
      { 
        previous_preferences: existing?.preferences,
        new_preferences: validatedPreferences,
        consent_method: request.consent_method 
      }
    );

    // Apply cookie preferences to actual cookies
    await applyCookiePreferences(validatedPreferences);

    // Detect and update conflicts
    await detectAndUpdateConflicts(user.id);

    revalidatePath('/dashboard/settings');
    return { data: result, message: 'Cookie preferences updated successfully' };
  } catch (error) {
    console.error('Error updating cookie preferences:', error);
    return { error: error instanceof Error ? error.message : 'An unexpected error occurred' };
  }
}

// Apply cookie preferences to actual browser cookies
async function applyCookiePreferences(preferences: CookiePreferences) {
  const cookieStore = await cookies();
  
  // Set consent cookie
  cookieStore.set('cookie_consent', JSON.stringify(preferences), {
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });

  // Handle analytics cookies
  if (!preferences.analytics) {
    // Remove analytics cookies if disabled
    const analyticscookies = ['_ga', '_gid', 'performance_metrics', 'usage_analytics'];
    analyticscookies.forEach(cookieName => {
      cookieStore.delete(cookieName);
    });
  }

  // Handle marketing cookies
  if (!preferences.marketing) {
    const marketingCookies = ['_fbp', 'google_ads', 'twitter_ads'];
    marketingCookies.forEach(cookieName => {
      cookieStore.delete(cookieName);
    });
  }

  // Handle functional cookies
  if (!preferences.functional) {
    const functionalCookies = ['theme_preference', 'language_preference', 'dashboard_layout'];
    functionalCookies.forEach(cookieName => {
      cookieStore.delete(cookieName);
    });
  }

  // Handle personalization cookies
  if (!preferences.personalization) {
    const personalizationCookies = ['user_preferences', 'recommended_apps', 'ai_model_preferences'];
    personalizationCookies.forEach(cookieName => {
      cookieStore.delete(cookieName);
    });
  }
}

// Security Settings Actions
export async function getSecuritySettings(): Promise<ApiResponse<SecuritySettings>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    // If no Supabase session, this might be wallet-based auth - handle gracefully
    if (authError || !user) {
      // For wallet-based auth, return default security settings
      return { data: DEFAULT_SECURITY_SETTINGS };
    }

    const { data, error } = await supabase
      .from('security_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      return { error: 'Failed to fetch security settings' };
    }

    // Create default settings if none exist
    if (!data) {
      const defaultSettings = {
        user_id: user.id,
        ...DEFAULT_SECURITY_SETTINGS
      };

      const { data: newData, error: createError } = await supabase
        .from('security_settings')
        .insert(defaultSettings)
        .select()
        .single();

      if (createError) {
        return { error: 'Failed to create default security settings' };
      }

      return { data: newData };
    }

    return { data };
  } catch (error) {
    console.error('Error getting security settings:', error);
    return { error: 'An unexpected error occurred' };
  }
}

export async function updateSecuritySettings(
  updates: SecuritySettingsUpdateRequest
): Promise<ApiResponse<SecuritySettings>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    // Validate the updates
    const validatedUpdates = validateSecuritySettings(updates);

    // Get current settings for logging
    const { data: currentSettings } = await supabase
      .from('security_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Calculate new security score
    const { data: newScore } = await supabase
      .rpc('calculate_security_score', { user_uuid: user.id });

    const updateData = {
      ...validatedUpdates,
      security_score: newScore || 50,
      last_security_review: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('security_settings')
      .update(updateData)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      return { error: 'Failed to update security settings' };
    }

    // Log the activity
    await logActivity(
      supabase,
      user.id,
      'security_settings_updated',
      { 
        previous_settings: currentSettings,
        updated_fields: Object.keys(validatedUpdates),
        new_security_score: newScore
      },
      'medium'
    );

    // Detect and update conflicts
    await detectAndUpdateConflicts(user.id);

    revalidatePath('/dashboard/settings');
    return { data, message: 'Security settings updated successfully' };
  } catch (error) {
    console.error('Error updating security settings:', error);
    return { error: error instanceof Error ? error.message : 'An unexpected error occurred' };
  }
}

// Conflict Detection
async function detectAndUpdateConflicts(userId: string) {
  try {
    const supabase = await createClient();

    // Call the conflict detection function
    const { data: conflicts, error } = await supabase
      .rpc('detect_security_conflicts', { user_uuid: userId });

    if (error) {
      console.error('Error detecting conflicts:', error);
      return;
    }

    // Clear existing pending conflicts
    await supabase
      .from('security_conflicts')
      .delete()
      .eq('user_id', userId)
      .eq('resolution_status', 'pending');

    // Insert new conflicts
    if (conflicts && conflicts.length > 0) {
      const conflictInserts = conflicts.map((conflict: any) => ({
        user_id: userId,
        conflict_type: conflict.conflict_type,
        description: conflict.description,
        severity: conflict.severity,
        detected_at: new Date().toISOString()
      }));

      await supabase
        .from('security_conflicts')
        .insert(conflictInserts);
    }
  } catch (error) {
    console.error('Error in conflict detection:', error);
  }
}

export async function getSecurityConflicts(): Promise<ApiResponse<SecurityConflict[]>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    // If no Supabase session, this might be wallet-based auth - return empty array
    if (authError || !user) {
      return { data: [] };
    }

    const { data, error } = await supabase
      .from('security_conflicts')
      .select('*')
      .eq('user_id', user.id)
      .eq('resolution_status', 'pending')
      .order('severity', { ascending: false })
      .order('detected_at', { ascending: false });

    if (error) {
      return { error: 'Failed to fetch security conflicts' };
    }

    return { data: data || [] };
  } catch (error) {
    console.error('Error getting security conflicts:', error);
    return { error: 'An unexpected error occurred' };
  }
}

export async function resolveSecurityConflict(
  conflictId: string,
  resolution: 'resolved' | 'ignored',
  action?: string
): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    const { error } = await supabase
      .from('security_conflicts')
      .update({
        resolution_status: resolution,
        resolution_action: action,
        resolved_at: new Date().toISOString()
      })
      .eq('id', conflictId)
      .eq('user_id', user.id);

    if (error) {
      return { error: 'Failed to resolve conflict' };
    }

    revalidatePath('/dashboard/settings');
    return { message: 'Conflict resolved successfully' };
  } catch (error) {
    console.error('Error resolving conflict:', error);
    return { error: 'An unexpected error occurred' };
  }
}

// Activity Log
export async function getUserActivityLog(
  limit: number = 50,
  offset: number = 0
): Promise<ApiResponse<UserActivityLog[]>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    // If no Supabase session, this might be wallet-based auth - return empty array
    if (authError || !user) {
      return { data: [] };
    }

    const { data, error } = await supabase
      .from('user_activity_log')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return { error: 'Failed to fetch activity log' };
    }

    return { data: data || [] };
  } catch (error) {
    console.error('Error getting activity log:', error);
    return { error: 'An unexpected error occurred' };
  }
}

// Data Export
export async function requestDataExport(
  exportType: DataExportRequest['export_type'],
  format: DataExportRequest['format'] = 'json'
): Promise<ApiResponse<DataExportRequest>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    const { userAgent, ip } = await getClientInfo();

    const { data, error } = await supabase
      .from('data_export_requests')
      .insert({
        user_id: user.id,
        export_type: exportType,
        format,
        ip_address: ip,
        user_agent: userAgent
      })
      .select()
      .single();

    if (error) {
      return { error: 'Failed to create export request' };
    }

    // Log the activity
    await logActivity(
      supabase,
      user.id,
      'data_export_requested',
      { export_type: exportType, format }
    );

    return { data, message: 'Export request created successfully' };
  } catch (error) {
    console.error('Error requesting data export:', error);
    return { error: 'An unexpected error occurred' };
  }
}

export async function getDataExportRequests(): Promise<ApiResponse<DataExportRequest[]>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    // If no Supabase session, this might be wallet-based auth - return empty array
    if (authError || !user) {
      return { data: [] };
    }

    const { data, error } = await supabase
      .from('data_export_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('requested_at', { ascending: false });

    if (error) {
      return { error: 'Failed to fetch export requests' };
    }

    return { data: data || [] };
  } catch (error) {
    console.error('Error getting export requests:', error);
    return { error: 'An unexpected error occurred' };
  }
}

// Account Deletion
export async function requestAccountDeletion(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    // Log the deletion request
    await logActivity(
      supabase,
      user.id,
      'data_deletion_requested',
      { full_account_deletion: true },
      'high'
    );

    // In a real implementation, you would:
    // 1. Create a deletion request record
    // 2. Send confirmation email
    // 3. Schedule data deletion after confirmation period
    // 4. Handle the actual deletion process

    return { message: 'Account deletion request submitted. You will receive a confirmation email.' };
  } catch (error) {
    console.error('Error requesting account deletion:', error);
    return { error: 'An unexpected error occurred' };
  }
}

// Reset to defaults
export async function resetToDefaultSettings(): Promise<ApiResponse<void>> {
  try {
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { error: 'User not authenticated' };
    }

    // Reset security settings
    await supabase
      .from('security_settings')
      .update(DEFAULT_SECURITY_SETTINGS)
      .eq('user_id', user.id);

    // Reset cookie preferences to defaults
    await supabase
      .from('cookie_preferences')
      .update({
        preferences: {
          necessary: true,
          functional: false,
          analytics: false,
          marketing: false,
          personalization: false
        }
      })
      .eq('user_id', user.id);

    // Log the activity
    await logActivity(
      supabase,
      user.id,
      'security_settings_updated',
      { action: 'reset_to_defaults' },
      'medium'
    );

    revalidatePath('/dashboard/settings');
    return { message: 'Settings reset to defaults successfully' };
  } catch (error) {
    console.error('Error resetting settings:', error);
    return { error: 'An unexpected error occurred' };
  }
}