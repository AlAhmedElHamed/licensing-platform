import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/components/ui/use-toast';
import { Plus, MoreHorizontal, Copy, Ban, Play, Trash2, RefreshCw } from 'lucide-react';
import backend from '~backend/client';
import { RenewalDialog } from '../components/RenewalDialog';

export function Licenses() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [renewalLicenseId, setRenewalLicenseId] = useState<number>(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: licenses, isLoading } = useQuery({
    queryKey: ['licenses'],
    queryFn: () => backend.license.listLicenses(),
  });

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: () => backend.license.listApplications(),
  });

  const { data: plans } = useQuery({
    queryKey: ['plans'],
    queryFn: () => backend.license.listPlans(),
  });

  const createMutation = useMutation({
    mutationFn: backend.license.createLicense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
      setIsCreateDialogOpen(false);
      toast({
        title: 'Success',
        description: 'License created successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to create license:', error);
      toast({
        title: 'Error',
        description: 'Failed to create license',
        variant: 'destructive',
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      backend.license.updateLicenseStatus({ id, status: status as 'active' | 'suspended' | 'banned' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
      toast({
        title: 'Success',
        description: 'License status updated successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to update license status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update license status',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => backend.license.deleteLicense({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
      toast({
        title: 'Success',
        description: 'License deleted successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to delete license:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete license',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    createMutation.mutate({
      applicationId: parseInt(formData.get('applicationId') as string),
      planId: parseInt(formData.get('planId') as string),
      customerEmail: formData.get('customerEmail') as string,
      customerName: formData.get('customerName') as string || undefined,
    });
  };

  const copyLicenseKey = (licenseKey: string) => {
    navigator.clipboard.writeText(licenseKey);
    toast({
      title: 'Copied',
      description: 'License key copied to clipboard',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'suspended': return 'bg-yellow-100 text-yellow-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      case 'banned': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const canRenew = (license: any) => {
    if (license.status === 'banned') return false;
    
    if (license.status === 'expired') return true;
    
    if (license.expiresAt) {
      const daysUntilExpiration = Math.ceil(
        (new Date(license.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );
      return daysUntilExpiration <= 30;
    }
    
    return false;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Licenses</h1>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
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
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Licenses</h1>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create License
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New License</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="applicationId">Application</Label>
                <Select name="applicationId" required>
                  <SelectTrigger>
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
              <div>
                <Label htmlFor="planId">Plan</Label>
                <Select name="planId" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans?.plans.filter(plan => plan.isActive).map((plan) => (
                      <SelectItem key={plan.id} value={plan.id.toString()}>
                        {plan.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="customerEmail">Customer Email</Label>
                <Input id="customerEmail" name="customerEmail" type="email" required />
              </div>
              <div>
                <Label htmlFor="customerName">Customer Name</Label>
                <Input id="customerName" name="customerName" />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {licenses?.licenses.map((license) => (
          <Card key={license.id}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center space-x-3">
                    <code className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                      {license.licenseKey}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyLicenseKey(license.licenseKey)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Badge className={getStatusColor(license.status)}>
                      {license.status}
                    </Badge>
                    {canRenew(license) && (
                      <Badge variant="outline" className="text-blue-600 border-blue-600">
                        Renewable
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span>{license.customerEmail}</span>
                    {license.customerName && <span>({license.customerName})</span>}
                    <span>•</span>
                    <span>{license.applicationName}</span>
                    <span>•</span>
                    <span>{license.planName}</span>
                  </div>
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <span>Issued: {new Date(license.issuedAt).toLocaleDateString()}</span>
                    {license.expiresAt && (
                      <span>Expires: {new Date(license.expiresAt).toLocaleDateString()}</span>
                    )}
                    <span>Validations: {license.validationCount}</span>
                    {license.lastValidatedAt && (
                      <span>Last validated: {new Date(license.lastValidatedAt).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {canRenew(license) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRenewalLicenseId(license.id)}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Renew
                    </Button>
                  )}
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => setRenewalLicenseId(license.id)}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Renew/Upgrade
                      </DropdownMenuItem>
                      {license.status === 'suspended' && (
                        <DropdownMenuItem
                          onClick={() => updateStatusMutation.mutate({ id: license.id, status: 'active' })}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Reactivate
                        </DropdownMenuItem>
                      )}
                      {license.status === 'active' && (
                        <DropdownMenuItem
                          onClick={() => updateStatusMutation.mutate({ id: license.id, status: 'suspended' })}
                        >
                          <Ban className="h-4 w-4 mr-2" />
                          Suspend
                        </DropdownMenuItem>
                      )}
                      {license.status !== 'banned' && (
                        <DropdownMenuItem
                          onClick={() => updateStatusMutation.mutate({ id: license.id, status: 'banned' })}
                        >
                          <Ban className="h-4 w-4 mr-2" />
                          Ban
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => deleteMutation.mutate(license.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {licenses?.licenses.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">No licenses found</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First License
            </Button>
          </CardContent>
        </Card>
      )}

      <RenewalDialog
        licenseId={renewalLicenseId}
        isOpen={renewalLicenseId > 0}
        onClose={() => setRenewalLicenseId(0)}
      />
    </div>
  );
}
