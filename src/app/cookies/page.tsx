import { Metadata } from 'next';
import { Cookie, Settings, Shield, BarChart3, Target, Sparkles } from 'lucide-react';
import { COOKIE_CATEGORIES } from '@/types/security';

export const metadata: Metadata = {
  title: 'Cookie Policy | Base App Store',
  description: 'Learn about the cookies we use and how you can control them on the Base App Store.',
};

export default function CookiePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
              <Cookie className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Cookie Policy</h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Effective Date: {new Date().toLocaleDateString()} • Last Updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* Introduction */}
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-amber-900 dark:text-amber-100 mt-0 mb-3">
              🍪 About Cookies
            </h2>
            <p className="text-amber-800 dark:text-amber-200 mb-0">
              Cookies are small text files stored on your device that help us provide you with a better experience 
              on the Base App Store. This policy explains what cookies we use, why we use them, and how you can 
              control them.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <a
              href="/dashboard/settings?tab=cookies"
              className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors text-decoration-none"
            >
              <Settings className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-semibold text-blue-900 dark:text-blue-100">Manage Cookie Preferences</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">Control which cookies we use</div>
              </div>
            </a>
            <a
              href="/privacy"
              className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/50 transition-colors text-decoration-none"
            >
              <Shield className="w-5 h-5 text-green-600" />
              <div>
                <div className="font-semibold text-green-900 dark:text-green-100">Privacy Policy</div>
                <div className="text-sm text-green-700 dark:text-green-300">See our full privacy practices</div>
              </div>
            </a>
          </div>

          {/* What Are Cookies */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">What Are Cookies?</h2>
            
            <p>
              Cookies are small pieces of data stored on your computer or mobile device when you visit a website. 
              They are widely used to make websites work more efficiently and provide information to website owners.
            </p>

            <h3 className="text-xl font-semibold">Types of Cookies We Use</h3>
            <ul>
              <li><strong>Session Cookies:</strong> Temporary cookies that expire when you close your browser</li>
              <li><strong>Persistent Cookies:</strong> Cookies that remain on your device for a set period</li>
              <li><strong>First-Party Cookies:</strong> Set directly by Base App Store</li>
              <li><strong>Third-Party Cookies:</strong> Set by external services we use (with your consent)</li>
            </ul>
          </section>

          {/* Cookie Categories */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Cookie Categories</h2>
            
            <p className="mb-6">
              We organize our cookies into different categories based on their purpose. You can control most 
              of these categories in your <a href="/dashboard/settings?tab=cookies" className="text-blue-600 hover:underline">settings</a>.
            </p>

            <div className="space-y-6">
              {Object.entries(COOKIE_CATEGORIES).map(([key, category]) => {
                const iconMap = {
                  necessary: Shield,
                  functional: Settings,
                  analytics: BarChart3,
                  marketing: Target,
                  personalization: Sparkles
                };
                
                const colorMap = {
                  necessary: 'red',
                  functional: 'blue',
                  analytics: 'green',
                  marketing: 'purple',
                  personalization: 'pink'
                };

                const Icon = iconMap[key as keyof typeof iconMap];
                const color = colorMap[key as keyof typeof colorMap];

                return (
                  <div key={key} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-10 h-10 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-semibold text-foreground">{category.name}</h3>
                          {category.required && (
                            <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 text-xs rounded-full">
                              Required
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground mb-4">{category.description}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium text-foreground">Cookies in this category:</h4>
                      {category.cookies.map((cookie, index) => (
                        <div key={index} className="bg-muted rounded-lg p-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                            <div>
                              <span className="font-medium text-foreground">Name:</span>
                              <div className="font-mono text-xs text-muted-foreground break-all">{cookie.name}</div>
                            </div>
                            <div>
                              <span className="font-medium text-foreground">Duration:</span>
                              <div className="text-muted-foreground">{cookie.duration}</div>
                            </div>
                            <div>
                              <span className="font-medium text-foreground">Provider:</span>
                              <div className="text-muted-foreground">{cookie.provider}</div>
                            </div>
                            <div>
                              <span className="font-medium text-foreground">Purpose:</span>
                              <div className="text-muted-foreground">{cookie.purpose}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* How to Control Cookies */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">How to Control Cookies</h2>
            
            <h3 className="text-xl font-semibold">Base App Store Settings</h3>
            <p>
              The easiest way to manage cookies is through your <a href="/dashboard/settings?tab=cookies" className="text-blue-600 hover:underline">Cookie Preferences</a> in your account settings. You can:
            </p>
            <ul>
              <li>Enable or disable specific cookie categories</li>
              <li>View detailed information about each cookie</li>
              <li>Update your preferences at any time</li>
              <li>See when you last gave or updated consent</li>
            </ul>

            <h3 className="text-xl font-semibold">Browser Settings</h3>
            <p>You can also control cookies through your browser settings:</p>
            <ul>
              <li><strong>Chrome:</strong> Settings → Privacy and security → Cookies and other site data</li>
              <li><strong>Firefox:</strong> Options → Privacy & Security → Cookies and Site Data</li>
              <li><strong>Safari:</strong> Preferences → Privacy → Manage Website Data</li>
              <li><strong>Edge:</strong> Settings → Cookies and site permissions → Cookies and site data</li>
            </ul>

            <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mt-4">
              <p className="text-yellow-800 dark:text-yellow-200 mb-0">
                <strong>Note:</strong> Disabling necessary cookies may prevent parts of the Base App Store from working properly.
              </p>
            </div>
          </section>

          {/* Third-Party Cookies */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Third-Party Services</h2>
            
            <p>
              We use trusted third-party services that may set their own cookies. These services help us 
              provide better functionality and understand how our platform is used.
            </p>

            <h3 className="text-xl font-semibold">Analytics Services</h3>
            <ul>
              <li><strong>Google Analytics:</strong> Helps us understand how users interact with our platform</li>
              <li><strong>Performance Monitoring:</strong> Tracks application performance and errors</li>
            </ul>

            <h3 className="text-xl font-semibold">Marketing & Advertising</h3>
            <ul>
              <li><strong>Google Ads:</strong> Enables remarketing and measures ad campaign effectiveness</li>
              <li><strong>Facebook Pixel:</strong> Tracks conversions from Facebook advertising</li>
              <li><strong>Twitter Ads:</strong> Measures engagement from Twitter campaigns</li>
            </ul>

            <h3 className="text-xl font-semibold">Infrastructure & Security</h3>
            <ul>
              <li><strong>Cloudflare:</strong> Provides security and performance optimization</li>
              <li><strong>Vercel:</strong> Hosts our application with performance optimization</li>
            </ul>
          </section>

          {/* Legal Basis */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Legal Basis for Cookie Use</h2>
            
            <p>
              We use cookies based on different legal grounds depending on their purpose:
            </p>

            <ul>
              <li><strong>Necessary Cookies:</strong> Used based on our legitimate interest to provide the service</li>
              <li><strong>Functional Cookies:</strong> Based on your consent or legitimate interest in improving user experience</li>
              <li><strong>Analytics Cookies:</strong> Based on your explicit consent</li>
              <li><strong>Marketing Cookies:</strong> Based on your explicit consent</li>
            </ul>

            <p>
              You can withdraw your consent for non-necessary cookies at any time through your 
              <a href="/dashboard/settings?tab=cookies" className="text-blue-600 hover:underline">Cookie Preferences</a>.
            </p>
          </section>

          {/* International Users */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">International Compliance</h2>
            
            <h3 className="text-xl font-semibold">GDPR (European Union)</h3>
            <p>
              For users in the EU, we comply with the General Data Protection Regulation. You have the right to:
            </p>
            <ul>
              <li>Give or withdraw consent for cookie use</li>
              <li>Access information about cookies we use</li>
              <li>Request deletion of cookie data</li>
              <li>Object to cookie processing</li>
            </ul>

            <h3 className="text-xl font-semibold">CCPA (California)</h3>
            <p>
              For California residents, we comply with the California Consumer Privacy Act. This includes:
            </p>
            <ul>
              <li>Right to know what cookies collect personal information</li>
              <li>Right to delete cookie data</li>
              <li>Right to opt-out of sale of personal information</li>
            </ul>
          </section>

          {/* Updates to Policy */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Updates to This Policy</h2>
            
            <p>
              We may update this Cookie Policy from time to time to reflect changes in our practices or 
              for other operational, legal, or regulatory reasons. We will notify you of any material 
              changes by posting the new policy on this page.
            </p>

            <p>
              We recommend checking this page periodically to stay informed about our use of cookies.
            </p>
          </section>

          {/* Contact Information */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Questions About Cookies</h2>
            
            <p>
              If you have questions about our use of cookies or this Cookie Policy, please contact us:
            </p>

            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-2">Cookie Questions</h4>
                  <p className="text-sm">
                    Email: cookies@base-app-store.com<br />
                    Subject: Cookie Policy Inquiry
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Privacy Officer</h4>
                  <p className="text-sm">
                    Email: privacy@base-app-store.com<br />
                    For privacy-related concerns
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Quick Links */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Quick Links</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <a
                href="/dashboard/settings?tab=cookies"
                className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors text-decoration-none"
              >
                <div className="font-semibold text-blue-900 dark:text-blue-100">Cookie Settings</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">Manage your preferences</div>
              </a>
              <a
                href="/privacy"
                className="p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/50 transition-colors text-decoration-none"
              >
                <div className="font-semibold text-green-900 dark:text-green-100">Privacy Policy</div>
                <div className="text-sm text-green-700 dark:text-green-300">Full privacy practices</div>
              </a>
              <a
                href="/data-rights"
                className="p-4 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-950/50 transition-colors text-decoration-none"
              >
                <div className="font-semibold text-purple-900 dark:text-purple-100">Data Rights</div>
                <div className="text-sm text-purple-700 dark:text-purple-300">Exercise your rights</div>
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}