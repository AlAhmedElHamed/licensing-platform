import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  LogOut, 
  Download, 
  CreditCard,
  Monitor,
  Eye,
  EyeOff,
  Copy
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import backend from '~backend/client';
import { RenewalDialog } from '../components/RenewalDialog';

export function CustomerDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [renewalLicenseId, setRenewalLicenseId] = useState<number>(0);
  const [showLicenseKeys, setShowLicenseKeys] = useState<Record<number, boolean>>({});

  // Get customer email from auth
  const auth = JSON.parse(localStorage.getItem('auth') || '{}');
  const customerEmail = auth.email;

  const { data: customerLicenses, isLoading } = useQuery({
    queryKey: ['customer-licenses', customerEmail],
    queryFn: () => backend.license.getCustomerLicenses({ email: customerEmail }),
    enabled: !!customerEmail,
  });

  const handleLogout = () => {
    localStorage.removeItem('auth');
    navigate('/login');
  };

  const handleDownloadCertificate = async (licenseKey: string, format: 'pdf' | 'json' = 'json') => {
    try {
      const result = await backend.license.generateLicenseCertificate({ 
        licenseKey, 
        format 
      });
      
      if (format === 'json') {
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

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: `${label} copied to clipboard`,
    });
  };

  const toggleLicenseKeyVisibility = (licenseId: number) => {
    setShowLicenseKeys(prev => ({
      ...prev,
      [licenseId]: !prev[licenseId]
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Shield className="h-8 w-8 text-blue-600" />
                <span className="text-xl font-bold text-gray-900">LicenseGuard</span>
              </div>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
        
        <div className="container mx-auto px-4 py-8">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900">My Licenses</h1>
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Shield className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">LicenseGuard</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Welcome, {auth.name}</span>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">My Licenses</h1>
            <Button onClick={() => navigate('/customer/purchase')}>
              <CreditCard className="h-4 w-4 mr-2" />
              Purchase License
            </Button>
          </div>

          {customerLicenses?.licenses.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No licenses found</h3>
                <p className="text-gray-500 mb-6">
                  You don't have any licenses yet. Purchase your first license to get started.
                </p>
                <Button onClick={() => navigate('/customer/purchase')}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Purchase License
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {customerLicenses?.licenses.map((license) => (
                <Card key={license.id} className="relative">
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
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500">License Key</span>
                        <div className="flex items-center space-x-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleLicenseKeyVisibility(license.id)}
                            className="h-6 w-6 p-0"
                          >
                            {showLicenseKeys[license.id] ? (
                              <EyeOff className="h-3 w-3" />
                            ) : (
                              <Eye className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(license.licenseKey, 'License key')}
                            className="h-6 w-6 p-0"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <code className="block text-sm font-mono bg-gray-100 p-2 rounded">
                        {showLicenseKeys[license.id] 
                          ? license.licenseKey 
                          : '••••••••-••••-••••-••••-••••••••••••'
                        }
                      </code>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-xs text-gray-500">Plan</span>
                        <p className="text-sm font-medium">{license.planName}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Issued</span>
                        <p className="text-sm">{new Date(license.issuedAt).toLocaleDateString()}</p>
                      </div>
                    </div>

                    {license.expiresAt && (
                      <div>
                        <span className="text-xs text-gray-500">Expiration</span>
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
                        onClick={() => handleDownloadCertificate(license.licenseKey, 'json')}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Certificate
                      </Button>

                      {license.canRenew && (
                        <Button 
                          size="sm"
                          onClick={() => setRenewalLicenseId(license.id)}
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

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button
                  variant="outline"
                  className="h-20 flex flex-col space-y-2"
                  onClick={() => navigate('/customer/purchase')}
                >
                  <CreditCard className="h-6 w-6" />
                  <span className="text-sm">Purchase License</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-20 flex flex-col space-y-2"
                  onClick={() => navigate('/customer/integration')}
                >
                  <Monitor className="h-6 w-6" />
                  <span className="text-sm">Integration Guide</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-20 flex flex-col space-y-2"
                  onClick={() => navigate('/customer/support')}
                >
                  <Shield className="h-6 w-6" />
                  <span className="text-sm">Support</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <RenewalDialog
        licenseId={renewalLicenseId}
        isOpen={renewalLicenseId > 0}
        onClose={() => setRenewalLicenseId(0)}
      />
    </div>
  );
}
