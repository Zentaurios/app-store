'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  CookiePreferences, 
  CookieConsentData, 
  SecuritySettings,
  SecurityConflict,
  UserActivityLog,
  DataExportRequest,
  DEFAULT_COOKIE_PREFERENCES 
} from '@/types/security';
import {
  getCookiePreferences,
  updateCookiePreferences,
  getSecuritySettings,
  updateSecuritySettings,
  getSecurityConflicts,
  resolveSecurityConflict,
  getUserActivityLog,
  requestDataExport,
  getDataExportRequests,
  resetToDefaultSettings
} from '@/app/actions/security-actions';

interface UseCookieManagementState {
  // Data
  cookiePreferences: CookieConsentData | null;
  securitySettings: SecuritySettings | null;
  conflicts: SecurityConflict[];
  activityLog: UserActivityLog[];
  exportRequests: DataExportRequest[];
  
  // State
  isLoading: boolean;
  error: string | null;
  hasConsent: boolean;
  
  // Actions
  updatePreferences: (preferences: CookiePreferences, method?: string) => Promise<boolean>;
  updateSecurity: (settings: Partial<SecuritySettings>) => Promise<boolean>;
  resolveConflict: (conflictId: string, resolution: 'resolved' | 'ignored', action?: string) => Promise<boolean>;
  exportData: (type: DataExportRequest['export_type'], format?: DataExportRequest['format']) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  refreshData: () => Promise<void>;
  
  // Utilities
  isAllowed: (category: keyof CookiePreferences) => boolean;
  getConsentDate: () => Date | null;
  clearConsent: () => void;
}

export const useCookieManagement = (): UseCookieManagementState => {
  // State
  const [cookiePreferences, setCookiePreferences] = useState<CookieConsentData | null>(null);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [conflicts, setConflicts] = useState<SecurityConflict[]>([]);
  const [activityLog, setActivityLog] = useState<UserActivityLog[]>([]);
  const [exportRequests, setExportRequests] = useState<DataExportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Load all data in parallel
      const [
        cookieResult,
        securityResult,
        conflictsResult,
        activityResult,
        exportsResult
      ] = await Promise.all([
        getCookiePreferences(),
        getSecuritySettings(),
        getSecurityConflicts(),
        getUserActivityLog(20), // Load last 20 activities
        getDataExportRequests()
      ]);

      if (cookieResult.error) {
        console.warn('Cookie preferences not available (wallet auth):', cookieResult.error);
      } else {
        setCookiePreferences(cookieResult.data || null);
      }

      if (securityResult.error) {
        console.warn('Security settings not available (wallet auth):', securityResult.error);
      } else {
        setSecuritySettings(securityResult.data || null);
      }

      if (conflictsResult.error) {
        console.warn('Security conflicts not available (wallet auth):', conflictsResult.error);
      } else {
        setConflicts(conflictsResult.data || []);
      }

      if (activityResult.error) {
        console.warn('Activity log not available (wallet auth):', activityResult.error);
      } else {
        setActivityLog(activityResult.data || []);
      }

      if (exportsResult.error) {
        console.warn('Export requests not available (wallet auth):', exportsResult.error);
      } else {
        setExportRequests(exportsResult.data || []);
      }

    } catch (err) {
      setError('Failed to load settings data');
      console.error('Error loading data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for cookie preference updates from other components
  useEffect(() => {
    const handleCookieUpdate = (event: CustomEvent) => {
      if (event.detail && cookiePreferences) {
        setCookiePreferences(prev => prev ? {
          ...prev,
          preferences: event.detail,
          last_updated: new Date().toISOString()
        } : null);
      }
    };

    window.addEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);
    return () => {
      window.removeEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);
    };
  }, [cookiePreferences]);

  // Actions
  const updatePreferences = useCallback(async (
    preferences: CookiePreferences, 
    method: string = 'settings'
  ): Promise<boolean> => {
    try {
      setError(null);
      const result = await updateCookiePreferences({
        preferences,
        consent_method: method as any
      });

      if (result.error) {
        setError(result.error);
        return false;
      }

      if (result.data) {
        setCookiePreferences(result.data);
        
        // Dispatch event for other components
        window.dispatchEvent(new CustomEvent('cookiePreferencesUpdated', {
          detail: preferences
        }));
        
        // Refresh conflicts after update
        const conflictsResult = await getSecurityConflicts();
        if (!conflictsResult.error) {
          setConflicts(conflictsResult.data || []);
        }
      }

      return true;
    } catch (err) {
      setError('Failed to update cookie preferences');
      console.error('Error updating preferences:', err);
      return false;
    }
  }, []);

  const updateSecurity = useCallback(async (
    settings: Partial<SecuritySettings>
  ): Promise<boolean> => {
    try {
      setError(null);
      const result = await updateSecuritySettings(settings);

      if (result.error) {
        setError(result.error);
        return false;
      }

      if (result.data) {
        setSecuritySettings(result.data);
        
        // Refresh conflicts after update
        const conflictsResult = await getSecurityConflicts();
        if (!conflictsResult.error) {
          setConflicts(conflictsResult.data || []);
        }
      }

      return true;
    } catch (err) {
      setError('Failed to update security settings');
      console.error('Error updating security:', err);
      return false;
    }
  }, []);

  const resolveConflict = useCallback(async (
    conflictId: string,
    resolution: 'resolved' | 'ignored',
    action?: string
  ): Promise<boolean> => {
    try {
      setError(null);
      const result = await resolveSecurityConflict(conflictId, resolution, action);

      if (result.error) {
        setError(result.error);
        return false;
      }

      // Remove resolved conflict from state
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      return true;
    } catch (err) {
      setError('Failed to resolve conflict');
      console.error('Error resolving conflict:', err);
      return false;
    }
  }, []);

  const exportData = useCallback(async (
    type: DataExportRequest['export_type'],
    format: DataExportRequest['format'] = 'json'
  ): Promise<boolean> => {
    try {
      setError(null);
      const result = await requestDataExport(type, format);

      if (result.error) {
        setError(result.error);
        return false;
      }

      if (result.data) {
        setExportRequests(prev => [result.data!, ...prev]);
      }

      return true;
    } catch (err) {
      setError('Failed to request data export');
      console.error('Error requesting export:', err);
      return false;
    }
  }, []);

  const resetSettings = useCallback(async (): Promise<boolean> => {
    try {
      setError(null);
      const result = await resetToDefaultSettings();

      if (result.error) {
        setError(result.error);
        return false;
      }

      // Refresh all data after reset
      await loadData();
      return true;
    } catch (err) {
      setError('Failed to reset settings');
      console.error('Error resetting settings:', err);
      return false;
    }
  }, [loadData]);

  // Utilities
  const isAllowed = useCallback((category: keyof CookiePreferences): boolean => {
    if (!cookiePreferences) {
      // If no preferences set, check localStorage for temporary consent (client-side only)
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('cookie_consent');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            return parsed[category] === true;
          } catch {
            return DEFAULT_COOKIE_PREFERENCES[category];
          }
        }
      }
      return DEFAULT_COOKIE_PREFERENCES[category];
    }
    return cookiePreferences.preferences[category] === true;
  }, [cookiePreferences]);

  const getConsentDate = useCallback((): Date | null => {
    if (cookiePreferences?.consent_date) {
      return new Date(cookiePreferences.consent_date);
    }
    
    // Fallback to localStorage (client-side only)
    if (typeof window !== 'undefined') {
      const dateString = localStorage.getItem('cookie_consent_date');
      return dateString ? new Date(dateString) : null;
    }
    
    return null;
  }, [cookiePreferences]);

  const clearConsent = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cookie_consent');
      localStorage.removeItem('cookie_consent_date');
      setCookiePreferences(null);
      
      // Dispatch event for other components
      window.dispatchEvent(new CustomEvent('cookiePreferencesCleared'));
    }
  }, []);

  const hasConsent = cookiePreferences !== null || (typeof window !== 'undefined' && localStorage.getItem('cookie_consent') !== null);

  return {
    // Data
    cookiePreferences,
    securitySettings,
    conflicts,
    activityLog,
    exportRequests,
    
    // State
    isLoading,
    error,
    hasConsent,
    
    // Actions
    updatePreferences,
    updateSecurity,
    resolveConflict,
    exportData,
    resetSettings,
    refreshData: loadData,
    
    // Utilities
    isAllowed,
    getConsentDate,
    clearConsent
  };
};

// Hook for cookie-only management (lighter version)
export const useCookiePreferences = () => {
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_COOKIE_PREFERENCES);
  const [hasConsent, setHasConsent] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check for existing consent (client-side only)
    if (typeof window !== 'undefined') {
      const savedConsent = localStorage.getItem('cookie_consent');
      if (savedConsent) {
        try {
          const parsedPreferences = JSON.parse(savedConsent);
          setPreferences(parsedPreferences);
          setHasConsent(true);
        } catch (error) {
          console.error('Error parsing cookie preferences:', error);
          setHasConsent(false);
        }
      } else {
        setHasConsent(false);
      }
    }
    setIsLoading(false);

    // Listen for cookie preference updates
    const handleCookieUpdate = (event: CustomEvent<CookiePreferences>) => {
      setPreferences(event.detail);
      setHasConsent(true);
    };

    const handleCookieCleared = () => {
      setPreferences(DEFAULT_COOKIE_PREFERENCES);
      setHasConsent(false);
    };

    window.addEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);
    window.addEventListener('cookiePreferencesCleared', handleCookieCleared as EventListener);

    return () => {
      window.removeEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);
      window.removeEventListener('cookiePreferencesCleared', handleCookieCleared as EventListener);
    };
  }, []);

  const updatePreferences = useCallback((newPreferences: CookiePreferences) => {
    setPreferences(newPreferences);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('cookie_consent', JSON.stringify(newPreferences));
      localStorage.setItem('cookie_consent_date', new Date().toISOString());
      setHasConsent(true);

      // Dispatch event for other components
      window.dispatchEvent(new CustomEvent('cookiePreferencesUpdated', {
        detail: newPreferences
      }));
    }
  }, []);

  const clearConsent = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cookie_consent');
      localStorage.removeItem('cookie_consent_date');
      setPreferences(DEFAULT_COOKIE_PREFERENCES);
      setHasConsent(false);
      
      // Dispatch event for other components
      window.dispatchEvent(new CustomEvent('cookiePreferencesCleared'));
    }
  }, []);

  const isAllowed = useCallback((category: keyof CookiePreferences): boolean => {
    return preferences[category] === true;
  }, [preferences]);

  const getConsentDate = useCallback((): Date | null => {
    if (typeof window !== 'undefined') {
      const dateString = localStorage.getItem('cookie_consent_date');
      return dateString ? new Date(dateString) : null;
    }
    return null;
  }, []);

  return {
    preferences,
    hasConsent,
    isLoading,
    updatePreferences,
    clearConsent,
    isAllowed,
    getConsentDate
  };
};

export default useCookieManagement;