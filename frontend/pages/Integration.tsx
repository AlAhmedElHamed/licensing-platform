import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { 
  Code, 
  Copy, 
  Download, 
  Globe, 
  Smartphone, 
  Server, 
  Database,
  FileText,
  Book,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import backend from '~backend/client';

export function Integration() {
  const [selectedPlatform, setSelectedPlatform] = useState('wordpress');
  const [selectedApplication, setSelectedApplication] = useState<string>('');
  const { toast } = useToast();

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: () => backend.license.listApplications(),
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: `${label} copied to clipboard`,
    });
  };

  const selectedApp = applications?.applications.find(app => app.id.toString() === selectedApplication);

  const platforms = [
    { id: 'wordpress', name: 'WordPress', icon: Globe, description: 'Themes & Plugins' },
    { id: 'laravel', name: 'Laravel', icon: Server, description: 'PHP Framework' },
    { id: 'nodejs', name: 'Node.js', icon: Server, description: 'JavaScript Runtime' },
    { id: 'flutter', name: 'Flutter', icon: Smartphone, description: 'Mobile Apps' },
    { id: 'react', name: 'React', icon: Globe, description: 'Web Applications' },
    { id: 'php', name: 'PHP', icon: Server, description: 'General PHP' },
    { id: 'python', name: 'Python', icon: Server, description: 'Python Apps' },
    { id: 'csharp', name: 'C#', icon: Server, description: '.NET Applications' },
  ];

  const getCodeExample = (platform: string) => {
    const apiUrl = 'https://your-licenseguard-api.com'; // Replace with actual API URL
    const appKey = selectedApp?.appKey || 'YOUR_APP_KEY';
    const licenseKey = 'CUSTOMER_LICENSE_KEY';

    switch (platform) {
      case 'wordpress':
        return {
          title: 'WordPress Plugin/Theme Integration',
          files: [
            {
              name: 'license-validator.php',
              language: 'php',
              code: `<?php
/**
 * LicenseGuard WordPress Integration
 * 
 * Add this to your theme's functions.php or create a plugin
 */

class LicenseGuardValidator {
    private $api_url = '${apiUrl}';
    private $app_key = '${appKey}';
    private $license_key;
    
    public function __construct($license_key) {
        $this->license_key = $license_key;
    }
    
    /**
     * Validate license with LicenseGuard API
     */
    public function validate_license() {
        $validation_data = array(
            'licenseKey' => $this->license_key,
            'appKey' => $this->app_key,
            'domain' => $_SERVER['HTTP_HOST'],
            'fingerprint' => $this->generate_fingerprint(),
            'deviceInfo' => array(
                'userAgent' => $_SERVER['HTTP_USER_AGENT'],
                'ip' => $_SERVER['REMOTE_ADDR'],
                'wordpress_version' => get_bloginfo('version'),
                'php_version' => PHP_VERSION
            )
        );
        
        $response = wp_remote_post($this->api_url . '/license/validate', array(
            'headers' => array(
                'Content-Type' => 'application/json'
            ),
            'body' => json_encode($validation_data),
            'timeout' => 30
        ));
        
        if (is_wp_error($response)) {
            return array('valid' => false, 'error' => 'Connection failed');
        }
        
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        
        // Cache the result for 1 hour
        if ($data['valid']) {
            set_transient('licenseguard_validation_' . md5($this->license_key), $data, HOUR_IN_SECONDS);
        }
        
        return $data;
    }
    
    /**
     * Generate device fingerprint
     */
    private function generate_fingerprint() {
        $fingerprint_data = array(
            'domain' => $_SERVER['HTTP_HOST'],
            'server_software' => $_SERVER['SERVER_SOFTWARE'],
            'document_root' => $_SERVER['DOCUMENT_ROOT'],
            'wp_version' => get_bloginfo('version')
        );
        
        return hash('sha256', json_encode($fingerprint_data));
    }
    
    /**
     * Check if license is valid (with caching)
     */
    public function is_valid() {
        // Check cache first
        $cached = get_transient('licenseguard_validation_' . md5($this->license_key));
        if ($cached !== false) {
            return $cached['valid'];
        }
        
        $result = $this->validate_license();
        return $result['valid'];
    }
}

// Usage in your theme/plugin
function check_license_activation() {
    $license_key = get_option('your_plugin_license_key');
    
    if (empty($license_key)) {
        add_action('admin_notices', function() {
            echo '<div class="notice notice-error"><p>Please enter your license key to activate this plugin.</p></div>';
        });
        return false;
    }
    
    $validator = new LicenseGuardValidator($license_key);
    
    if (!$validator->is_valid()) {
        add_action('admin_notices', function() {
            echo '<div class="notice notice-error"><p>Invalid or expired license. Please check your license key.</p></div>';
        });
        return false;
    }
    
    return true;
}

// Hook into WordPress
add_action('init', 'check_license_activation');

// Admin settings page
function licenseguard_admin_menu() {
    add_options_page(
        'License Settings',
        'License Settings',
        'manage_options',
        'licenseguard-settings',
        'licenseguard_settings_page'
    );
}
add_action('admin_menu', 'licenseguard_admin_menu');

function licenseguard_settings_page() {
    if (isset($_POST['license_key'])) {
        update_option('your_plugin_license_key', sanitize_text_field($_POST['license_key']));
        echo '<div class="notice notice-success"><p>License key saved!</p></div>';
    }
    
    $license_key = get_option('your_plugin_license_key', '');
    ?>
    <div class="wrap">
        <h1>License Settings</h1>
        <form method="post">
            <table class="form-table">
                <tr>
                    <th scope="row">License Key</th>
                    <td>
                        <input type="text" name="license_key" value="<?php echo esc_attr($license_key); ?>" class="regular-text" />
                        <p class="description">Enter your LicenseGuard license key</p>
                    </td>
                </tr>
            </table>
            <?php submit_button('Save License Key'); ?>
        </form>
    </div>
    <?php
}
?>`
            }
          ]
        };

      case 'laravel':
        return {
          title: 'Laravel Application Integration',
          files: [
            {
              name: 'LicenseGuardService.php',
              language: 'php',
              code: `<?php

namespace App\\Services;

use Illuminate\\Support\\Facades\\Http;
use Illuminate\\Support\\Facades\\Cache;
use Illuminate\\Support\\Facades\\Log;

class LicenseGuardService
{
    private $apiUrl = '${apiUrl}';
    private $appKey = '${appKey}';
    
    /**
     * Validate license with LicenseGuard API
     */
    public function validateLicense(string $licenseKey): array
    {
        // Check cache first (1 hour cache)
        $cacheKey = 'licenseguard_validation_' . md5($licenseKey);
        $cached = Cache::get($cacheKey);
        
        if ($cached !== null) {
            return $cached;
        }
        
        try {
            $response = Http::timeout(30)->post($this->apiUrl . '/license/validate', [
                'licenseKey' => $licenseKey,
                'appKey' => $this->appKey,
                'domain' => request()->getHost(),
                'fingerprint' => $this->generateFingerprint(),
                'deviceInfo' => [
                    'userAgent' => request()->userAgent(),
                    'ip' => request()->ip(),
                    'laravel_version' => app()->version(),
                    'php_version' => PHP_VERSION,
                    'server' => $_SERVER['SERVER_SOFTWARE'] ?? 'Unknown'
                ]
            ]);
            
            $data = $response->json();
            
            // Cache successful validations for 1 hour
            if ($data['valid'] ?? false) {
                Cache::put($cacheKey, $data, 3600);
            }
            
            return $data;
            
        } catch (\\Exception $e) {
            Log::error('LicenseGuard validation failed: ' . $e->getMessage());
            return ['valid' => false, 'error' => 'Connection failed'];
        }
    }
    
    /**
     * Generate device fingerprint
     */
    private function generateFingerprint(): string
    {
        $fingerprintData = [
            'domain' => request()->getHost(),
            'app_key' => config('app.key'),
            'laravel_version' => app()->version(),
            'server_software' => $_SERVER['SERVER_SOFTWARE'] ?? 'Unknown'
        ];
        
        return hash('sha256', json_encode($fingerprintData));
    }
    
    /**
     * Check if license is valid
     */
    public function isValid(string $licenseKey): bool
    {
        $result = $this->validateLicense($licenseKey);
        return $result['valid'] ?? false;
    }
    
    /**
     * Get license features
     */
    public function getLicenseFeatures(string $licenseKey): array
    {
        $result = $this->validateLicense($licenseKey);
        return $result['features'] ?? [];
    }
}`
            },
            {
              name: 'LicenseMiddleware.php',
              language: 'php',
              code: `<?php

namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use App\\Services\\LicenseGuardService;

class LicenseMiddleware
{
    private $licenseService;
    
    public function __construct(LicenseGuardService $licenseService)
    {
        $this->licenseService = $licenseService;
    }
    
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next)
    {
        $licenseKey = config('app.license_key');
        
        if (empty($licenseKey)) {
            return response()->json([
                'error' => 'License key not configured'
            ], 403);
        }
        
        if (!$this->licenseService->isValid($licenseKey)) {
            return response()->json([
                'error' => 'Invalid or expired license'
            ], 403);
        }
        
        return $next($request);
    }
}`
            },
            {
              name: 'config/licenseguard.php',
              language: 'php',
              code: `<?php

return [
    'api_url' => env('LICENSEGUARD_API_URL', '${apiUrl}'),
    'app_key' => env('LICENSEGUARD_APP_KEY', '${appKey}'),
    'license_key' => env('LICENSEGUARD_LICENSE_KEY'),
    'cache_duration' => env('LICENSEGUARD_CACHE_DURATION', 3600), // 1 hour
];`
            },
            {
              name: '.env (add these variables)',
              language: 'bash',
              code: `LICENSEGUARD_API_URL=${apiUrl}
LICENSEGUARD_APP_KEY=${appKey}
LICENSEGUARD_LICENSE_KEY=${licenseKey}`
            }
          ]
        };

      case 'nodejs':
        return {
          title: 'Node.js Application Integration',
          files: [
            {
              name: 'licenseGuard.js',
              language: 'javascript',
              code: `const axios = require('axios');
const crypto = require('crypto');

class LicenseGuardValidator {
    constructor(options = {}) {
        this.apiUrl = options.apiUrl || '${apiUrl}';
        this.appKey = options.appKey || '${appKey}';
        this.cache = new Map();
        this.cacheTimeout = options.cacheTimeout || 3600000; // 1 hour
    }
    
    /**
     * Validate license with LicenseGuard API
     */
    async validateLicense(licenseKey, additionalInfo = {}) {
        // Check cache first
        const cacheKey = \`validation_\${crypto.createHash('md5').update(licenseKey).digest('hex')}\`;
        const cached = this.cache.get(cacheKey);
        
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }
        
        try {
            const validationData = {
                licenseKey,
                appKey: this.appKey,
                domain: additionalInfo.domain || 'localhost',
                fingerprint: this.generateFingerprint(additionalInfo),
                deviceInfo: {
                    nodeVersion: process.version,
                    platform: process.platform,
                    arch: process.arch,
                    userAgent: additionalInfo.userAgent,
                    ip: additionalInfo.ip,
                    ...additionalInfo.deviceInfo
                }
            };
            
            const response = await axios.post(\`\${this.apiUrl}/license/validate\`, validationData, {
                timeout: 30000,
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            const data = response.data;
            
            // Cache successful validations
            if (data.valid) {
                this.cache.set(cacheKey, {
                    data,
                    timestamp: Date.now()
                });
            }
            
            return data;
            
        } catch (error) {
            console.error('LicenseGuard validation failed:', error.message);
            return { valid: false, error: 'Connection failed' };
        }
    }
    
    /**
     * Generate device fingerprint
     */
    generateFingerprint(additionalInfo = {}) {
        const fingerprintData = {
            domain: additionalInfo.domain || 'localhost',
            nodeVersion: process.version,
            platform: process.platform,
            arch: process.arch,
            appKey: this.appKey
        };
        
        return crypto.createHash('sha256').update(JSON.stringify(fingerprintData)).digest('hex');
    }
    
    /**
     * Check if license is valid
     */
    async isValid(licenseKey, additionalInfo = {}) {
        const result = await this.validateLicense(licenseKey, additionalInfo);
        return result.valid || false;
    }
    
    /**
     * Get license features
     */
    async getLicenseFeatures(licenseKey, additionalInfo = {}) {
        const result = await this.validateLicense(licenseKey, additionalInfo);
        return result.features || {};
    }
    
    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }
}

module.exports = LicenseGuardValidator;`
            },
            {
              name: 'middleware/licenseMiddleware.js',
              language: 'javascript',
              code: `const LicenseGuardValidator = require('../licenseGuard');

const licenseValidator = new LicenseGuardValidator({
    apiUrl: process.env.LICENSEGUARD_API_URL,
    appKey: process.env.LICENSEGUARD_APP_KEY
});

/**
 * Express middleware for license validation
 */
const licenseMiddleware = async (req, res, next) => {
    const licenseKey = process.env.LICENSEGUARD_LICENSE_KEY;
    
    if (!licenseKey) {
        return res.status(403).json({
            error: 'License key not configured'
        });
    }
    
    try {
        const additionalInfo = {
            domain: req.get('host'),
            userAgent: req.get('user-agent'),
            ip: req.ip || req.connection.remoteAddress
        };
        
        const isValid = await licenseValidator.isValid(licenseKey, additionalInfo);
        
        if (!isValid) {
            return res.status(403).json({
                error: 'Invalid or expired license'
            });
        }
        
        // Add license info to request object
        req.licenseInfo = await licenseValidator.validateLicense(licenseKey, additionalInfo);
        
        next();
    } catch (error) {
        console.error('License validation error:', error);
        return res.status(500).json({
            error: 'License validation failed'
        });
    }
};

module.exports = licenseMiddleware;`
            },
            {
              name: 'app.js (usage example)',
              language: 'javascript',
              code: `const express = require('express');
const licenseMiddleware = require('./middleware/licenseMiddleware');
const LicenseGuardValidator = require('./licenseGuard');

const app = express();

// Apply license middleware to protected routes
app.use('/api/protected', licenseMiddleware);

// Example protected route
app.get('/api/protected/data', (req, res) => {
    res.json({
        message: 'This is protected data',
        licenseInfo: req.licenseInfo
    });
});

// Manual license check example
app.get('/api/license/status', async (req, res) => {
    const validator = new LicenseGuardValidator();
    const licenseKey = process.env.LICENSEGUARD_LICENSE_KEY;
    
    const result = await validator.validateLicense(licenseKey, {
        domain: req.get('host'),
        userAgent: req.get('user-agent'),
        ip: req.ip
    });
    
    res.json(result);
});

app.listen(3000, () => {
    console.log('Server running on port 3000');
});`
            },
            {
              name: 'package.json (dependencies)',
              language: 'json',
              code: `{
  "dependencies": {
    "axios": "^1.6.0",
    "express": "^4.18.0"
  }
}`
            }
          ]
        };

      case 'flutter':
        return {
          title: 'Flutter Mobile App Integration',
          files: [
            {
              name: 'lib/services/license_guard_service.dart',
              language: 'dart',
              code: `import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:device_info_plus/device_info_plus.dart';
import 'package:crypto/crypto.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LicenseGuardService {
  static const String _apiUrl = '${apiUrl}';
  static const String _appKey = '${appKey}';
  static const String _cacheKey = 'licenseguard_validation';
  static const int _cacheTimeout = 3600; // 1 hour in seconds
  
  /// Validate license with LicenseGuard API
  static Future<Map<String, dynamic>> validateLicense(String licenseKey) async {
    // Check cache first
    final cached = await _getCachedValidation(licenseKey);
    if (cached != null) {
      return cached;
    }
    
    try {
      final deviceInfo = await _getDeviceInfo();
      final fingerprint = await _generateFingerprint();
      
      final validationData = {
        'licenseKey': licenseKey,
        'appKey': _appKey,
        'fingerprint': fingerprint,
        'deviceInfo': deviceInfo,
      };
      
      final response = await http.post(
        Uri.parse('\$_apiUrl/license/validate'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: json.encode(validationData),
      ).timeout(const Duration(seconds: 30));
      
      if (response.statusCode == 200) {
        final data = json.decode(response.body) as Map<String, dynamic>;
        
        // Cache successful validations
        if (data['valid'] == true) {
          await _cacheValidation(licenseKey, data);
        }
        
        return data;
      } else {
        return {'valid': false, 'error': 'HTTP \${response.statusCode}'};
      }
    } catch (e) {
      print('LicenseGuard validation failed: \$e');
      return {'valid': false, 'error': 'Connection failed'};
    }
  }
  
  /// Check if license is valid
  static Future<bool> isValid(String licenseKey) async {
    final result = await validateLicense(licenseKey);
    return result['valid'] == true;
  }
  
  /// Get license features
  static Future<Map<String, dynamic>> getLicenseFeatures(String licenseKey) async {
    final result = await validateLicense(licenseKey);
    return result['features'] as Map<String, dynamic>? ?? {};
  }
  
  /// Generate device fingerprint
  static Future<String> _generateFingerprint() async {
    final deviceInfo = await _getDeviceInfo();
    final fingerprintData = {
      'platform': Platform.operatingSystem,
      'version': Platform.operatingSystemVersion,
      'appKey': _appKey,
      ...deviceInfo,
    };
    
    final bytes = utf8.encode(json.encode(fingerprintData));
    final digest = sha256.convert(bytes);
    return digest.toString();
  }
  
  /// Get device information
  static Future<Map<String, dynamic>> _getDeviceInfo() async {
    final deviceInfoPlugin = DeviceInfoPlugin();
    
    if (Platform.isAndroid) {
      final androidInfo = await deviceInfoPlugin.androidInfo;
      return {
        'platform': 'android',
        'model': androidInfo.model,
        'brand': androidInfo.brand,
        'version': androidInfo.version.release,
        'sdkInt': androidInfo.version.sdkInt,
        'manufacturer': androidInfo.manufacturer,
      };
    } else if (Platform.isIOS) {
      final iosInfo = await deviceInfoPlugin.iosInfo;
      return {
        'platform': 'ios',
        'model': iosInfo.model,
        'name': iosInfo.name,
        'systemVersion': iosInfo.systemVersion,
        'identifierForVendor': iosInfo.identifierForVendor,
      };
    } else {
      return {
        'platform': Platform.operatingSystem,
        'version': Platform.operatingSystemVersion,
      };
    }
  }
  
  /// Cache validation result
  static Future<void> _cacheValidation(String licenseKey, Map<String, dynamic> data) async {
    final prefs = await SharedPreferences.getInstance();
    final cacheData = {
      'data': data,
      'timestamp': DateTime.now().millisecondsSinceEpoch,
      'licenseKey': licenseKey,
    };
    await prefs.setString(_cacheKey, json.encode(cacheData));
  }
  
  /// Get cached validation result
  static Future<Map<String, dynamic>?> _getCachedValidation(String licenseKey) async {
    final prefs = await SharedPreferences.getInstance();
    final cachedString = prefs.getString(_cacheKey);
    
    if (cachedString == null) return null;
    
    try {
      final cached = json.decode(cachedString) as Map<String, dynamic>;
      final timestamp = cached['timestamp'] as int;
      final cachedLicenseKey = cached['licenseKey'] as String;
      
      // Check if cache is still valid and for the same license key
      if (cachedLicenseKey == licenseKey &&
          DateTime.now().millisecondsSinceEpoch - timestamp < _cacheTimeout * 1000) {
        return cached['data'] as Map<String, dynamic>;
      }
    } catch (e) {
      print('Error reading cache: \$e');
    }
    
    return null;
  }
  
  /// Clear cache
  static Future<void> clearCache() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_cacheKey);
  }
}`
            },
            {
              name: 'lib/widgets/license_guard_widget.dart',
              language: 'dart',
              code: `import 'package:flutter/material.dart';
import '../services/license_guard_service.dart';

class LicenseGuardWidget extends StatefulWidget {
  final String licenseKey;
  final Widget child;
  final Widget? loadingWidget;
  final Widget? errorWidget;
  final VoidCallback? onLicenseInvalid;
  
  const LicenseGuardWidget({
    Key? key,
    required this.licenseKey,
    required this.child,
    this.loadingWidget,
    this.errorWidget,
    this.onLicenseInvalid,
  }) : super(key: key);
  
  @override
  State<LicenseGuardWidget> createState() => _LicenseGuardWidgetState();
}

class _LicenseGuardWidgetState extends State<LicenseGuardWidget> {
  bool _isLoading = true;
  bool _isValid = false;
  String? _error;
  
  @override
  void initState() {
    super.initState();
    _validateLicense();
  }
  
  Future<void> _validateLicense() async {
    try {
      final result = await LicenseGuardService.validateLicense(widget.licenseKey);
      
      setState(() {
        _isLoading = false;
        _isValid = result['valid'] == true;
        _error = result['error'] as String?;
      });
      
      if (!_isValid && widget.onLicenseInvalid != null) {
        widget.onLicenseInvalid!();
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
        _isValid = false;
        _error = e.toString();
      });
    }
  }
  
  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return widget.loadingWidget ?? 
        const Center(child: CircularProgressIndicator());
    }
    
    if (!_isValid) {
      return widget.errorWidget ?? 
        Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              const Text(
                'License Validation Failed',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              if (_error != null) ...[
                const SizedBox(height: 8),
                Text(_error!, style: const TextStyle(color: Colors.grey)),
              ],
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () {
                  setState(() {
                    _isLoading = true;
                  });
                  _validateLicense();
                },
                child: const Text('Retry'),
              ),
            ],
          ),
        );
    }
    
    return widget.child;
  }
}`
            },
            {
              name: 'lib/main.dart (usage example)',
              language: 'dart',
              code: `import 'package:flutter/material.dart';
import 'widgets/license_guard_widget.dart';
import 'services/license_guard_service.dart';

void main() {
  runApp(MyApp());
}

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LicenseGuard Demo',
      home: LicenseGuardWidget(
        licenseKey: '${licenseKey}', // Replace with actual license key
        child: MyHomePage(),
        onLicenseInvalid: () {
          // Handle invalid license (e.g., show dialog, redirect to purchase)
          print('License is invalid!');
        },
      ),
    );
  }
}

class MyHomePage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Protected App'),
        actions: [
          IconButton(
            icon: Icon(Icons.info),
            onPressed: () async {
              final features = await LicenseGuardService.getLicenseFeatures('${licenseKey}');
              showDialog(
                context: context,
                builder: (context) => AlertDialog(
                  title: Text('License Features'),
                  content: Text(features.toString()),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: Text('OK'),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('This app is protected by LicenseGuard'),
            SizedBox(height: 20),
            ElevatedButton(
              onPressed: () async {
                await LicenseGuardService.clearCache();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Cache cleared')),
                );
              },
              child: Text('Clear License Cache'),
            ),
          ],
        ),
      ),
    );
  }
}`
            },
            {
              name: 'pubspec.yaml (dependencies)',
              language: 'yaml',
              code: `dependencies:
  flutter:
    sdk: flutter
  http: ^1.1.0
  device_info_plus: ^9.1.0
  crypto: ^3.0.3
  shared_preferences: ^2.2.2`
            }
          ]
        };

      case 'react':
        return {
          title: 'React Web Application Integration',
          files: [
            {
              name: 'src/services/LicenseGuardService.js',
              language: 'javascript',
              code: `import axios from 'axios';
import CryptoJS from 'crypto-js';

class LicenseGuardService {
  constructor(options = {}) {
    this.apiUrl = options.apiUrl || '${apiUrl}';
    this.appKey = options.appKey || '${appKey}';
    this.cacheTimeout = options.cacheTimeout || 3600000; // 1 hour
  }
  
  /**
   * Validate license with LicenseGuard API
   */
  async validateLicense(licenseKey) {
    // Check localStorage cache first
    const cacheKey = \`licenseguard_validation_\${CryptoJS.MD5(licenseKey).toString()}\`;
    const cached = localStorage.getItem(cacheKey);
    
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < this.cacheTimeout) {
        return data;
      }
    }
    
    try {
      const validationData = {
        licenseKey,
        appKey: this.appKey,
        domain: window.location.hostname,
        fingerprint: this.generateFingerprint(),
        deviceInfo: {
          userAgent: navigator.userAgent,
          language: navigator.language,
          platform: navigator.platform,
          screen: \`\${screen.width}x\${screen.height}\`,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          cookieEnabled: navigator.cookieEnabled,
          onLine: navigator.onLine
        }
      };
      
      const response = await axios.post(\`\${this.apiUrl}/license/validate\`, validationData, {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = response.data;
      
      // Cache successful validations
      if (data.valid) {
        localStorage.setItem(cacheKey, JSON.stringify({
          data,
          timestamp: Date.now()
        }));
      }
      
      return data;
      
    } catch (error) {
      console.error('LicenseGuard validation failed:', error.message);
      return { valid: false, error: 'Connection failed' };
    }
  }
  
  /**
   * Generate device fingerprint
   */
  generateFingerprint() {
    const fingerprintData = {
      domain: window.location.hostname,
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      screen: \`\${screen.width}x\${screen.height}\`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      appKey: this.appKey
    };
    
    return CryptoJS.SHA256(JSON.stringify(fingerprintData)).toString();
  }
  
  /**
   * Check if license is valid
   */
  async isValid(licenseKey) {
    const result = await this.validateLicense(licenseKey);
    return result.valid || false;
  }
  
  /**
   * Get license features
   */
  async getLicenseFeatures(licenseKey) {
    const result = await this.validateLicense(licenseKey);
    return result.features || {};
  }
  
  /**
   * Clear cache
   */
  clearCache() {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('licenseguard_validation_')) {
        localStorage.removeItem(key);
      }
    });
  }
}

export default LicenseGuardService;`
            },
            {
              name: 'src/components/LicenseGuard.jsx',
              language: 'javascript',
              code: `import React, { useState, useEffect } from 'react';
import LicenseGuardService from '../services/LicenseGuardService';

const LicenseGuard = ({ 
  licenseKey, 
  children, 
  loadingComponent, 
  errorComponent,
  onLicenseInvalid 
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [error, setError] = useState(null);
  const [licenseService] = useState(() => new LicenseGuardService());
  
  useEffect(() => {
    validateLicense();
  }, [licenseKey]);
  
  const validateLicense = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await licenseService.validateLicense(licenseKey);
      
      setIsValid(result.valid);
      setError(result.error);
      
      if (!result.valid && onLicenseInvalid) {
        onLicenseInvalid(result);
      }
    } catch (err) {
      setIsValid(false);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isLoading) {
    return loadingComponent || (
      <div className="license-guard-loading">
        <div className="spinner"></div>
        <p>Validating license...</p>
      </div>
    );
  }
  
  if (!isValid) {
    return errorComponent || (
      <div className="license-guard-error">
        <h2>License Validation Failed</h2>
        <p>{error || 'Invalid or expired license'}</p>
        <button onClick={validateLicense}>Retry</button>
      </div>
    );
  }
  
  return children;
};

export default LicenseGuard;`
            },
            {
              name: 'src/hooks/useLicenseGuard.js',
              language: 'javascript',
              code: `import { useState, useEffect, useCallback } from 'react';
import LicenseGuardService from '../services/LicenseGuardService';

export const useLicenseGuard = (licenseKey, options = {}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [error, setError] = useState(null);
  const [features, setFeatures] = useState({});
  const [licenseService] = useState(() => new LicenseGuardService(options));
  
  const validateLicense = useCallback(async () => {
    if (!licenseKey) {
      setIsLoading(false);
      setIsValid(false);
      setError('No license key provided');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await licenseService.validateLicense(licenseKey);
      
      setIsValid(result.valid);
      setError(result.error);
      setFeatures(result.features || {});
      
      if (options.onValidation) {
        options.onValidation(result);
      }
    } catch (err) {
      setIsValid(false);
      setError(err.message);
      setFeatures({});
    } finally {
      setIsLoading(false);
    }
  }, [licenseKey, licenseService, options]);
  
  const clearCache = useCallback(() => {
    licenseService.clearCache();
  }, [licenseService]);
  
  useEffect(() => {
    validateLicense();
  }, [validateLicense]);
  
  return {
    isLoading,
    isValid,
    error,
    features,
    validateLicense,
    clearCache
  };
};`
            },
            {
              name: 'src/App.js (usage example)',
              language: 'javascript',
              code: `import React from 'react';
import LicenseGuard from './components/LicenseGuard';
import { useLicenseGuard } from './hooks/useLicenseGuard';
import './App.css';

const App = () => {
  const licenseKey = process.env.REACT_APP_LICENSE_KEY || '${licenseKey}';
  
  return (
    <div className="App">
      <LicenseGuard
        licenseKey={licenseKey}
        onLicenseInvalid={(result) => {
          console.error('License validation failed:', result);
          // Handle invalid license (redirect to purchase page, show modal, etc.)
        }}
        loadingComponent={<div>Checking license...</div>}
        errorComponent={<div>License error. Please contact support.</div>}
      >
        <MainApp />
      </LicenseGuard>
    </div>
  );
};

const MainApp = () => {
  const { isValid, features, clearCache } = useLicenseGuard(
    process.env.REACT_APP_LICENSE_KEY
  );
  
  return (
    <div>
      <header>
        <h1>Protected React App</h1>
        <button onClick={clearCache}>Clear License Cache</button>
      </header>
      
      <main>
        <p>License Status: {isValid ? 'Valid' : 'Invalid'}</p>
        <p>Available Features: {JSON.stringify(features)}</p>
        
        {features.premiumFeature && (
          <div>
            <h2>Premium Feature</h2>
            <p>This content is only available with premium license.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;`
            },
            {
              name: 'package.json (dependencies)',
              language: 'json',
              code: `{
  "dependencies": {
    "react": "^18.2.0",
    "axios": "^1.6.0",
    "crypto-js": "^4.2.0"
  }
}`
            }
          ]
        };

      case 'php':
        return {
          title: 'General PHP Integration',
          files: [
            {
              name: 'LicenseGuard.php',
              language: 'php',
              code: `<?php

class LicenseGuard {
    private $apiUrl = '${apiUrl}';
    private $appKey = '${appKey}';
    private $cacheTimeout = 3600; // 1 hour
    
    public function __construct($apiUrl = null, $appKey = null) {
        if ($apiUrl) $this->apiUrl = $apiUrl;
        if ($appKey) $this->appKey = $appKey;
    }
    
    /**
     * Validate license with LicenseGuard API
     */
    public function validateLicense($licenseKey, $additionalInfo = []) {
        // Check cache first
        $cacheKey = 'licenseguard_validation_' . md5($licenseKey);
        $cached = $this->getCache($cacheKey);
        
        if ($cached !== null) {
            return $cached;
        }
        
        $validationData = [
            'licenseKey' => $licenseKey,
            'appKey' => $this->appKey,
            'domain' => $_SERVER['HTTP_HOST'] ?? 'localhost',
            'fingerprint' => $this->generateFingerprint($additionalInfo),
            'deviceInfo' => array_merge([
                'userAgent' => $_SERVER['HTTP_USER_AGENT'] ?? '',
                'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
                'serverSoftware' => $_SERVER['SERVER_SOFTWARE'] ?? '',
                'phpVersion' => PHP_VERSION,
                'timestamp' => time()
            ], $additionalInfo)
        ];
        
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $this->apiUrl . '/license/validate',
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($validationData),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Content-Length: ' . strlen(json_encode($validationData))
            ]
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            return ['valid' => false, 'error' => 'Connection failed: ' . $error];
        }
        
        if ($httpCode !== 200) {
            return ['valid' => false, 'error' => 'HTTP ' . $httpCode];
        }
        
        $data = json_decode($response, true);
        
        if ($data === null) {
            return ['valid' => false, 'error' => 'Invalid response'];
        }
        
        // Cache successful validations
        if ($data['valid'] ?? false) {
            $this->setCache($cacheKey, $data);
        }
        
        return $data;
    }
    
    /**
     * Generate device fingerprint
     */
    private function generateFingerprint($additionalInfo = []) {
        $fingerprintData = array_merge([
            'domain' => $_SERVER['HTTP_HOST'] ?? 'localhost',
            'serverSoftware' => $_SERVER['SERVER_SOFTWARE'] ?? '',
            'documentRoot' => $_SERVER['DOCUMENT_ROOT'] ?? '',
            'phpVersion' => PHP_VERSION,
            'appKey' => $this->appKey
        ], $additionalInfo);
        
        return hash('sha256', json_encode($fingerprintData));
    }
    
    /**
     * Check if license is valid
     */
    public function isValid($licenseKey, $additionalInfo = []) {
        $result = $this->validateLicense($licenseKey, $additionalInfo);
        return $result['valid'] ?? false;
    }
    
    /**
     * Get license features
     */
    public function getLicenseFeatures($licenseKey, $additionalInfo = []) {
        $result = $this->validateLicense($licenseKey, $additionalInfo);
        return $result['features'] ?? [];
    }
    
    /**
     * Simple file-based caching
     */
    private function getCache($key) {
        $cacheFile = sys_get_temp_dir() . '/licenseguard_' . md5($key) . '.cache';
        
        if (!file_exists($cacheFile)) {
            return null;
        }
        
        $content = file_get_contents($cacheFile);
        $data = json_decode($content, true);
        
        if ($data === null || (time() - $data['timestamp']) > $this->cacheTimeout) {
            unlink($cacheFile);
            return null;
        }
        
        return $data['data'];
    }
    
    /**
     * Set cache
     */
    private function setCache($key, $data) {
        $cacheFile = sys_get_temp_dir() . '/licenseguard_' . md5($key) . '.cache';
        $cacheData = [
            'data' => $data,
            'timestamp' => time()
        ];
        
        file_put_contents($cacheFile, json_encode($cacheData));
    }
    
    /**
     * Clear cache
     */
    public function clearCache() {
        $tempDir = sys_get_temp_dir();
        $files = glob($tempDir . '/licenseguard_*.cache');
        
        foreach ($files as $file) {
            unlink($file);
        }
    }
}`
            },
            {
              name: 'example_usage.php',
              language: 'php',
              code: `<?php
require_once 'LicenseGuard.php';

// Initialize LicenseGuard
$licenseGuard = new LicenseGuard();

// Your license key (usually stored in config or database)
$licenseKey = '${licenseKey}';

// Validate license
$result = $licenseGuard->validateLicense($licenseKey);

if ($result['valid']) {
    echo "License is valid!\\n";
    echo "Features: " . json_encode($result['features'] ?? []) . "\\n";
    
    // Your protected application logic here
    runProtectedApplication($result);
} else {
    echo "License validation failed: " . ($result['error'] ?? 'Unknown error') . "\\n";
    exit(1);
}

function runProtectedApplication($licenseInfo) {
    // Example: Check for specific features
    $features = $licenseInfo['features'] ?? [];
    
    if (isset($features['premium_feature'])) {
        echo "Premium features are available!\\n";
    }
    
    if (isset($features['api_access'])) {
        echo "API access is enabled!\\n";
    }
    
    // Your application logic here
    echo "Running protected application...\\n";
}

// Example: Middleware function for web applications
function licenseMiddleware() {
    $licenseGuard = new LicenseGuard();
    $licenseKey = $_ENV['LICENSE_KEY'] ?? '';
    
    if (empty($licenseKey)) {
        http_response_code(403);
        echo json_encode(['error' => 'License key not configured']);
        exit;
    }
    
    if (!$licenseGuard->isValid($licenseKey)) {
        http_response_code(403);
        echo json_encode(['error' => 'Invalid or expired license']);
        exit;
    }
}

// Example: Use middleware in your routes
// licenseMiddleware();
?>`
            }
          ]
        };

      case 'python':
        return {
          title: 'Python Application Integration',
          files: [
            {
              name: 'license_guard.py',
              language: 'python',
              code: `import requests
import json
import hashlib
import time
import os
import platform
from typing import Dict, Any, Optional

class LicenseGuardValidator:
    def __init__(self, api_url: str = '${apiUrl}', app_key: str = '${appKey}', cache_timeout: int = 3600):
        self.api_url = api_url
        self.app_key = app_key
        self.cache_timeout = cache_timeout
        self.cache = {}
    
    def validate_license(self, license_key: str, additional_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Validate license with LicenseGuard API"""
        if additional_info is None:
            additional_info = {}
        
        # Check cache first
        cache_key = f"validation_{hashlib.md5(license_key.encode()).hexdigest()}"
        cached = self._get_cache(cache_key)
        
        if cached is not None:
            return cached
        
        try:
            validation_data = {
                'licenseKey': license_key,
                'appKey': self.app_key,
                'domain': additional_info.get('domain', 'localhost'),
                'fingerprint': self._generate_fingerprint(additional_info),
                'deviceInfo': {
                    'platform': platform.system(),
                    'platformVersion': platform.version(),
                    'architecture': platform.architecture()[0],
                    'pythonVersion': platform.python_version(),
                    'hostname': platform.node(),
                    **additional_info.get('deviceInfo', {})
                }
            }
            
            response = requests.post(
                f"{self.api_url}/license/validate",
                json=validation_data,
                timeout=30,
                headers={'Content-Type': 'application/json'}
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Cache successful validations
                if data.get('valid', False):
                    self._set_cache(cache_key, data)
                
                return data
            else:
                return {'valid': False, 'error': f'HTTP {response.status_code}'}
                
        except requests.exceptions.RequestException as e:
            print(f"LicenseGuard validation failed: {e}")
            return {'valid': False, 'error': 'Connection failed'}
    
    def _generate_fingerprint(self, additional_info: Optional[Dict[str, Any]] = None) -> str:
        """Generate device fingerprint"""
        if additional_info is None:
            additional_info = {}
        
        fingerprint_data = {
            'platform': platform.system(),
            'platformVersion': platform.version(),
            'architecture': platform.architecture()[0],
            'pythonVersion': platform.python_version(),
            'hostname': platform.node(),
            'appKey': self.app_key,
            **additional_info
        }
        
        fingerprint_str = json.dumps(fingerprint_data, sort_keys=True)
        return hashlib.sha256(fingerprint_str.encode()).hexdigest()
    
    def is_valid(self, license_key: str, additional_info: Optional[Dict[str, Any]] = None) -> bool:
        """Check if license is valid"""
        result = self.validate_license(license_key, additional_info)
        return result.get('valid', False)
    
    def get_license_features(self, license_key: str, additional_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Get license features"""
        result = self.validate_license(license_key, additional_info)
        return result.get('features', {})
    
    def _get_cache(self, key: str) -> Optional[Dict[str, Any]]:
        """Get cached validation result"""
        if key in self.cache:
            data, timestamp = self.cache[key]
            if time.time() - timestamp < self.cache_timeout:
                return data
            else:
                del self.cache[key]
        return None
    
    def _set_cache(self, key: str, data: Dict[str, Any]) -> None:
        """Set cache"""
        self.cache[key] = (data, time.time())
    
    def clear_cache(self) -> None:
        """Clear cache"""
        self.cache.clear()


# Decorator for protecting functions
def license_required(license_key: str, validator: Optional[LicenseGuardValidator] = None):
    """Decorator to protect functions with license validation"""
    if validator is None:
        validator = LicenseGuardValidator()
    
    def decorator(func):
        def wrapper(*args, **kwargs):
            if not validator.is_valid(license_key):
                raise PermissionError("Invalid or expired license")
            return func(*args, **kwargs)
        return wrapper
    return decorator


# Context manager for license validation
class LicenseContext:
    def __init__(self, license_key: str, validator: Optional[LicenseGuardValidator] = None):
        self.license_key = license_key
        self.validator = validator or LicenseGuardValidator()
        self.validation_result = None
    
    def __enter__(self):
        self.validation_result = self.validator.validate_license(self.license_key)
        if not self.validation_result.get('valid', False):
            raise PermissionError(f"License validation failed: {self.validation_result.get('error', 'Unknown error')}")
        return self.validation_result
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        pass`
            },
            {
              name: 'example_usage.py',
              language: 'python',
              code: `#!/usr/bin/env python3
import os
from license_guard import LicenseGuardValidator, license_required, LicenseContext

# Initialize validator
validator = LicenseGuardValidator()

# Your license key (usually from environment variable or config)
LICENSE_KEY = os.getenv('LICENSE_KEY', '${licenseKey}')

def main():
    """Main application entry point"""
    print("Starting protected application...")
    
    # Method 1: Direct validation
    result = validator.validate_license(LICENSE_KEY)
    
    if result['valid']:
        print("License is valid!")
        print(f"Features: {result.get('features', {})}")
        run_protected_application(result)
    else:
        print(f"License validation failed: {result.get('error', 'Unknown error')}")
        return 1
    
    return 0

def run_protected_application(license_info):
    """Run the main application logic"""
    features = license_info.get('features', {})
    
    if features.get('premium_feature'):
        print("Premium features are available!")
        run_premium_features()
    
    if features.get('api_access'):
        print("API access is enabled!")
        run_api_features()
    
    print("Application running successfully!")

@license_required(LICENSE_KEY, validator)
def run_premium_features():
    """Premium features (protected by decorator)"""
    print("Running premium features...")

@license_required(LICENSE_KEY, validator)
def run_api_features():
    """API features (protected by decorator)"""
    print("Running API features...")

def example_context_manager():
    """Example using context manager"""
    try:
        with LicenseContext(LICENSE_KEY, validator) as license_info:
            print(f"License validated successfully: {license_info}")
            # Your protected code here
            print("Running protected code block...")
    except PermissionError as e:
        print(f"License validation failed: {e}")

def example_flask_middleware():
    """Example Flask middleware"""
    from flask import Flask, jsonify, request
    
    app = Flask(__name__)
    
    @app.before_request
    def validate_license():
        # Skip validation for certain routes
        if request.endpoint in ['health', 'license_status']:
            return
        
        if not validator.is_valid(LICENSE_KEY):
            return jsonify({'error': 'Invalid or expired license'}), 403
    
    @app.route('/api/protected')
    def protected_endpoint():
        return jsonify({'message': 'This is a protected endpoint'})
    
    @app.route('/api/license-status')
    def license_status():
        result = validator.validate_license(LICENSE_KEY)
        return jsonify(result)
    
    return app

def example_django_middleware():
    """Example Django middleware"""
    from django.http import JsonResponse
    from django.utils.deprecation import MiddlewareMixin
    
    class LicenseMiddleware(MiddlewareMixin):
        def process_request(self, request):
            # Skip validation for certain paths
            skip_paths = ['/admin/', '/health/', '/license-status/']
            
            if any(request.path.startswith(path) for path in skip_paths):
                return None
            
            if not validator.is_valid(LICENSE_KEY):
                return JsonResponse(
                    {'error': 'Invalid or expired license'}, 
                    status=403
                )
            
            return None

if __name__ == '__main__':
    exit(main())`
            },
            {
              name: 'requirements.txt',
              language: 'text',
              code: `requests>=2.31.0`
            }
          ]
        };

      case 'csharp':
        return {
          title: 'C# .NET Application Integration',
          files: [
            {
              name: 'LicenseGuardValidator.cs',
              language: 'csharp',
              code: `using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace LicenseGuard
{
    public class LicenseGuardValidator
    {
        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;
        private readonly ILogger<LicenseGuardValidator> _logger;
        private readonly string _apiUrl;
        private readonly string _appKey;
        private readonly TimeSpan _cacheTimeout;

        public LicenseGuardValidator(
            HttpClient httpClient,
            IMemoryCache cache,
            ILogger<LicenseGuardValidator> logger,
            string apiUrl = "${apiUrl}",
            string appKey = "${appKey}",
            TimeSpan? cacheTimeout = null)
        {
            _httpClient = httpClient;
            _cache = cache;
            _logger = logger;
            _apiUrl = apiUrl;
            _appKey = appKey;
            _cacheTimeout = cacheTimeout ?? TimeSpan.FromHours(1);
        }

        public async Task<ValidationResult> ValidateLicenseAsync(string licenseKey, Dictionary<string, object> additionalInfo = null)
        {
            if (string.IsNullOrEmpty(licenseKey))
            {
                return new ValidationResult { Valid = false, Error = "License key is required" };
            }

            // Check cache first
            var cacheKey = $"licenseguard_validation_{ComputeMD5Hash(licenseKey)}";
            if (_cache.TryGetValue(cacheKey, out ValidationResult cachedResult))
            {
                return cachedResult;
            }

            try
            {
                var validationData = new
                {
                    licenseKey = licenseKey,
                    appKey = _appKey,
                    domain = additionalInfo?.GetValueOrDefault("domain", "localhost")?.ToString() ?? "localhost",
                    fingerprint = GenerateFingerprint(additionalInfo),
                    deviceInfo = new
                    {
                        platform = RuntimeInformation.OSDescription,
                        architecture = RuntimeInformation.OSArchitecture.ToString(),
                        frameworkVersion = RuntimeInformation.FrameworkDescription,
                        machineName = Environment.MachineName,
                        userDomainName = Environment.UserDomainName,
                        processorCount = Environment.ProcessorCount,
                        additionalInfo = additionalInfo ?? new Dictionary<string, object>()
                    }
                };

                var json = JsonSerializer.Serialize(validationData);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync($"{_apiUrl}/license/validate", content);

                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var result = JsonSerializer.Deserialize<ValidationResult>(responseContent, new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    });

                    // Cache successful validations
                    if (result.Valid)
                    {
                        _cache.Set(cacheKey, result, _cacheTimeout);
                    }

                    return result;
                }
                else
                {
                    return new ValidationResult { Valid = false, Error = $"HTTP {response.StatusCode}" };
                }
            }
            catch (Exception ex)
            {
                _logger?.LogError(ex, "LicenseGuard validation failed");
                return new ValidationResult { Valid = false, Error = "Connection failed" };
            }
        }

        public async Task<bool> IsValidAsync(string licenseKey, Dictionary<string, object> additionalInfo = null)
        {
            var result = await ValidateLicenseAsync(licenseKey, additionalInfo);
            return result.Valid;
        }

        public async Task<Dictionary<string, object>> GetLicenseFeaturesAsync(string licenseKey, Dictionary<string, object> additionalInfo = null)
        {
            var result = await ValidateLicenseAsync(licenseKey, additionalInfo);
            return result.Features ?? new Dictionary<string, object>();
        }

        private string GenerateFingerprint(Dictionary<string, object> additionalInfo = null)
        {
            var fingerprintData = new Dictionary<string, object>
            {
                ["platform"] = RuntimeInformation.OSDescription,
                ["architecture"] = RuntimeInformation.OSArchitecture.ToString(),
                ["frameworkVersion"] = RuntimeInformation.FrameworkDescription,
                ["machineName"] = Environment.MachineName,
                ["appKey"] = _appKey
            };

            if (additionalInfo != null)
            {
                foreach (var kvp in additionalInfo)
                {
                    fingerprintData[kvp.Key] = kvp.Value;
                }
            }

            var json = JsonSerializer.Serialize(fingerprintData);
            return ComputeSHA256Hash(json);
        }

        private static string ComputeMD5Hash(string input)
        {
            using var md5 = MD5.Create();
            var inputBytes = Encoding.UTF8.GetBytes(input);
            var hashBytes = md5.ComputeHash(inputBytes);
            return Convert.ToHexString(hashBytes).ToLower();
        }

        private static string ComputeSHA256Hash(string input)
        {
            using var sha256 = SHA256.Create();
            var inputBytes = Encoding.UTF8.GetBytes(input);
            var hashBytes = sha256.ComputeHash(inputBytes);
            return Convert.ToHexString(hashBytes).ToLower();
        }

        public void ClearCache()
        {
            if (_cache is MemoryCache memoryCache)
            {
                memoryCache.Compact(1.0);
            }
        }
    }

    public class ValidationResult
    {
        public bool Valid { get; set; }
        public string Error { get; set; }
        public Dictionary<string, object> Features { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public LicenseInfo License { get; set; }
    }

    public class LicenseInfo
    {
        public int Id { get; set; }
        public string LicenseKey { get; set; }
        public string CustomerEmail { get; set; }
        public string CustomerName { get; set; }
        public string Status { get; set; }
        public DateTime IssuedAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public int ValidationCount { get; set; }
    }
}`
            },
            {
              name: 'LicenseGuardMiddleware.cs',
              language: 'csharp',
              code: `using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Threading.Tasks;

namespace LicenseGuard.Middleware
{
    public class LicenseGuardMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly LicenseGuardValidator _validator;
        private readonly IConfiguration _configuration;
        private readonly ILogger<LicenseGuardMiddleware> _logger;

        public LicenseGuardMiddleware(
            RequestDelegate next,
            LicenseGuardValidator validator,
            IConfiguration configuration,
            ILogger<LicenseGuardMiddleware> logger)
        {
            _next = next;
            _validator = validator;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Skip validation for certain paths
            var skipPaths = new[] { "/health", "/license-status", "/swagger" };
            var path = context.Request.Path.Value?.ToLower();

            if (skipPaths.Any(skipPath => path?.StartsWith(skipPath) == true))
            {
                await _next(context);
                return;
            }

            var licenseKey = _configuration["LicenseGuard:LicenseKey"];

            if (string.IsNullOrEmpty(licenseKey))
            {
                context.Response.StatusCode = 403;
                await context.Response.WriteAsync("License key not configured");
                return;
            }

            var additionalInfo = new Dictionary<string, object>
            {
                ["domain"] = context.Request.Host.Host,
                ["userAgent"] = context.Request.Headers["User-Agent"].ToString(),
                ["ip"] = context.Connection.RemoteIpAddress?.ToString()
            };

            var isValid = await _validator.IsValidAsync(licenseKey, additionalInfo);

            if (!isValid)
            {
                context.Response.StatusCode = 403;
                await context.Response.WriteAsync("Invalid or expired license");
                return;
            }

            // Add license info to context for use in controllers
            var licenseInfo = await _validator.ValidateLicenseAsync(licenseKey, additionalInfo);
            context.Items["LicenseInfo"] = licenseInfo;

            await _next(context);
        }
    }
}`
            },
            {
              name: 'Program.cs (ASP.NET Core setup)',
              language: 'csharp',
              code: `using LicenseGuard;
using LicenseGuard.Middleware;
using Microsoft.Extensions.Caching.Memory;

var builder = WebApplication.CreateBuilder(args);

// Add services
builder.Services.AddControllers();
builder.Services.AddHttpClient();
builder.Services.AddMemoryCache();
builder.Services.AddLogging();

// Register LicenseGuard
builder.Services.AddSingleton<LicenseGuardValidator>(provider =>
{
    var httpClient = provider.GetRequiredService<HttpClient>();
    var cache = provider.GetRequiredService<IMemoryCache>();
    var logger = provider.GetRequiredService<ILogger<LicenseGuardValidator>>();
    var configuration = provider.GetRequiredService<IConfiguration>();

    return new LicenseGuardValidator(
        httpClient,
        cache,
        logger,
        configuration["LicenseGuard:ApiUrl"] ?? "${apiUrl}",
        configuration["LicenseGuard:AppKey"] ?? "${appKey}"
    );
});

var app = builder.Build();

// Configure pipeline
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}

app.UseRouting();

// Add LicenseGuard middleware
app.UseMiddleware<LicenseGuardMiddleware>();

app.MapControllers();

app.Run();`
            },
            {
              name: 'appsettings.json',
              language: 'json',
              code: `{
  "LicenseGuard": {
    "ApiUrl": "${apiUrl}",
    "AppKey": "${appKey}",
    "LicenseKey": "${licenseKey}"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`
            },
            {
              name: 'ExampleController.cs',
              language: 'csharp',
              code: `using Microsoft.AspNetCore.Mvc;
using LicenseGuard;

namespace YourApp.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ExampleController : ControllerBase
    {
        private readonly LicenseGuardValidator _validator;

        public ExampleController(LicenseGuardValidator validator)
        {
            _validator = validator;
        }

        [HttpGet("protected")]
        public IActionResult GetProtectedData()
        {
            // License info is available from middleware
            var licenseInfo = HttpContext.Items["LicenseInfo"] as ValidationResult;

            return Ok(new
            {
                Message = "This is protected data",
                LicenseValid = licenseInfo?.Valid,
                Features = licenseInfo?.Features
            });
        }

        [HttpGet("license-status")]
        public async Task<IActionResult> GetLicenseStatus()
        {
            var licenseKey = HttpContext.RequestServices
                .GetRequiredService<IConfiguration>()["LicenseGuard:LicenseKey"];

            var result = await _validator.ValidateLicenseAsync(licenseKey);
            return Ok(result);
        }

        [HttpPost("clear-cache")]
        public IActionResult ClearCache()
        {
            _validator.ClearCache();
            return Ok(new { Message = "Cache cleared" });
        }
    }
}`
            }
          ]
        };

      default:
        return {
          title: 'Platform Not Found',
          files: [
            {
              name: 'error.txt',
              language: 'text',
              code: 'Platform not supported yet. Please select a different platform.'
            }
          ]
        };
    }
  };

  const currentExample = getCodeExample(selectedPlatform);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Integration Guide</h1>
        <div className="flex items-center space-x-4">
          <Select value={selectedApplication} onValueChange={setSelectedApplication}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select application" />
            </SelectTrigger>
            <SelectContent>
              {applications?.applications.map((app) => (
                <SelectItem key={app.id} value={app.id.toString()}>
                  {app.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Application Selection Notice */}
      {!selectedApplication && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Info className="h-5 w-5 text-yellow-600" />
              <p className="text-yellow-800">
                Select an application above to see personalized integration code with your actual App Key.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Platform Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Choose Your Platform</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {platforms.map((platform) => {
              const Icon = platform.icon;
              return (
                <Button
                  key={platform.id}
                  variant={selectedPlatform === platform.id ? "default" : "outline"}
                  className="h-20 flex flex-col space-y-2"
                  onClick={() => setSelectedPlatform(platform.id)}
                >
                  <Icon className="h-6 w-6" />
                  <div className="text-center">
                    <div className="font-medium">{platform.name}</div>
                    <div className="text-xs text-gray-500">{platform.description}</div>
                  </div>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Integration Code */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Code className="h-5 w-5" />
            <span>{currentExample.title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="0" className="space-y-4">
            <TabsList className="grid w-full grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {currentExample.files.map((file, index) => (
                <TabsTrigger key={index} value={index.toString()} className="text-xs">
                  <FileText className="h-3 w-3 mr-1" />
                  {file.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {currentExample.files.map((file, index) => (
              <TabsContent key={index} value={index.toString()}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{file.name}</h4>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{file.language}</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(file.code, file.name)}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        Copy
                      </Button>
                    </div>
                  </div>
                  <div className="relative">
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                      <code>{file.code}</code>
                    </pre>
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Implementation Steps */}
      <Card>
        <CardHeader>
          <CardTitle>Implementation Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                1
              </div>
              <div>
                <h4 className="font-medium">Copy the Integration Code</h4>
                <p className="text-sm text-gray-600">
                  Copy the appropriate code files for your platform and add them to your project.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                2
              </div>
              <div>
                <h4 className="font-medium">Configure Your Credentials</h4>
                <p className="text-sm text-gray-600">
                  Replace the placeholder values with your actual App Key and License Key from your LicenseGuard dashboard.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                3
              </div>
              <div>
                <h4 className="font-medium">Install Dependencies</h4>
                <p className="text-sm text-gray-600">
                  Install any required packages or dependencies as shown in the package files.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                4
              </div>
              <div>
                <h4 className="font-medium">Test the Integration</h4>
                <p className="text-sm text-gray-600">
                  Run your application and verify that license validation is working correctly.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                5
              </div>
              <div>
                <h4 className="font-medium">Handle License States</h4>
                <p className="text-sm text-gray-600">
                  Implement proper error handling for invalid, expired, or missing licenses.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Important Notes */}
      <Card className="border-orange-200 bg-orange-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-orange-800">
            <AlertTriangle className="h-5 w-5" />
            <span>Important Security Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-orange-800">
          <ul className="space-y-2 text-sm">
            <li>• Never expose your App Secret in client-side code (web browsers, mobile apps)</li>
            <li>• Store license keys securely and never hardcode them in your source code</li>
            <li>• Use environment variables or secure configuration for sensitive values</li>
            <li>• Implement proper error handling to gracefully handle network failures</li>
            <li>• Consider implementing offline validation for critical applications</li>
            <li>• Cache validation results to reduce API calls and improve performance</li>
          </ul>
        </CardContent>
      </Card>

      {/* API Reference */}
      <Card>
        <CardHeader>
          <CardTitle>API Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">License Validation Endpoint</h4>
              <div className="bg-gray-100 p-3 rounded-md">
                <code className="text-sm">POST /license/validate</code>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Request Body</h4>
              <pre className="bg-gray-900 text-gray-100 p-3 rounded-md text-sm overflow-x-auto">
{`{
  "licenseKey": "YOUR_LICENSE_KEY",
  "appKey": "YOUR_APP_KEY",
  "domain": "example.com",
  "fingerprint": "device_fingerprint_hash",
  "deviceInfo": {
    "userAgent": "Mozilla/5.0...",
    "platform": "Windows",
    "version": "10.0.19042"
  }
}`}
              </pre>
            </div>

            <div>
              <h4 className="font-medium mb-2">Response</h4>
              <pre className="bg-gray-900 text-gray-100 p-3 rounded-md text-sm overflow-x-auto">
{`{
  "valid": true,
  "license": {
    "id": 123,
    "licenseKey": "YOUR_LICENSE_KEY",
    "status": "active",
    "expiresAt": "2024-12-31T23:59:59Z"
  },
  "features": {
    "premium_feature": true,
    "api_access": true
  }
}`}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Support */}
      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="outline" className="h-20 flex flex-col space-y-2">
              <Book className="h-6 w-6" />
              <span>Documentation</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col space-y-2">
              <ExternalLink className="h-6 w-6" />
              <span>API Reference</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col space-y-2">
              <CheckCircle className="h-6 w-6" />
              <span>Support</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
