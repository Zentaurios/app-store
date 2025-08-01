'use client';

import { useState, useEffect } from 'react';

export interface CookiePreferences {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
}

const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  personalization: false
};

export const useCookiePreferences = () => {
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_PREFERENCES);
  const [hasConsent, setHasConsent] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check for existing consent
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
    setIsLoading(false);

    // Listen for cookie preference updates
    const handleCookieUpdate = (event: CustomEvent<CookiePreferences>) => {
      setPreferences(event.detail);
      setHasConsent(true);
    };

    window.addEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);

    return () => {
      window.removeEventListener('cookiePreferencesUpdated', handleCookieUpdate as EventListener);
    };
  }, []);

  const updatePreferences = (newPreferences: CookiePreferences) => {
    setPreferences(newPreferences);
    localStorage.setItem('cookie_consent', JSON.stringify(newPreferences));
    localStorage.setItem('cookie_consent_date', new Date().toISOString());
    setHasConsent(true);

    // Dispatch event for other components
    window.dispatchEvent(new CustomEvent('cookiePreferencesUpdated', {
      detail: newPreferences
    }));
  };

  const clearConsent = () => {
    localStorage.removeItem('cookie_consent');
    localStorage.removeItem('cookie_consent_date');
    setPreferences(DEFAULT_PREFERENCES);
    setHasConsent(false);
  };

  const isAllowed = (category: keyof CookiePreferences): boolean => {
    return preferences[category] === true;
  };

  const getConsentDate = (): Date | null => {
    const dateString = localStorage.getItem('cookie_consent_date');
    return dateString ? new Date(dateString) : null;
  };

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

export default useCookiePreferences;