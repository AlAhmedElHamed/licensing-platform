import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { 
  Shield, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  BarChart3, 
  Monitor, 
  Download, 
  FileText, 
  Code, 
  Book,
  Smartphone,
  Globe,
  Laptop,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Ban,
  Play,
  Search,
  Plus,
  Mail,
  Phone,
  User
} from 'lucide-react';
import backend from '~backend/client';
import { RenewalDialog } from '../components/RenewalDialog';

export function ClientManagement() {
  const [customerEmail, setCustomerEmail] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [selectedLicense, setSelectedLicense] = useState<any>(null);
  const [renewalLicenseId, setRenewalLicenseId] = useState<number>(0);
  const [selectedPlatform, setSelectedPlatform] = useState<'web' | 'mobile' | 'desktop'>('web');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('javascript');
  const [showDeviceDetails, setShowDeviceDetails] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const { data: customerLicenses, isLoading } = useQuery({
    queryKey: ['customer-licenses', searchEmail],
    queryFn: () => backend.license.getCustomerLicenses({ email: searchEmail }),
    enabled: !!searchEmail,
  });

  const { data: usageStats, isLoading: usageLoading } = useQuery({
    queryKey: ['license-usage-stats', selectedLicense?.licenseKey],
    queryFn: () => backend.license.getLicenseUsageStats({ licenseKey: selectedLicense.licenseKey }),
    enabled: !!selectedLicense,
  });

  const { data: documentation } = useQuery({
    queryKey: ['integration-documentation', selectedPlatform, selectedLanguage],
    queryFn: () => backend.license.getIntegrationDocumentation({ 
      platform: selectedPlatform, 
      language: selectedLanguage 
    }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchEmail(customerEmail);
  };

  const handleDownloadCertificate = async (licenseKey: string, format: 'pdf' | 'json' = 'json') => {
    try {
      const result = await backend.license.generateLicenseCertificate({ 
        licenseKey, 
        format 
      });
      
      if (format === 'json') {
        // Download JSON certificate
        const blob = new Blob([JSON.stringify(result.certificate, null, 2)], { 
          type: 'application/json' 
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `license-certificate-${licenseKey}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (result.downloadUrl) {
        // Open PDF download URL
        window.open(result.downloadUrl, '_blank');
      }

      toast({
        title: 'Success',
        description: 'Certificate generated successfully',
      });
    } catch (error) {
      console.error('Failed to generate certificate:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate certificate',
        variant: 'destructive',
      });
    }
  };

  const handleDeviceAction = async (licenseKey: string, action: string, fingerprintHash?: string) => {
    try {
      const result = await backend.license.manageDeviceRegistration({
        licenseKey,
        action: action as 'list' | 'block' | 'unblock' | 'remove',
        fingerprintHash
      });

      toast({
        title: 'Success',
        description: result.message,
      });

      // Refresh usage stats
      if (selectedLicense) {
        // This will trigger a refetch of usage stats
        setSelectedLicense({ ...selectedLicense });
      }
    } catch (error) {
      console.error('Device action failed:', error);
      toast({
        title: 'Error',
        description: 'Device action failed',
        variant: 'destructive',
      });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: `${label} copied to clipboard`,
    });
  };

  const toggleDeviceDetails = (fingerprintHash: string) => {
    setShowDeviceDetails(prev => ({
      ...prev,
      [fingerprintHash]: !prev[fingerprintHash]
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'expired': return 'bg-red-100 text-red-800';
      case 'suspended': return 'bg-yellow-100 text-yellow-800';
      case 'banned': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'expired': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'suspended': return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default: return <Shield className="h-4 w-4 text-gray-600" />;
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'web': return <Globe className="h-4 w-4" />;
      case 'mobile': return <Smartphone className="h-4 w-4" />;
      case 'desktop': return <Laptop className="h-4 w-4" />;
      default: return <Monitor className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Client Management</h1>
      </div>

      {/* Search Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Search className="h-5 w-5" />
            <span>Find Client Licenses</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex space-x-4">
            <div className="flex-1">
              <Label htmlFor="email">Client Email Address</Label>
              <Input
                id="email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Enter client email address"
                required
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Searching...' : 'Find Licenses'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Client Licenses */}
      {searchEmail && (
        <Tabs defaultValue="licenses" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="licenses">Client Licenses</TabsTrigger>
            <TabsTrigger value="usage" disabled={!selectedLicense}>Usage Statistics</TabsTrigger>
            <TabsTrigger value="devices" disabled={!selectedLicense}>Device Management</TabsTrigger>
            <TabsTrigger value="integration">Integration Guide</TabsTrigger>
          </TabsList>

          <TabsContent value="licenses" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Licenses for {searchEmail}</span>
              </h2>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Mail className="h-4 w-4" />
                <span>{searchEmail}</span>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-6">
                      <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : customerLicenses?.licenses.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No licenses found for this client</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {customerLicenses?.licenses.map((license) => (
                  <Card 
                    key={license.id} 
                    className={`relative cursor-pointer transition-colors ${
                      selectedLicense?.id === license.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => setSelectedLicense(license)}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg flex items-center space-x-2">
                          {getStatusIcon(license.status)}
                          <span>{license.applicationName}</span>
                        </CardTitle>
                        <Badge className={getStatusColor(license.status)}>
                          {license.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label className="text-xs text-gray-500">License Key</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <code className="flex-1 text-sm font-mono bg-gray-100 p-2 rounded">
                            {license.licenseKey}
                          </code>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(license.licenseKey, 'License key');
                            }}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs text-gray-500">Plan</Label>
                          <p className="text-sm font-medium">{license.planName}</p>
                        </div>
                        <div>
                          <Label className="text-xs text-gray-500">Issued</Label>
                          <p className="text-sm">{new Date(license.issuedAt).toLocaleDateString()}</p>
                        </div>
                      </div>

                      {license.expiresAt && (
                        <div>
                          <Label className="text-xs text-gray-500">Expiration</Label>
                          <div className="flex items-center space-x-2 mt-1">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span className="text-sm">
                              {new Date(license.expiresAt).toLocaleDateString()}
                            </span>
                            {license.daysUntilExpiration !== undefined && (
                              <span className={`text-xs px-2 py-1 rounded ${
                                license.daysUntilExpiration <= 0 ? 'bg-red-100 text-red-800' :
                                license.daysUntilExpiration <= 7 ? 'bg-yellow-100 text-yellow-800' :
                                license.daysUntilExpiration <= 30 ? 'bg-blue-100 text-blue-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {license.daysUntilExpiration > 0 
                                  ? `${license.daysUntilExpiration} days left`
                                  : `Expired ${Math.abs(license.daysUntilExpiration)} days ago`
                                }
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex space-x-2 pt-4 border-t">
                        <Button 
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadCertificate(license.licenseKey, 'json');
                          }}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Certificate
                        </Button>

                        {license.canRenew && (
                          <Button 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenewalLicenseId(license.id);
                            }}
                          >
                            Renew
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="usage" className="space-y-4">
            {selectedLicense && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">
                    Usage Statistics - {selectedLicense.applicationName}
                  </h2>
                  <Badge variant="outline">{selectedLicense.licenseKey}</Badge>
                </div>

                {usageLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[...Array(4)].map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardContent className="p-6">
                          <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Summary Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-2">
                            <BarChart3 className="h-5 w-5 text-blue-600" />
                            <div>
                              <p className="text-sm text-gray-600">Total Validations</p>
                              <p className="text-2xl font-bold">{usageStats?.summary.totalValidations || 0}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <div>
                              <p className="text-sm text-gray-600">Success Rate</p>
                              <p className="text-2xl font-bold">
                                {usageStats?.summary.totalValidations 
                                  ? Math.round((usageStats.summary.successfulValidations / usageStats.summary.totalValidations) * 100)
                                  : 100}%
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-2">
                            <Monitor className="h-5 w-5 text-purple-600" />
                            <div>
                              <p className="text-sm text-gray-600">Active Devices</p>
                              <p className="text-2xl font-bold">{usageStats?.summary.activeDevices || 0}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center space-x-2">
                            <BarChart3 className="h-5 w-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-600">Daily Average</p>
                              <p className="text-2xl font-bold">{usageStats?.summary.averageValidationsPerDay || 0}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Validation Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Validation Activity (Last 30 Days)</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {usageStats?.validationStats.map((stat, index) => (
                            <div key={index} className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">{stat.date}</span>
                              <div className="flex items-center space-x-4">
                                <div className="flex items-center space-x-2">
                                  <div className="w-16 bg-gray-200 rounded-full h-2">
                                    <div 
                                      className="bg-green-500 h-2 rounded-full" 
                                      style={{ 
                                        width: `${stat.successCount + stat.failureCount > 0 
                                          ? (stat.successCount / (stat.successCount + stat.failureCount)) * 100 
                                          : 0}%` 
                                      }}
                                    ></div>
                                  </div>
                                  <span className="text-green-600 font-medium w-8 text-right">{stat.successCount}</span>
                                  {stat.failureCount > 0 && (
                                    <span className="text-red-600 font-medium w-8 text-right">({stat.failureCount})</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="devices" className="space-y-4">
            {selectedLicense && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">
                    Device Management - {selectedLicense.applicationName}
                  </h2>
                  <Badge variant="outline">{selectedLicense.licenseKey}</Badge>
                </div>

                {usageLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardContent className="p-6">
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {usageStats?.devices.map((device, index) => (
                      <Card key={index}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 space-y-3">
                              <div className="flex items-center space-x-3">
                                <Monitor className="h-5 w-5 text-gray-500" />
                                <div>
                                  <p className="font-medium">
                                    {device.deviceInfo?.deviceName || 
                                     device.deviceInfo?.platform || 
                                     device.deviceInfo?.brand || 
                                     'Unknown Device'}
                                  </p>
                                  <div className="flex items-center space-x-2">
                                    <Badge variant={device.isBlocked ? "destructive" : "default"}>
                                      {device.isBlocked ? 'Blocked' : 'Active'}
                                    </Badge>
                                    <span className="text-sm text-gray-500">
                                      {device.validationCount} validations
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                                <div>
                                  <span className="font-medium">First seen:</span> {new Date(device.firstSeenAt).toLocaleDateString()}
                                </div>
                                <div>
                                  <span className="font-medium">Last seen:</span> {new Date(device.lastSeenAt).toLocaleDateString()}
                                </div>
                              </div>

                              <div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => toggleDeviceDetails(device.fingerprintHash)}
                                >
                                  {showDeviceDetails[device.fingerprintHash] ? (
                                    <>
                                      <EyeOff className="h-4 w-4 mr-1" />
                                      Hide Details
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="h-4 w-4 mr-1" />
                                      Show Details
                                    </>
                                  )}
                                </Button>
                              </div>

                              {showDeviceDetails[device.fingerprintHash] && (
                                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                                  <h4 className="font-medium mb-2">Device Information</h4>
                                  <div className="space-y-2 text-sm">
                                    <div>
                                      <span className="font-medium">Fingerprint:</span>
                                      <code className="ml-2 text-xs bg-white px-2 py-1 rounded">
                                        {device.fingerprintHash}
                                      </code>
                                    </div>
                                    {Object.entries(device.deviceInfo || {}).map(([key, value]) => (
                                      <div key={key}>
                                        <span className="font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                                        <span className="ml-2">{String(value)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex flex-col space-y-2 ml-4">
                              {device.isBlocked ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeviceAction(selectedLicense.licenseKey, 'unblock', device.fingerprintHash)}
                                  className="text-green-600 border-green-600 hover:bg-green-50"
                                >
                                  <Play className="h-4 w-4 mr-1" />
                                  Unblock
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeviceAction(selectedLicense.licenseKey, 'block', device.fingerprintHash)}
                                  className="text-yellow-600 border-yellow-600 hover:bg-yellow-50"
                                >
                                  <Ban className="h-4 w-4 mr-1" />
                                  Block
                                </Button>
                              )}
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeviceAction(selectedLicense.licenseKey, 'remove', device.fingerprintHash)}
                                className="text-red-600 border-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Remove
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    {(!usageStats?.devices || usageStats.devices.length === 0) && (
                      <Card>
                        <CardContent className="text-center py-12">
                          <Monitor className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">No devices registered for this license</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="integration" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Integration Guide & SDKs</h2>
              <div className="flex items-center space-x-4">
                <Select value={selectedPlatform} onValueChange={(value: 'web' | 'mobile' | 'desktop') => setSelectedPlatform(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="web">
                      <div className="flex items-center space-x-2">
                        <Globe className="h-4 w-4" />
                        <span>Web</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="mobile">
                      <div className="flex items-center space-x-2">
                        <Smartphone className="h-4 w-4" />
                        <span>Mobile</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="desktop">
                      <div className="flex items-center space-x-2">
                        <Laptop className="h-4 w-4" />
                        <span>Desktop</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="javascript">JavaScript</SelectItem>
                    <SelectItem value="typescript">TypeScript</SelectItem>
                    <SelectItem value="python">Python</SelectItem>
                    <SelectItem value="java">Java</SelectItem>
                    <SelectItem value="csharp">C#</SelectItem>
                    <SelectItem value="php">PHP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {documentation && (
              <div className="space-y-6">
                {/* Overview */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Book className="h-5 w-5" />
                      <span>Overview</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose max-w-none">
                      <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg">
                        {documentation.overview}
                      </pre>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Start */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Code className="h-5 w-5" />
                      <span>Quick Start</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {documentation.quickStart.map((example, index) => (
                      <div key={index}>
                        <h4 className="font-medium mb-2">{example.title}</h4>
                        <p className="text-sm text-gray-600 mb-2">{example.description}</p>
                        <div className="relative">
                          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                            <code>{example.code}</code>
                          </pre>
                          <Button
                            size="sm"
                            variant="outline"
                            className="absolute top-2 right-2"
                            onClick={() => copyToClipboard(example.code, 'Code')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* SDKs */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Download className="h-5 w-5" />
                      <span>Available SDKs</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {documentation.sdks.map((sdk, index) => (
                        <div key={index} className="border rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            {getPlatformIcon(sdk.platform)}
                            <h4 className="font-medium">{sdk.name}</h4>
                            <Badge variant="outline">v{sdk.version}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{sdk.platform}</p>
                          <div className="flex space-x-2">
                            <Button size="sm" variant="outline" asChild>
                              <a href={sdk.downloadUrl} target="_blank" rel="noopener noreferrer">
                                <Download className="h-3 w-3 mr-1" />
                                Download
                              </a>
                            </Button>
                            <Button size="sm" variant="outline" asChild>
                              <a href={sdk.documentation} target="_blank" rel="noopener noreferrer">
                                <FileText className="h-3 w-3 mr-1" />
                                Docs
                              </a>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* API Reference */}
                <Card>
                  <CardHeader>
                    <CardTitle>API Reference</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {documentation.apiReference.map((api, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge variant="outline">{api.method}</Badge>
                          <code className="text-sm bg-gray-100 px-2 py-1 rounded">{api.endpoint}</code>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{api.description}</p>
                        
                        <div className="mb-3">
                          <h5 className="font-medium text-sm mb-2">Parameters:</h5>
                          <div className="space-y-1">
                            {Object.entries(api.parameters).map(([param, info]: [string, any]) => (
                              <div key={param} className="text-xs">
                                <code className="bg-gray-100 px-1 rounded">{param}</code>
                                <span className="ml-2 text-gray-600">
                                  {info.type} {info.required && <span className="text-red-500">*</span>} - {info.description}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="relative">
                          <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs overflow-x-auto">
                            <code>{api.example.code}</code>
                          </pre>
                          <Button
                            size="sm"
                            variant="outline"
                            className="absolute top-2 right-2"
                            onClick={() => copyToClipboard(api.example.code, 'API example')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Troubleshooting */}
                <Card>
                  <CardHeader>
                    <CardTitle>Troubleshooting</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {documentation.troubleshooting.map((item, index) => (
                        <div key={index} className="border-l-4 border-blue-500 pl-4">
                          <h4 className="font-medium text-sm mb-1">{item.issue}</h4>
                          <p className="text-sm text-gray-600">{item.solution}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <RenewalDialog
        licenseId={renewalLicenseId}
        isOpen={renewalLicenseId > 0}
        onClose={() => setRenewalLicenseId(0)}
      />
    </div>
  );
}
