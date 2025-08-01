import { Metadata } from 'next';
import { Shield, Database, Cookie, Eye, Lock, Globe } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | Base App Store',
  description: 'Learn how we collect, use, and protect your personal information on the Base App Store.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Privacy Policy</h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Effective Date: {new Date().toLocaleDateString()} • Last Updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* Introduction */}
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-blue-900 dark:text-blue-100 mt-0 mb-3">
              Your Privacy Matters
            </h2>
            <p className="text-blue-800 dark:text-blue-200 mb-0">
              At Base App Store, we believe in transparency and user control. This policy explains how we collect, 
              use, and protect your personal information when you use our platform to discover, create, and deploy 
              decentralized applications on Base.
            </p>
          </div>

          {/* Information We Collect */}
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Database className="w-6 h-6 text-purple-600" />
              <h2 className="text-2xl font-bold text-foreground mt-0">Information We Collect</h2>
            </div>

            <h3 className="text-xl font-semibold">Account Information</h3>
            <ul>
              <li><strong>Wallet Address:</strong> Your Base wallet address for authentication and transactions</li>
              <li><strong>Profile Data:</strong> Username, display name, and optional profile information</li>
              <li><strong>Email Address:</strong> For account verification and important notifications (optional)</li>
            </ul>

            <h3 className="text-xl font-semibold">Usage Information</h3>
            <ul>
              <li><strong>App Interactions:</strong> Apps you view, create, or deploy through our platform</li>
              <li><strong>Technical Data:</strong> IP address, browser type, device information, and session data</li>
              <li><strong>Analytics:</strong> How you navigate and interact with our platform (only if consented)</li>
            </ul>

            <h3 className="text-xl font-semibold">Blockchain Data</h3>
            <ul>
              <li><strong>Transaction History:</strong> On-chain transactions related to app deployments</li>
              <li><strong>Smart Contract Interactions:</strong> Your interactions with deployed applications</li>
              <li><strong>Wallet Connections:</strong> Connection history and preferences</li>
            </ul>
          </section>

          {/* How We Use Information */}
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Eye className="w-6 h-6 text-green-600" />
              <h2 className="text-2xl font-bold text-foreground mt-0">How We Use Your Information</h2>
            </div>

            <h3 className="text-xl font-semibold">Platform Operation</h3>
            <ul>
              <li>Authenticate your identity and maintain your session</li>
              <li>Process app creation, deployment, and management requests</li>
              <li>Provide customer support and respond to inquiries</li>
              <li>Ensure platform security and prevent fraud</li>
            </ul>

            <h3 className="text-xl font-semibold">Service Improvement</h3>
            <ul>
              <li>Analyze usage patterns to improve platform functionality</li>
              <li>Develop new features based on user needs</li>
              <li>Optimize performance and user experience</li>
            </ul>

            <h3 className="text-xl font-semibold">Communication</h3>
            <ul>
              <li>Send important security alerts and platform updates</li>
              <li>Notify you about app deployment status and events</li>
              <li>Share relevant product announcements (with your consent)</li>
            </ul>
          </section>

          {/* Data Sharing */}
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Globe className="w-6 h-6 text-orange-600" />
              <h2 className="text-2xl font-bold text-foreground mt-0">Data Sharing and Disclosure</h2>
            </div>

            <h3 className="text-xl font-semibold">We Never Sell Your Data</h3>
            <p>
              Base App Store does not sell, rent, or trade your personal information to third parties for their 
              marketing purposes.
            </p>

            <h3 className="text-xl font-semibold">Limited Sharing</h3>
            <p>We may share your information in these specific circumstances:</p>
            <ul>
              <li><strong>Service Providers:</strong> Trusted third parties who help operate our platform (e.g., hosting, analytics)</li>
              <li><strong>Legal Requirements:</strong> When required by law, court order, or to protect our rights</li>
              <li><strong>Safety:</strong> To protect the safety of our users or the public</li>
              <li><strong>Business Transfer:</strong> In connection with a merger, acquisition, or sale of assets</li>
            </ul>

            <h3 className="text-xl font-semibold">Blockchain Transparency</h3>
            <p>
              Information recorded on the Base blockchain (such as wallet addresses and transaction hashes) 
              is publicly visible by design. This is inherent to blockchain technology and not controlled by us.
            </p>
          </section>

          {/* Cookies and Tracking */}
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Cookie className="w-6 h-6 text-amber-600" />
              <h2 className="text-2xl font-bold text-foreground mt-0">Cookies and Tracking</h2>
            </div>

            <p>
              We use cookies and similar technologies to enhance your experience. You have full control over 
              these through our <a href="/cookies" className="text-blue-600 hover:underline">Cookie Preferences</a>.
            </p>

            <h3 className="text-xl font-semibold">Types of Cookies</h3>
            <ul>
              <li><strong>Essential:</strong> Required for platform functionality (always active)</li>
              <li><strong>Functional:</strong> Remember your preferences and settings</li>
              <li><strong>Analytics:</strong> Help us understand how the platform is used</li>
              <li><strong>Marketing:</strong> Deliver relevant content and measure campaign effectiveness</li>
            </ul>
          </section>

          {/* Your Rights */}
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-6 h-6 text-red-600" />
              <h2 className="text-2xl font-bold text-foreground mt-0">Your Privacy Rights</h2>
            </div>

            <p>You have the following rights regarding your personal information:</p>

            <h3 className="text-xl font-semibold">Access and Portability</h3>
            <ul>
              <li>Request a copy of your personal data</li>
              <li>Export your data in machine-readable formats</li>
              <li>View your activity log and data processing history</li>
            </ul>

            <h3 className="text-xl font-semibold">Control and Correction</h3>
            <ul>
              <li>Update or correct your account information</li>
              <li>Manage your cookie and privacy preferences</li>
              <li>Opt out of marketing communications</li>
            </ul>

            <h3 className="text-xl font-semibold">Deletion and Restriction</h3>
            <ul>
              <li>Request deletion of your account and associated data</li>
              <li>Restrict processing of your personal information</li>
              <li>Withdraw consent for optional data processing</li>
            </ul>

            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mt-6">
              <p className="mb-0">
                <strong>Exercise Your Rights:</strong> Visit your <a href="/dashboard/settings" className="text-blue-600 hover:underline">Settings page</a> to 
                manage your privacy preferences, export your data, or request account deletion.
              </p>
            </div>
          </section>

          {/* Data Security */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Data Security</h2>
            
            <p>
              We implement industry-standard security measures to protect your personal information:
            </p>

            <ul>
              <li><strong>Encryption:</strong> Data in transit and at rest is encrypted using strong algorithms</li>
              <li><strong>Access Controls:</strong> Strict access controls and authentication for our systems</li>
              <li><strong>Regular Audits:</strong> Routine security assessments and vulnerability testing</li>
              <li><strong>Incident Response:</strong> Comprehensive procedures for security incident management</li>
            </ul>

            <p>
              However, no internet transmission is completely secure. While we strive to protect your data, 
              we cannot guarantee absolute security.
            </p>
          </section>

          {/* International Users */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">International Users</h2>
            
            <p>
              Base App Store operates globally. By using our platform, you consent to the transfer and 
              processing of your information in the United States and other countries where we operate.
            </p>

            <h3 className="text-xl font-semibold">GDPR Compliance</h3>
            <p>
              For users in the European Union, we comply with the General Data Protection Regulation (GDPR). 
              Our lawful basis for processing your data includes:
            </p>
            <ul>
              <li><strong>Contract:</strong> To provide our services to you</li>
              <li><strong>Legitimate Interest:</strong> To improve our platform and ensure security</li>
              <li><strong>Consent:</strong> For optional features like analytics and marketing</li>
            </ul>
          </section>

          {/* Children's Privacy */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Children's Privacy</h2>
            
            <p>
              Base App Store is not intended for children under 13 years of age. We do not knowingly 
              collect personal information from children under 13. If you become aware that a child 
              has provided us with personal information, please contact us immediately.
            </p>
          </section>

          {/* Changes to Policy */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Changes to This Policy</h2>
            
            <p>
              We may update this privacy policy from time to time. We will notify you of any material 
              changes by posting the new policy on this page and updating the "Last Updated" date. 
              We encourage you to review this policy periodically.
            </p>
          </section>

          {/* Contact Information */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Contact Us</h2>
            
            <p>
              If you have any questions about this Privacy Policy or our data practices, please contact us:
            </p>

            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-2">General Inquiries</h4>
                  <p className="text-sm">
                    Email: privacy@base-app-store.com<br />
                    Response time: Within 48 hours
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Data Protection Officer</h4>
                  <p className="text-sm">
                    Email: dpo@base-app-store.com<br />
                    For GDPR and privacy rights requests
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}