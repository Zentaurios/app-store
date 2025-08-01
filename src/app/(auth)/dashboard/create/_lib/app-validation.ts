// Comprehensive app validation system for multi-platform deployment
import { Platform, AppType, GeneratedApp, ValidationResult, PlatformCompatibility } from '../_types/create-app-types';

export interface SecurityValidationResult {
  isSecure: boolean;
  vulnerabilities: SecurityVulnerability[];
  recommendations: string[];
}

export interface SecurityVulnerability {
  type: 'high' | 'medium' | 'low';
  description: string;
  fix: string;
  file?: string;
  line?: number;
}

export interface PerformanceValidationResult {
  score: number; // 0-100
  metrics: {
    bundleSize: number;
    loadTime: number;
    renderTime: number;
    memoryUsage: number;
  };
  optimizations: string[];
}

export interface AccessibilityValidationResult {
  score: number; // 0-100
  issues: AccessibilityIssue[];
  wcagCompliance: 'A' | 'AA' | 'AAA' | 'fail';
}

export interface AccessibilityIssue {
  severity: 'error' | 'warning' | 'info';
  rule: string;
  description: string;
  element?: string;
  fix: string;
}

export interface PlatformRequirement {
  platform: Platform;
  minFrameworkVersion?: string;
  requiredFeatures: string[];
  optionalFeatures: string[];
  limitations: string[];
  performance: {
    maxBundleSize: number; // KB
    maxLoadTime: number;   // ms
  };
}

// Platform requirements matrix
const PLATFORM_REQUIREMENTS: Record<Platform, PlatformRequirement> = {
  'base-app': {
    platform: 'base-app',
    minFrameworkVersion: 'Next.js 15.4.4',
    requiredFeatures: ['wallet-connect', 'base-integration'],
    optionalFeatures: ['web3-auth', 'smart-contracts', 'defi-tools'],
    limitations: [],
    performance: {
      maxBundleSize: 2048, // 2MB
      maxLoadTime: 3000    // 3s
    }
  },
  'farcaster': {
    platform: 'farcaster',
    minFrameworkVersion: 'Next.js 15.4.4',
    requiredFeatures: ['farcaster-frame', 'server-actions'],
    optionalFeatures: ['cast-actions', 'composer-actions'],
    limitations: ['no-client-side-storage', 'limited-bundle-size'],
    performance: {
      maxBundleSize: 512,  // 512KB
      maxLoadTime: 1500    // 1.5s
    }
  },
  'telegram': {
    platform: 'telegram',
    minFrameworkVersion: 'Next.js 15.4.4',
    requiredFeatures: ['telegram-web-app', 'telegram-auth'],
    optionalFeatures: ['haptic-feedback', 'closing-behavior'],
    limitations: ['restricted-domains', 'limited-api-access'],
    performance: {
      maxBundleSize: 1024, // 1MB
      maxLoadTime: 2000    // 2s
    }
  },
  'pwa': {
    platform: 'pwa',
    minFrameworkVersion: 'Next.js 15.4.4',
    requiredFeatures: ['service-worker', 'manifest', 'offline-support'],
    optionalFeatures: ['push-notifications', 'background-sync'],
    limitations: [],
    performance: {
      maxBundleSize: 4096, // 4MB
      maxLoadTime: 2500    // 2.5s
    }
  }
};

// Security patterns to check for
const SECURITY_PATTERNS = {
  vulnerabilities: [
    {
      pattern: /dangerouslySetInnerHTML/g,
      type: 'high' as const,
      description: 'Potential XSS vulnerability',
      fix: 'Use proper React rendering or sanitize HTML content'
    },
    {
      pattern: /eval\(/g,
      type: 'high' as const,
      description: 'Use of eval() function',
      fix: 'Replace eval() with safer alternatives'
    },
    {
      pattern: /innerHTML\s*=/g,
      type: 'medium' as const,
      description: 'Direct innerHTML manipulation',
      fix: 'Use textContent or proper DOM methods'
    },
    {
      pattern: /document\.write/g,
      type: 'medium' as const,
      description: 'Use of document.write',
      fix: 'Use modern DOM manipulation methods'
    },
    {
      pattern: /localStorage\.|sessionStorage\./g,
      type: 'low' as const,
      description: 'Browser storage usage',
      fix: 'Consider security implications and validate stored data'
    }
  ],
  requiredHeaders: [
    'Content-Security-Policy',
    'X-Frame-Options',
    'X-Content-Type-Options',
    'Referrer-Policy'
  ]
};

export class AppValidationSystem {
  /**
   * Comprehensive validation of an app for multi-platform deployment
   */
  static async validateApp(
    app: GeneratedApp, 
    selectedPlatforms: Platform[], 
    appType: AppType
  ): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // 1. Platform compatibility validation
      const compatibilityResults = await this.validatePlatformCompatibility(
        selectedPlatforms, 
        appType
      );
      
      compatibilityResults.forEach(result => {
        if (!result.compatible && result.reason) {
          errors.push(`${result.platform}: ${result.reason}`);
        }
      });

      // 2. Code structure validation
      if (app.files && app.files.length > 0) {
        const codeValidation = await this.validateCodeStructure(app.files);
        errors.push(...codeValidation.errors);
        warnings.push(...codeValidation.warnings);
      }

      // 3. Security validation
      const securityValidation = await this.validateSecurity(app.files || []);
      if (!securityValidation.isSecure) {
        securityValidation.vulnerabilities.forEach(vuln => {
          if (vuln.type === 'high') {
            errors.push(`Security: ${vuln.description}`);
          } else {
            warnings.push(`Security: ${vuln.description}`);
          }
        });
      }

      // 4. Performance validation
      const performanceValidation = await this.validatePerformance(app.files || []);
      if (performanceValidation.score < 70) {
        warnings.push(`Performance score is low (${performanceValidation.score}/100)`);
      }

      // 5. Platform-specific validations
      for (const platform of selectedPlatforms) {
        const platformValidation = await this.validateForPlatform(app, platform);
        errors.push(...platformValidation.errors);
        warnings.push(...platformValidation.warnings);
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings
      };

    } catch (error) {
      return {
        isValid: false,
        errors: [`Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        warnings
      };
    }
  }

  /**
   * Validate platform compatibility matrix
   */
  static async validatePlatformCompatibility(
    selectedPlatforms: Platform[], 
    appType: AppType
  ): Promise<PlatformCompatibility[]> {
    const results: PlatformCompatibility[] = [];

    for (const platform of selectedPlatforms) {
      let compatible = true;
      let reason = '';

      // Check app type compatibility
      const appTypeCompatibility = this.checkAppTypePlatformCompatibility(appType, platform);
      if (!appTypeCompatibility.compatible) {
        compatible = false;
        reason = appTypeCompatibility.reason;
      }

      // Check for conflicting platform combinations
      const conflictCheck = this.checkPlatformConflicts(selectedPlatforms);
      if (conflictCheck.hasConflicts) {
        compatible = false;
        reason = conflictCheck.reason;
      }

      results.push({
        platform,
        compatible,
        reason
      });
    }

    return results;
  }

  /**
   * Validate code structure and dependencies
   */
  static async validateCodeStructure(files: Array<{ name: string; content: string }>): Promise<{
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for required files
    const requiredFiles = ['package.json', 'next.config.js', 'app/layout.tsx'];
    for (const required of requiredFiles) {
      if (!files.find(f => f.name.includes(required))) {
        errors.push(`Missing required file: ${required}`);
      }
    }

    // Check package.json structure
    const packageJson = files.find(f => f.name.includes('package.json'));
    if (packageJson) {
      try {
        const pkg = JSON.parse(packageJson.content);
        
        // Check for required dependencies
        const requiredDeps = ['next', 'react', 'react-dom'];
        for (const dep of requiredDeps) {
          if (!pkg.dependencies?.[dep] && !pkg.devDependencies?.[dep]) {
            errors.push(`Missing required dependency: ${dep}`);
          }
        }

        // Check Next.js version
        const nextVersion = pkg.dependencies?.next || pkg.devDependencies?.next;
        if (nextVersion && !nextVersion.includes('15.')) {
          warnings.push(`Consider upgrading to Next.js 15.x for better compatibility`);
        }

        // Check for deprecated dependencies
        const deprecatedDeps = ['create-react-app', 'webpack-dev-server'];
        for (const dep of deprecatedDeps) {
          if (pkg.dependencies?.[dep] || pkg.devDependencies?.[dep]) {
            warnings.push(`Deprecated dependency detected: ${dep}`);
          }
        }

      } catch (error) {
        errors.push('Invalid package.json format');
      }
    }

    // Check TypeScript configuration
    const tsConfig = files.find(f => f.name.includes('tsconfig.json'));
    if (tsConfig) {
      try {
        const config = JSON.parse(tsConfig.content);
        if (!config.compilerOptions?.strict) {
          warnings.push('TypeScript strict mode is not enabled');
        }
      } catch (error) {
        warnings.push('Invalid tsconfig.json format');
      }
    }

    // Check for environment variables usage
    files.forEach(file => {
      if (file.content.includes('process.env.')) {
        const envMatches = file.content.match(/process\.env\.[A-Z_]+/g);
        if (envMatches) {
          envMatches.forEach(match => {
            if (!match.includes('NEXT_PUBLIC_') && file.name.includes('components/')) {
              warnings.push(`Client-side environment variable usage in ${file.name}: ${match}`);
            }
          });
        }
      }
    });

    return { errors, warnings };
  }

  /**
   * Security validation of app code
   */
  static async validateSecurity(files: Array<{ name: string; content: string }>): Promise<SecurityValidationResult> {
    const vulnerabilities: SecurityVulnerability[] = [];
    const recommendations: string[] = [];

    files.forEach(file => {
      // Check for security vulnerabilities
      SECURITY_PATTERNS.vulnerabilities.forEach(pattern => {
        const matches = file.content.match(pattern.pattern);
        if (matches) {
          vulnerabilities.push({
            type: pattern.type,
            description: `${pattern.description} in ${file.name}`,
            fix: pattern.fix,
            file: file.name
          });
        }
      });

      // Check for hardcoded secrets
      const secretPatterns = [
        /(?:password|pwd|secret|key|token)\s*[:=]\s*["']([^"'\s]{8,})["']/gi,
        /(?:api[_-]?key|apikey)\s*[:=]\s*["']([^"'\s]{16,})["']/gi,
        /(sk_live_[a-zA-Z0-9]{24,})/g, // Stripe live keys
        /(pk_live_[a-zA-Z0-9]{24,})/g  // Stripe public keys
      ];

      secretPatterns.forEach(pattern => {
        const matches = file.content.match(pattern);
        if (matches) {
          vulnerabilities.push({
            type: 'high',
            description: `Potential hardcoded secret in ${file.name}`,
            fix: 'Move secrets to environment variables',
            file: file.name
          });
        }
      });
    });

    // Check Next.js configuration for security headers
    const nextConfig = files.find(f => f.name.includes('next.config.js'));
    if (nextConfig) {
      SECURITY_PATTERNS.requiredHeaders.forEach(header => {
        if (!nextConfig.content.includes(header)) {
          recommendations.push(`Add ${header} security header to Next.js config`);
        }
      });
    }

    return {
      isSecure: vulnerabilities.filter(v => v.type === 'high').length === 0,
      vulnerabilities,
      recommendations
    };
  }

  /**
   * Performance validation and optimization suggestions
   */
  static async validatePerformance(files: Array<{ name: string; content: string }>): Promise<PerformanceValidationResult> {
    let score = 100;
    const optimizations: string[] = [];
    const metrics = {
      bundleSize: 0,
      loadTime: 0,
      renderTime: 0,
      memoryUsage: 0
    };

    // Estimate bundle size
    const totalSize = files.reduce((sum, file) => sum + file.content.length, 0);
    metrics.bundleSize = Math.round(totalSize / 1024); // KB

    // Check for performance anti-patterns
    files.forEach(file => {
      // Large inline data
      if (file.content.length > 50000) {
        score -= 10;
        optimizations.push(`Consider code splitting for large file: ${file.name}`);
      }

      // Inefficient React patterns
      if (file.content.includes('useEffect(() => {') && file.content.includes('setInterval')) {
        score -= 5;
        optimizations.push(`Review useEffect with setInterval in ${file.name}`);
      }

      // Missing React.memo for components
      if (file.name.includes('components/') && !file.content.includes('React.memo') && file.content.includes('export default')) {
        score -= 3;
        optimizations.push(`Consider React.memo for component: ${file.name}`);
      }

      // Large imports
      const importMatches = file.content.match(/import\s+.*\s+from\s+["']([^"']+)["']/g);
      if (importMatches) {
        const heavyLibraries = ['lodash', 'moment', 'antd'];
        importMatches.forEach(importLine => {
          heavyLibraries.forEach(lib => {
            if (importLine.includes(lib) && !importLine.includes('/')) {
              score -= 5;
              optimizations.push(`Use tree shaking for ${lib} imports`);
            }
          });
        });
      }

      // Missing image optimization
      if (file.content.includes('<img') && !file.content.includes('next/image')) {
        score -= 5;
        optimizations.push(`Use Next.js Image component for better performance`);
      }
    });

    // Check for Next.js optimizations
    const nextConfig = files.find(f => f.name.includes('next.config.js'));
    if (nextConfig) {
      if (!nextConfig.content.includes('experimental')) {
        optimizations.push('Consider enabling Next.js experimental features for better performance');
      }
      if (!nextConfig.content.includes('compress')) {
        optimizations.push('Enable compression in Next.js config');
      }
    }

    return {
      score: Math.max(0, score),
      metrics,
      optimizations
    };
  }

  /**
   * Platform-specific validation
   */
  static async validateForPlatform(app: GeneratedApp, platform: Platform): Promise<{
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const requirement = PLATFORM_REQUIREMENTS[platform];
    const files = app.files || [];

    // Check bundle size requirements
    const totalSize = files.reduce((sum, file) => sum + file.content.length, 0) / 1024; // KB
    if (totalSize > requirement.performance.maxBundleSize) {
      errors.push(`Bundle size (${Math.round(totalSize)}KB) exceeds ${platform} limit (${requirement.performance.maxBundleSize}KB)`);
    }

    // Platform-specific validations
    switch (platform) {
      case 'farcaster':
        await this.validateFarcasterFrame(files, errors, warnings);
        break;
      case 'telegram':
        await this.validateTelegramMiniApp(files, errors, warnings);
        break;
      case 'base-app':
        await this.validateBaseApp(files, errors, warnings);
        break;
      case 'pwa':
        await this.validatePWA(files, errors, warnings);
        break;
    }

    return { errors, warnings };
  }

  /**
   * Farcaster Frame specific validation
   */
  static async validateFarcasterFrame(files: Array<{ name: string; content: string }>, errors: string[], warnings: string[]): Promise<void> {
    // Check for frame metadata
    const hasFrameMetadata = files.some(file => 
      file.content.includes('fc:frame') || file.content.includes('og:image')
    );
    
    if (!hasFrameMetadata) {
      errors.push('Farcaster frame requires proper frame metadata');
    }

    // Check for POST handler
    const hasPostHandler = files.some(file => 
      file.name.includes('route.ts') && file.content.includes('POST')
    );
    
    if (!hasPostHandler) {
      errors.push('Farcaster frame requires POST route handler');
    }

    // Check for client-side storage usage (not allowed)
    files.forEach(file => {
      if (file.content.includes('localStorage') || file.content.includes('sessionStorage')) {
        errors.push(`Client-side storage not allowed in Farcaster frames: ${file.name}`);
      }
    });
  }

  /**
   * Telegram Mini App specific validation
   */
  static async validateTelegramMiniApp(files: Array<{ name: string; content: string }>, errors: string[], warnings: string[]): Promise<void> {
    // Check for Telegram Web App integration
    const hasTelegramSDK = files.some(file => 
      file.content.includes('telegram') || file.content.includes('WebApp')
    );
    
    if (!hasTelegramSDK) {
      warnings.push('Consider integrating Telegram Web App SDK for better user experience');
    }

    // Check for HTTPS requirement
    const nextConfig = files.find(f => f.name.includes('next.config.js'));
    if (nextConfig && !nextConfig.content.includes('https')) {
      warnings.push('Telegram Mini Apps require HTTPS in production');
    }
  }

  /**
   * Base App specific validation
   */
  static async validateBaseApp(files: Array<{ name: string; content: string }>, errors: string[], warnings: string[]): Promise<void> {
    // Check for wallet connection
    const hasWalletIntegration = files.some(file => 
      file.content.includes('useAccount') || file.content.includes('wallet') || file.content.includes('Web3')
    );
    
    if (!hasWalletIntegration) {
      warnings.push('Consider adding wallet integration for Base ecosystem apps');
    }

    // Check for Base network configuration
    const hasBaseConfig = files.some(file => 
      file.content.includes('base') || file.content.includes('8453')
    );
    
    if (!hasBaseConfig) {
      warnings.push('Configure Base network for optimal user experience');
    }
  }

  /**
   * PWA specific validation
   */
  static async validatePWA(files: Array<{ name: string; content: string }>, errors: string[], warnings: string[]): Promise<void> {
    // Check for manifest file
    const hasManifest = files.some(file => 
      file.name.includes('manifest') || file.content.includes('manifest')
    );
    
    if (!hasManifest) {
      errors.push('PWA requires a web app manifest file');
    }

    // Check for service worker
    const hasServiceWorker = files.some(file => 
      file.name.includes('sw.') || file.content.includes('serviceWorker')
    );
    
    if (!hasServiceWorker) {
      errors.push('PWA requires a service worker for offline functionality');
    }

    // Check for HTTPS configuration
    const nextConfig = files.find(f => f.name.includes('next.config.js'));
    if (nextConfig && !nextConfig.content.includes('https')) {
      warnings.push('PWAs require HTTPS for all features to work properly');
    }
  }

  /**
   * Check app type compatibility with platform
   */
  static checkAppTypePlatformCompatibility(appType: AppType, platform: Platform): {
    compatible: boolean;
    reason: string;
  } {
    const incompatibleCombinations: Record<AppType, Platform[]> = {
      'web3-dapp': [], // Compatible with all platforms
      'social-app': [], // Compatible with all platforms
      'utility-app': [], // Compatible with all platforms
      'game': ['farcaster'], // Games may not work well in Farcaster frames
      'defi': [], // Compatible with all platforms
      'nft': [], // Compatible with all platforms
      'dao': ['farcaster'] // DAO tools may be too complex for frames
    };

    const incompatible = incompatibleCombinations[appType];
    if (incompatible && incompatible.includes(platform)) {
      return {
        compatible: false,
        reason: `${appType} apps are not recommended for ${platform} platform due to complexity/interaction limitations`
      };
    }

    return { compatible: true, reason: '' };
  }

  /**
   * Check for conflicting platform combinations
   */
  static checkPlatformConflicts(platforms: Platform[]): {
    hasConflicts: boolean;
    reason: string;
  } {
    // Define platform conflicts
    const conflicts: Record<string, string[]> = {
      // No current conflicts, but could be added
    };

    for (const [platform, conflictingPlatforms] of Object.entries(conflicts)) {
      if (platforms.includes(platform as Platform)) {
        const hasConflict = conflictingPlatforms.some(cp => 
          platforms.includes(cp as Platform)
        );
        if (hasConflict) {
          return {
            hasConflicts: true,
            reason: `${platform} conflicts with ${conflictingPlatforms.join(', ')}`
          };
        }
      }
    }

    return { hasConflicts: false, reason: '' };
  }

  /**
   * Get platform-specific deployment requirements
   */
  static getPlatformRequirements(platform: Platform): PlatformRequirement {
    return PLATFORM_REQUIREMENTS[platform];
  }
}
