import { Metadata } from 'next';
import { Scale, Download, Trash2, Eye, Edit, Shield, Mail, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Data Rights | Base App Store',
  description: 'Learn about your data rights and how to exercise them on the Base App Store.',
};

export default function DataRightsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
              <Scale className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Your Data Rights</h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Understanding and exercising your privacy rights on the Base App Store
          </p>
        </div>

        {/* Introduction */}
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <div className="bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-purple-900 dark:text-purple-100 mt-0 mb-3">
              ⚖️ Your Rights Matter
            </h2>
            <p className="text-purple-800 dark:text-purple-200 mb-0">
              You have important rights over your personal data. We're committed to making it easy for you 
              to understand and exercise these rights. This page explains what rights you have and how to use them.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <a
              href="/dashboard/settings?tab=data"
              className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors text-decoration-none"
            >
              <Download className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-semibold text-blue-900 dark:text-blue-100">Export Your Data</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">Download your personal information</div>
              </div>
            </a>
            <a
              href="/dashboard/settings?tab=general"
              className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/50 transition-colors text-decoration-none"
            >
              <Edit className="w-5 h-5 text-green-600" />
              <div>
                <div className="font-semibold text-green-900 dark:text-green-100">Update Your Information</div>
                <div className="text-sm text-green-700 dark:text-green-300">Correct or modify your data</div>
              </div>
            </a>
          </div>

          {/* Core Rights */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Your Core Rights</h2>
            
            <div className="space-y-6">
              {/* Right to Access */}
              <div className="border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Eye className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Access</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to know what personal data we have about you and how we use it.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">What you can access:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Your account information and profile data</li>
                        <li>• App creation and deployment history</li>
                        <li>• Security settings and activity logs</li>
                        <li>• Cookie preferences and consent history</li>
                        <li>• Communication preferences and history</li>
                      </ul>
                    </div>
                    <a
                      href="/dashboard/settings?tab=data"
                      className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      Export My Data
                    </a>
                  </div>
                </div>
              </div>

              {/* Right to Rectification */}
              <div className="border border-green-200 dark:border-green-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Edit className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Rectification</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to correct or update any inaccurate or incomplete personal data.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">What you can update:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Profile information (username, email, bio)</li>
                        <li>• Communication preferences</li>
                        <li>• Security and privacy settings</li>
                        <li>• App metadata and descriptions</li>
                      </ul>
                    </div>
                    <a
                      href="/dashboard/settings"
                      className="inline-block mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                    >
                      Update Settings
                    </a>
                  </div>
                </div>
              </div>

              {/* Right to Erasure */}
              <div className="border border-red-200 dark:border-red-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Erasure ("Right to be Forgotten")</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to request deletion of your personal data under certain circumstances.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">What gets deleted:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Your account and profile information</li>
                        <li>• App creation history and metadata</li>
                        <li>• Activity logs and analytics data</li>
                        <li>• Communication history and preferences</li>
                      </ul>
                      <h4 className="font-medium mt-3">Important note:</h4>
                      <p className="text-sm text-muted-foreground">
                        Blockchain transactions and deployed apps cannot be deleted due to the immutable nature of blockchain technology.
                      </p>
                    </div>
                    <a
                      href="/dashboard/settings?tab=data"
                      className="inline-block mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                    >
                      Request Account Deletion
                    </a>
                  </div>
                </div>
              </div>

              {/* Right to Portability */}
              <div className="border border-purple-200 dark:border-purple-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Download className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Data Portability</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to receive your personal data in a structured, machine-readable format.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">Available formats:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• JSON (JavaScript Object Notation)</li>
                        <li>• CSV (Comma-Separated Values)</li>
                        <li>• XML (Extensible Markup Language)</li>
                      </ul>
                      <h4 className="font-medium mt-3">Export options:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Complete profile data</li>
                        <li>• Specific data categories</li>
                        <li>• Date range filtered exports</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right to Restrict Processing */}
              <div className="border border-orange-200 dark:border-orange-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Shield className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Restrict Processing</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to limit how we process your personal data in certain situations.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">When you can restrict processing:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• You contest the accuracy of your personal data</li>
                        <li>• The processing is unlawful but you prefer restriction over deletion</li>
                        <li>• We no longer need the data but you need it for legal claims</li>
                        <li>• You've objected to processing and we're verifying whether our grounds override yours</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right to Object */}
              <div className="border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Scale className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-foreground mb-2">Right to Object</h3>
                    <p className="text-muted-foreground mb-4">
                      You have the right to object to certain types of processing of your personal data.
                    </p>
                    <div className="space-y-2">
                      <h4 className="font-medium">What you can object to:</h4>
                      <ul className="text-sm space-y-1">
                        <li>• Processing for direct marketing purposes</li>
                        <li>• Processing based on legitimate interests</li>
                        <li>• Processing for profiling related to direct marketing</li>
                        <li>• Processing for scientific/historical research or statistics</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* How to Exercise Rights */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">How to Exercise Your Rights</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Self-Service Options */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Self-Service Options</h3>
                <div className="space-y-3">
                  <a
                    href="/dashboard/settings"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Edit className="w-4 h-4 text-gray-600" />
                    <div>
                      <div className="font-medium text-sm">Account Settings</div>
                      <div className="text-xs text-muted-foreground">Update profile and preferences</div>
                    </div>
                  </a>
                  <a
                    href="/dashboard/settings?tab=privacy"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Shield className="w-4 h-4 text-gray-600" />
                    <div>
                      <div className="font-medium text-sm">Privacy Controls</div>
                      <div className="text-xs text-muted-foreground">Manage data sharing and marketing</div>
                    </div>
                  </a>
                  <a
                    href="/dashboard/settings?tab=data"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Download className="w-4 h-4 text-gray-600" />
                    <div>
                      <div className="font-medium text-sm">Data Export</div>
                      <div className="text-xs text-muted-foreground">Download your information</div>
                    </div>
                  </a>
                </div>
              </div>

              {/* Contact Us */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Contact Our Team</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-sm">Data Protection Officer</div>
                      <div className="text-sm text-muted-foreground">dpo@base-app-store.com</div>
                      <div className="text-xs text-muted-foreground mt-1">For complex requests and GDPR inquiries</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-sm">Response Time</div>
                      <div className="text-sm text-muted-foreground">Within 30 days (GDPR)</div>
                      <div className="text-xs text-muted-foreground mt-1">Most requests processed within 72 hours</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Regional Rights */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Regional Privacy Laws</h2>
            
            <div className="space-y-6">
              {/* GDPR */}
              <div className="border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-foreground mb-3">🇪🇺 GDPR (European Union)</h3>
                <p className="text-muted-foreground mb-4">
                  If you're in the EU, you have enhanced rights under the General Data Protection Regulation.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Additional GDPR Rights:</h4>
                    <ul className="text-sm space-y-1">
                      <li>• Right not to be subject to automated decision-making</li>
                      <li>• Right to lodge a complaint with supervisory authority</li>
                      <li>• Right to withdraw consent at any time</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">GDPR Contact:</h4>
                    <p className="text-sm">
                      EU Representative: gdpr@base-app-store.com<br />
                      Supervisory Authority: Your local data protection authority
                    </p>
                  </div>
                </div>
              </div>

              {/* CCPA */}
              <div className="border border-purple-200 dark:border-purple-800 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-foreground mb-3">🇺🇸 CCPA (California)</h3>
                <p className="text-muted-foreground mb-4">
                  California residents have specific rights under the California Consumer Privacy Act.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">CCPA Rights:</h4>
                    <ul className="text-sm space-y-1">
                      <li>• Right to know what personal information is collected</li>
                      <li>• Right to delete personal information</li>
                      <li>• Right to opt-out of sale of personal information</li>
                      <li>• Right to non-discrimination</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">CCPA Notice:</h4>
                    <p className="text-sm">
                      We do not sell personal information.<br />
                      Submit requests via email or account settings.<br />
                      Verification required for requests.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Response Process */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Our Response Process</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 font-semibold text-sm">
                  1
                </div>
                <div>
                  <div className="font-medium">Request Received</div>
                  <div className="text-sm text-muted-foreground">We acknowledge your request within 24 hours</div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 font-semibold text-sm">
                  2
                </div>
                <div>
                  <div className="font-medium">Identity Verification</div>
                  <div className="text-sm text-muted-foreground">We verify your identity to protect your data</div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center text-yellow-600 font-semibold text-sm">
                  3
                </div>
                <div>
                  <div className="font-medium">Processing</div>
                  <div className="text-sm text-muted-foreground">We process your request according to applicable laws</div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center text-purple-600 font-semibold text-sm">
                  4
                </div>
                <div>
                  <div className="font-medium">Response</div>
                  <div className="text-sm text-muted-foreground">We provide the requested action or information</div>
                </div>
              </div>
            </div>
          </section>

          {/* Important Notes */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-foreground">Important Notes</h2>
            
            <div className="space-y-4">
              <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-2">Blockchain Limitations</h4>
                <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                  Due to the immutable nature of blockchain technology, some data (like transaction records and 
                  deployed smart contracts) cannot be deleted or modified once recorded on the Base blockchain.
                </p>
              </div>
              
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Identity Verification</h4>
                <p className="text-blue-800 dark:text-blue-200 text-sm">
                  To protect your privacy and prevent unauthorized access, we may need to verify your identity 
                  before processing certain requests. This may involve confirming your wallet signature or 
                  answering security questions.
                </p>
              </div>
              
              <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">Free of Charge</h4>
                <p className="text-green-800 dark:text-green-200 text-sm">
                  Exercising your data rights is free of charge. However, if requests are manifestly unfounded 
                  or excessive, we may charge a reasonable fee or refuse the request.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}