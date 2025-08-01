'use client';

import React, { useState, useEffect } from 'react';
import { X, Shield, Cookie, Settings, Check, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CookiePreferences {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
}

interface CookieInfo {
  name: string;
  purpose: string;
  duration: string;
  provider: string;
}

interface CookieCategory {
  name: string;
  description: string;
  required: boolean;
  cookies: CookieInfo[];
}

const CookieBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showCustomSettings, setShowCustomSettings] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [cookiePreferences, setCookiePreferences] = useState<CookiePreferences>({
    necessary: true, // Always true, cannot be disabled
    functional: false,
    analytics: false,
    marketing: false,
    personalization: false
  });

  // Cookie categories with detailed information
  const cookieCategories: Record<string, CookieCategory> = {
    necessary: {
      name: 'Strictly Necessary',
      description: 'These cookies are essential for the website to function properly and cannot be disabled.',
      required: true,
      cookies: [
        {
          name: 'auth_token',
          purpose: 'Maintains user authentication session with Base Wallet',
          duration: '30 days',
          provider: 'Base App Store'
        },
        {
          name: 'csrf_token',
          purpose: 'Prevents cross-site request forgery attacks',
          duration: 'Session',
          provider: 'Base App Store'
        },
        {
          name: 'cookie_consent',
          purpose: 'Stores your cookie preferences',
          duration: '1 year',
          provider: 'Base App Store'
        },
        {
          name: 'session_id',
          purpose: 'Maintains secure user session state',
          duration: 'Session',
          provider: 'Base App Store'
        }
      ]
    },
    functional: {
      name: 'Functional',
      description: 'These cookies enable enhanced functionality and personalization features.',
      required: false,
      cookies: [
        {
          name: 'theme_preference',
          purpose: 'Remembers your dark/light mode preference',
          duration: '1 year',
          provider: 'Base App Store'
        },
        {
          name: 'language_preference',
          purpose: 'Stores your preferred language setting',
          duration: '1 year',
          provider: 'Base App Store'
        },
        {
          name: 'wallet_connection',
          purpose: 'Remembers your preferred wallet connection method',
          duration: '7 days',
          provider: 'Base Wallet SDK'
        },
        {
          name: 'dashboard_layout',
          purpose: 'Saves your preferred dashboard layout and settings',
          duration: '90 days',
          provider: 'Base App Store'
        }
      ]
    },
    analytics: {
      name: 'Analytics & Performance',
      description: 'These cookies help us understand how visitors interact with our website.',
      required: false,
      cookies: [
        {
          name: '_ga',
          purpose: 'Tracks user interactions for analytics',
          duration: '2 years',
          provider: 'Google Analytics'
        },
        {
          name: '_gid',
          purpose: 'Distinguishes users for analytics',
          duration: '24 hours',
          provider: 'Google Analytics'
        },
        {
          name: 'performance_metrics',
          purpose: 'Measures app performance and load times',
          duration: '30 days',
          provider: 'Base App Store'
        },
        {
          name: 'usage_analytics',
          purpose: 'Tracks feature usage and user flows',
          duration: '90 days',
          provider: 'Base App Store'
        }
      ]
    },
    marketing: {
      name: 'Marketing & Advertising',
      description: 'These cookies are used to deliver relevant advertisements and measure campaign effectiveness.',
      required: false,
      cookies: [
        {
          name: '_fbp',
          purpose: 'Tracks conversions from Facebook ads',
          duration: '90 days',
          provider: 'Meta Pixel'
        },
        {
          name: 'google_ads',
          purpose: 'Enables remarketing and ad personalization',
          duration: '30 days',
          provider: 'Google Ads'
        },
        {
          name: 'twitter_ads',
          purpose: 'Tracks engagement from Twitter/X campaigns',
          duration: '30 days',
          provider: 'Twitter Ads'
        }
      ]
    },
    personalization: {
      name: 'Personalization',
      description: 'These cookies help us provide personalized content and recommendations.',
      required: false,
      cookies: [
        {
          name: 'user_preferences',
          purpose: 'Stores personalized app settings and preferences',
          duration: '1 year',
          provider: 'Base App Store'
        },
        {
          name: 'recommended_apps',
          purpose: 'Powers personalized app recommendations',
          duration: '90 days',
          provider: 'Base Recommendation Engine'
        },
        {
          name: 'ai_model_preferences',
          purpose: 'Remembers your preferred AI models and settings',
          duration: '180 days',
          provider: 'Base AI Engine'
        }
      ]
    }
  };

  useEffect(() => {
    // Check if user has already made cookie choices
    const savedConsent = localStorage.getItem('cookie_consent');
    if (!savedConsent) {
      // Show banner after a brief delay for better UX
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    } else {
      try {
        const preferences = JSON.parse(savedConsent);
        setCookiePreferences(preferences);
      } catch (error) {
        console.error('Error parsing cookie preferences:', error);
        setIsVisible(true);
      }
    }
  }, []);

  const handleAcceptAll = () => {
    const allAccepted: CookiePreferences = {
      necessary: true,
      functional: true,
      analytics: true,
      marketing: true,
      personalization: true
    };
    setCookiePreferences(allAccepted);
    saveCookiePreferences(allAccepted);
    setIsVisible(false);
  };

  const handleAcceptNecessary = () => {
    const necessaryOnly: CookiePreferences = {
      necessary: true,
      functional: false,
      analytics: false,
      marketing: false,
      personalization: false
    };
    setCookiePreferences(necessaryOnly);
    saveCookiePreferences(necessaryOnly);
    setIsVisible(false);
  };

  const handleCustomSave = () => {
    saveCookiePreferences(cookiePreferences);
    setIsVisible(false);
    setShowCustomSettings(false);
  };

  const saveCookiePreferences = async (preferences: CookiePreferences) => {
    try {
      // Save to localStorage immediately for better UX
      localStorage.setItem('cookie_consent', JSON.stringify(preferences));
      localStorage.setItem('cookie_consent_date', new Date().toISOString());
      
      // Import and call the server action
      const { updateCookiePreferences } = await import('@/app/actions/security-actions');
      
      // Update server-side preferences
      const result = await updateCookiePreferences({
        preferences,
        consent_method: 'banner'
      });
      
      if (result.error) {
        console.error('Failed to save cookie preferences:', result.error);
        // Keep localStorage version as fallback
      }
      
      // Trigger Google Analytics opt-out if analytics disabled
      if (!preferences.analytics && typeof window !== 'undefined') {
        // @ts-ignore
        if (window.gtag) {
          // @ts-ignore
          window.gtag('consent', 'update', {
            analytics_storage: preferences.analytics ? 'granted' : 'denied'
          });
        }
      }
      
      // Dispatch custom event for other parts of the app to listen to
      window.dispatchEvent(new CustomEvent('cookiePreferencesUpdated', {
        detail: preferences
      }));
    } catch (error) {
      console.error('Error saving cookie preferences:', error);
    }
  };

  const toggleCategory = (category: keyof CookiePreferences) => {
    if (category === 'necessary') return; // Cannot toggle necessary cookies
    
    setCookiePreferences(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const toggleCategoryExpansion = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm">
      <div className={`fixed bottom-0 left-0 right-0 bg-background border-t border-border shadow-2xl transform transition-all duration-300 ease-in-out ${
        showCustomSettings ? 'h-[80vh]' : 'h-auto'
      }`}>
        
        {/* Simple Banner View */}
        {!showCustomSettings && (
          <div className="p-6 max-w-7xl mx-auto">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                  <Cookie className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      🍪 We value your privacy
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                      We use cookies to enhance your experience, provide personalized content, and analyze our traffic. 
                      By clicking "Accept All", you consent to our use of cookies. You can customize your preferences 
                      or learn more about our{' '}
                      <a href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">Privacy Policy</a> and{' '}
                      <a href="/cookies" className="text-blue-600 dark:text-blue-400 hover:underline">Cookie Policy</a>.
                    </p>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                      <Shield className="w-3 h-3" />
                      <span>GDPR & CCPA Compliant • Secure Data Processing • Transparent Controls</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={handleAcceptAll}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Accept All
                  </Button>
                  
                  <Button
                    onClick={handleAcceptNecessary}
                    variant="secondary"
                  >
                    Necessary Only
                  </Button>
                  
                  <Button
                    onClick={() => setShowCustomSettings(true)}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    Customize
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Custom Settings View */}
        {showCustomSettings && (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex-shrink-0 p-6 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">Cookie Preferences</h2>
                    <p className="text-sm text-muted-foreground">Manage your cookie settings and privacy preferences</p>
                  </div>
                </div>
                <Button
                  onClick={() => setShowCustomSettings(false)}
                  variant="ghost"
                  size="icon"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-4xl mx-auto space-y-6">
                
                {/* Overview */}
                <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-medium text-blue-900 dark:text-blue-100">About Our Cookies</h3>
                      <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                        We use different types of cookies to provide you with the best possible experience. 
                        You can choose which categories to enable, except for strictly necessary cookies which are required for the app to function.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cookie Categories */}
                {Object.entries(cookieCategories).map(([key, category]) => (
                  <div key={key} className="border border-border rounded-lg">
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={cookiePreferences[key as keyof CookiePreferences]}
                              onChange={() => toggleCategory(key as keyof CookiePreferences)}
                              disabled={category.required}
                              className="w-4 h-4 text-blue-600 border-border rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            <div className="ml-3">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">{category.name}</span>
                                {category.required && (
                                  <span className="px-2 py-0.5 bg-muted text-xs text-muted-foreground rounded">Required</span>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
                            </div>
                          </label>
                        </div>
                        
                        <Button
                          onClick={() => toggleCategoryExpansion(key)}
                          variant="ghost"
                          size="icon"
                        >
                          {expandedCategories[key] ? 
                            <ChevronUp className="w-4 h-4" /> : 
                            <ChevronDown className="w-4 h-4" />
                          }
                        </Button>
                      </div>

                      {/* Expanded Cookie Details */}
                      {expandedCategories[key] && (
                        <div className="mt-4 pt-4 border-t border-border">
                          <div className="space-y-3">
                            {category.cookies.map((cookie, index) => (
                              <div key={index} className="bg-muted rounded-lg p-3">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-sm">
                                  <div>
                                    <span className="font-medium text-foreground">Name:</span>
                                    <div className="text-muted-foreground font-mono text-xs mt-0.5">{cookie.name}</div>
                                  </div>
                                  <div>
                                    <span className="font-medium text-foreground">Duration:</span>
                                    <div className="text-muted-foreground mt-0.5">{cookie.duration}</div>
                                  </div>
                                  <div>
                                    <span className="font-medium text-foreground">Provider:</span>
                                    <div className="text-muted-foreground mt-0.5">{cookie.provider}</div>
                                  </div>
                                  <div>
                                    <span className="font-medium text-foreground">Purpose:</span>
                                    <div className="text-muted-foreground mt-0.5">{cookie.purpose}</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Legal Information */}
                <div className="bg-muted rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">Your Rights</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• You can change your cookie preferences at any time</li>
                    <li>• You have the right to withdraw consent for non-essential cookies</li>
                    <li>• You can request deletion of your personal data</li>
                    <li>• You can access and port your personal data</li>
                  </ul>
                  <div className="mt-3 flex gap-4 text-xs">
                    <a href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">Privacy Policy</a>
                    <a href="/cookies" className="text-blue-600 dark:text-blue-400 hover:underline">Cookie Policy</a>
                    <a href="/data-rights" className="text-blue-600 dark:text-blue-400 hover:underline">Data Rights</a>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex-shrink-0 p-6 border-t border-border bg-muted">
              <div className="flex justify-between items-center max-w-4xl mx-auto">
                <div className="text-sm text-muted-foreground">
                  Last updated: {new Date().toLocaleDateString()}
                </div>
                <div className="flex gap-3">
                  <Button
                    onClick={() => setShowCustomSettings(false)}
                    variant="ghost"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCustomSave}
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Save Preferences
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CookieBanner;