import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";

interface GetIntegrationDocumentationRequest {
  platform?: Query<'web' | 'mobile' | 'desktop'>;
  language?: Query<'javascript' | 'typescript' | 'python' | 'java' | 'csharp' | 'php'>;
}

interface CodeExample {
  title: string;
  description: string;
  code: string;
  language: string;
}

interface SDKInfo {
  name: string;
  version: string;
  platform: string;
  downloadUrl: string;
  documentation: string;
  examples: CodeExample[];
}

interface IntegrationDocumentation {
  overview: string;
  quickStart: CodeExample[];
  sdks: SDKInfo[];
  apiReference: {
    endpoint: string;
    method: string;
    description: string;
    parameters: Record<string, any>;
    example: CodeExample;
  }[];
  troubleshooting: {
    issue: string;
    solution: string;
  }[];
}

// Gets integration documentation and SDK information
export const getIntegrationDocumentation = api<GetIntegrationDocumentationRequest, IntegrationDocumentation>(
  { expose: true, method: "GET", path: "/integration/documentation" },
  async (request) => {
    const platform = request.platform || 'web';
    const language = request.language || 'javascript';

    // Generate platform-specific documentation
    const documentation: IntegrationDocumentation = {
      overview: `
# LicenseGuard Integration Guide

LicenseGuard provides a comprehensive licensing system with anti-piracy protection, device fingerprinting, and real-time validation. This guide will help you integrate LicenseGuard into your ${platform} application.

## Key Features
- Real-time license validation
- Device fingerprinting and limits
- Domain validation (web apps)
- Offline validation support
- Comprehensive analytics
- Anti-piracy protection

## Getting Started
Follow the quick start guide below to integrate LicenseGuard into your application in minutes.
      `,
      quickStart: getQuickStartExamples(platform, language),
      sdks: getSDKInfo(platform),
      apiReference: getAPIReference(),
      troubleshooting: getTroubleshootingGuide()
    };

    return documentation;
  }
);

function getQuickStartExamples(platform: string, language: string): CodeExample[] {
  const examples: CodeExample[] = [];

  if (platform === 'web') {
    if (language === 'javascript' || language === 'typescript') {
      examples.push({
        title: "Basic License Validation",
        description: "Validate a license key on application startup",
        language: language,
        code: `
// Install the LicenseGuard SDK
// npm install @licenseguard/web-sdk

import { LicenseGuard } from '@licenseguard/web-sdk';

const licenseGuard = new LicenseGuard({
  appKey: 'YOUR_APP_KEY',
  apiUrl: 'https://your-api-url.com'
});

async function validateLicense() {
  try {
    const result = await licenseGuard.validate({
      licenseKey: 'YOUR_LICENSE_KEY',
      domain: window.location.hostname
    });

    if (result.valid) {
      console.log('License is valid!', result.license);
      // Initialize your application
      initializeApp(result.features);
    } else {
      console.error('License validation failed:', result.error);
      // Show error message to user
      showLicenseError(result.error);
    }
  } catch (error) {
    console.error('Validation error:', error);
  }
}

// Call validation on app startup
validateLicense();
        `
      });

      examples.push({
        title: "Device Fingerprinting",
        description: "Generate and use device fingerprints for anti-piracy protection",
        language: language,
        code: `
import { LicenseGuard, DeviceFingerprint } from '@licenseguard/web-sdk';

const licenseGuard = new LicenseGuard({
  appKey: 'YOUR_APP_KEY',
  apiUrl: 'https://your-api-url.com'
});

async function validateWithFingerprint() {
  // Generate device fingerprint
  const fingerprint = await DeviceFingerprint.generate({
    includeCanvas: true,
    includeWebGL: true,
    includeAudio: true
  });

  const result = await licenseGuard.validate({
    licenseKey: 'YOUR_LICENSE_KEY',
    domain: window.location.hostname,
    fingerprint: fingerprint.hash,
    deviceInfo: {
      userAgent: navigator.userAgent,
      screen: \`\${screen.width}x\${screen.height}\`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language
    }
  });

  return result;
}
        `
      });
    }
  } else if (platform === 'mobile') {
    examples.push({
      title: "React Native Integration",
      description: "Integrate LicenseGuard in React Native applications",
      language: 'javascript',
      code: `
// Install the LicenseGuard React Native SDK
// npm install @licenseguard/react-native-sdk

import { LicenseGuard } from '@licenseguard/react-native-sdk';
import DeviceInfo from 'react-native-device-info';

const licenseGuard = new LicenseGuard({
  appKey: 'YOUR_APP_KEY',
  apiUrl: 'https://your-api-url.com'
});

async function validateLicense() {
  try {
    // Generate device fingerprint
    const deviceInfo = {
      deviceId: await DeviceInfo.getUniqueId(),
      brand: await DeviceInfo.getBrand(),
      model: await DeviceInfo.getModel(),
      systemVersion: await DeviceInfo.getSystemVersion(),
      appVersion: await DeviceInfo.getVersion(),
      platform: Platform.OS
    };

    const fingerprint = await licenseGuard.generateFingerprint(deviceInfo);

    const result = await licenseGuard.validate({
      licenseKey: 'YOUR_LICENSE_KEY',
      fingerprint: fingerprint,
      deviceInfo: deviceInfo
    });

    if (result.valid) {
      // License is valid, proceed with app initialization
      return result;
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('License validation failed:', error);
    throw error;
  }
}
      `
    });
  }

  return examples;
}

function getSDKInfo(platform: string): SDKInfo[] {
  const sdks: SDKInfo[] = [];

  if (platform === 'web') {
    sdks.push({
      name: "LicenseGuard Web SDK",
      version: "1.0.0",
      platform: "Web",
      downloadUrl: "https://cdn.licenseguard.com/web-sdk/v1.0.0/licenseguard.min.js",
      documentation: "https://docs.licenseguard.com/web-sdk",
      examples: [
        {
          title: "CDN Integration",
          description: "Include LicenseGuard via CDN",
          language: "html",
          code: `<script src="https://cdn.licenseguard.com/web-sdk/v1.0.0/licenseguard.min.js"></script>
<script>
  const licenseGuard = new LicenseGuard.Client({
    appKey: 'YOUR_APP_KEY',
    apiUrl: 'https://your-api-url.com'
  });
</script>`
        }
      ]
    });

    sdks.push({
      name: "LicenseGuard NPM Package",
      version: "1.0.0",
      platform: "Node.js/Web",
      downloadUrl: "https://www.npmjs.com/package/@licenseguard/web-sdk",
      documentation: "https://docs.licenseguard.com/npm-sdk",
      examples: [
        {
          title: "NPM Installation",
          description: "Install via NPM",
          language: "bash",
          code: "npm install @licenseguard/web-sdk"
        }
      ]
    });
  } else if (platform === 'mobile') {
    sdks.push({
      name: "LicenseGuard React Native SDK",
      version: "1.0.0",
      platform: "React Native",
      downloadUrl: "https://www.npmjs.com/package/@licenseguard/react-native-sdk",
      documentation: "https://docs.licenseguard.com/react-native-sdk",
      examples: [
        {
          title: "Installation",
          description: "Install React Native SDK",
          language: "bash",
          code: "npm install @licenseguard/react-native-sdk react-native-device-info"
        }
      ]
    });

    sdks.push({
      name: "LicenseGuard iOS SDK",
      version: "1.0.0",
      platform: "iOS",
      downloadUrl: "https://github.com/licenseguard/ios-sdk/releases",
      documentation: "https://docs.licenseguard.com/ios-sdk",
      examples: [
        {
          title: "CocoaPods Installation",
          description: "Install via CocoaPods",
          language: "ruby",
          code: "pod 'LicenseGuard', '~> 1.0'"
        }
      ]
    });

    sdks.push({
      name: "LicenseGuard Android SDK",
      version: "1.0.0",
      platform: "Android",
      downloadUrl: "https://github.com/licenseguard/android-sdk/releases",
      documentation: "https://docs.licenseguard.com/android-sdk",
      examples: [
        {
          title: "Gradle Installation",
          description: "Install via Gradle",
          language: "gradle",
          code: "implementation 'com.licenseguard:android-sdk:1.0.0'"
        }
      ]
    });
  }

  return sdks;
}

function getAPIReference() {
  return [
    {
      endpoint: "/license/validate",
      method: "POST",
      description: "Validates a license key with optional device fingerprinting",
      parameters: {
        licenseKey: { type: "string", required: true, description: "The license key to validate" },
        appKey: { type: "string", required: true, description: "Your application key" },
        domain: { type: "string", required: false, description: "Domain for web applications" },
        fingerprint: { type: "string", required: false, description: "Device fingerprint hash" },
        deviceInfo: { type: "object", required: false, description: "Device information object" }
      },
      example: {
        title: "License Validation Request",
        description: "Example API request for license validation",
        language: "javascript",
        code: `
const response = await fetch('/license/validate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    licenseKey: 'YOUR_LICENSE_KEY',
    appKey: 'YOUR_APP_KEY',
    domain: 'example.com',
    fingerprint: 'device_fingerprint_hash',
    deviceInfo: {
      userAgent: navigator.userAgent,
      screen: '1920x1080',
      timezone: 'America/New_York'
    }
  })
});

const result = await response.json();
console.log(result);
        `
      }
    },
    {
      endpoint: "/license/usage-stats",
      method: "GET",
      description: "Gets usage statistics for a license",
      parameters: {
        licenseKey: { type: "string", required: true, description: "The license key" },
        days: { type: "number", required: false, description: "Number of days to include (default: 30)" }
      },
      example: {
        title: "Usage Statistics Request",
        description: "Get license usage statistics",
        language: "javascript",
        code: `
const response = await fetch('/license/usage-stats?licenseKey=YOUR_LICENSE_KEY&days=30');
const stats = await response.json();
console.log(stats);
        `
      }
    }
  ];
}

function getTroubleshootingGuide() {
  return [
    {
      issue: "License validation returns 'invalid' error",
      solution: "Check that your license key is correct and hasn't expired. Ensure your application key matches the one configured for your license."
    },
    {
      issue: "Device limit exceeded error",
      solution: "The license has reached its maximum device limit. Remove unused devices from the customer portal or upgrade to a plan with higher device limits."
    },
    {
      issue: "Domain validation failed for web applications",
      solution: "Ensure the domain you're validating from is included in the allowed domains list for your application. Check for typos in the domain name."
    },
    {
      issue: "Network errors during validation",
      solution: "Implement retry logic with exponential backoff. Consider implementing offline validation for critical applications."
    },
    {
      issue: "Fingerprint generation fails",
      solution: "Ensure all required permissions are granted (camera, microphone for advanced fingerprinting). Fallback to basic fingerprinting if advanced features fail."
    },
    {
      issue: "License appears valid but features are restricted",
      solution: "Check the license plan features and ensure your application is checking the correct feature flags returned in the validation response."
    }
  ];
}
