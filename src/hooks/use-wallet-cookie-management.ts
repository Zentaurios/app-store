'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount } from 'wagmi';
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
  getCookiePreferencesByWallet,
  updateCookiePreferencesByWallet,
  getSecuritySettingsByWallet,
  updateSecuritySettingsByWallet,
  getSecurityConflictsByWallet,
  getUserActivityLogByWallet,
  getDataExportRequestsByWallet,
  resetToDefaultSettingsByWallet
} from '@/app/actions/wallet-security/wallet-security-actions';

interface UseWalletCookieManagementState {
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
  isWalletConnected: boolean;
  walletAddress: string | null;
  
  // Actions
  updatePreferences: (preferences: CookiePreferences, method?: string) => Promise<boolean>;
  updateSecurity: (settings: Partial<SecuritySettings>) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  refreshData: () => Promise<void>;
  
  // Utilities
  isAllowed: (category: keyof CookiePreferences) => boolean;
  getConsentDate: () => Date | null;
  clearConsent: () => void;
}

export const useWalletCookieManagement = (): UseWalletCookieManagementState => {
  // Wallet connection state
  const { address, isConnected } = useAccount();
  
  // State
  const [cookiePreferences, setCookiePreferences] = useState<CookieConsentData | null>(null);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [conflicts, setConflicts] = useState<SecurityConflict[]>([]);
  const [activityLog, setActivityLog] = useState<UserActivityLog[]>([]);
  const [exportRequests, setExportRequests] = useState<DataExportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data when wallet is connected
  const loadData = useCallback(async () => {
    if (!isConnected || !address) {
      // Not connected - clear data and rely on localStorage
      setCookiePreferences(null);
      setSecuritySettings(null);
      setConflicts([]);
      setActivityLog([]);
      setExportRequests([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('🔄 Loading wallet-based settings for:', address);

      // Load all data in parallel using wallet address
      const [
        cookieResult,
        securityResult,
        conflictsResult,
        activityResult,
        exportsResult
      ] = await Promise.all([
        getCookiePreferencesByWallet(address),
        getSecuritySettingsByWallet(address),
        getSecurityConflictsByWallet(address),
        getUserActivityLogByWallet(address, 20),
        getDataExportRequestsByWallet(address)
      ]);

      // Handle results (no errors expected with wallet-aware actions)
      setCookiePreferences(cookieResult.data || null);
      setSecuritySettings(securityResult.data || null);
      setConflicts(conflictsResult.data || []);
      setActivityLog(activityResult.data || []);
      setExportRequests(exportsResult.data || []);

      console.log('✅ Wallet-based settings loaded successfully');

    } catch (err) {
      setError('Failed to load wallet settings');
      console.error('Error loading wallet data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isConnected, address]);

  // Load data when wallet connects/disconnects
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

  // Actions (wallet-aware)
  const updatePreferences = useCallback(async (
    preferences: CookiePreferences, 
    method: string = 'settings'
  ): Promise<boolean> => {
    if (!isConnected || !address) {
      setError('Wallet not connected');
      return false;
    }

    try {
      setError(null);
      const result = await updateCookiePreferencesByWallet(address, {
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
        const conflictsResult = await getSecurityConflictsByWallet(address);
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
  }, [isConnected, address]);

  const updateSecurity = useCallback(async (
    settings: Partial<SecuritySettings>
  ): Promise<boolean> => {
    if (!isConnected || !address) {
      setError('Wallet not connected');
      return false;
    }

    try {
      setError(null);
      const result = await updateSecuritySettingsByWallet(address, settings);

      if (result.error) {
        setError(result.error);
        return false;
      }

      if (result.data) {
        setSecuritySettings(result.data);
        
        // Refresh conflicts after update
        const conflictsResult = await getSecurityConflictsByWallet(address);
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
  }, [isConnected, address]);

  const resetSettings = useCallback(async (): Promise<boolean> => {
    if (!isConnected || !address) {
      setError('Wallet not connected');
      return false;
    }

    try {
      setError(null);
      const result = await resetToDefaultSettingsByWallet(address);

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
  }, [isConnected, address, loadData]);

  // Utilities
  const isAllowed = useCallback((category: keyof CookiePreferences): boolean => {
    if (!cookiePreferences) {
      // If no wallet-based preferences, check localStorage for temporary consent (client-side only)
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
    isWalletConnected: isConnected,
    walletAddress: address || null,
    
    // Actions
    updatePreferences,
    updateSecurity,
    resetSettings,
    refreshData: loadData,
    
    // Utilities
    isAllowed,
    getConsentDate,
    clearConsent
  };
};

export default useWalletCookieManagement;
