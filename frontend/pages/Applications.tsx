import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Copy, Eye, EyeOff } from 'lucide-react';
import backend from '~backend/client';
import type { Application } from '~backend/license/types';

export function Applications() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<number, boolean>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: applications, isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => backend.license.listApplications(),
  });

  const createMutation = useMutation({
    mutationFn: backend.license.createApplication,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      setIsCreateDialogOpen(false);
      toast({
        title: 'Success',
        description: 'Application created successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to create application:', error);
      toast({
        title: 'Error',
        description: 'Failed to create application',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const allowedDomains = formData.get('allowedDomains') as string;
    
    createMutation.mutate({
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      platform: formData.get('platform') as 'web' | 'mobile' | 'desktop',
      allowedDomains: allowedDomains ? allowedDomains.split(',').map(d => d.trim()) : undefined,
      packageName: formData.get('packageName') as string || undefined,
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: `${label} copied to clipboard`,
    });
  };

  const toggleSecretVisibility = (appId: number) => {
    setShowSecrets(prev => ({
      ...prev,
      [appId]: !prev[appId]
    }));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Applications</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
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
        <h1 className="text-3xl font-bold text-gray-900">Applications</h1>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Application
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Application</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" />
              </div>
              <div>
                <Label htmlFor="platform">Platform</Label>
                <Select name="platform" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="web">Web</SelectItem>
                    <SelectItem value="mobile">Mobile</SelectItem>
                    <SelectItem value="desktop">Desktop</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="allowedDomains">Allowed Domains (comma-separated)</Label>
                <Input id="allowedDomains" name="allowedDomains" placeholder="example.com, app.example.com" />
              </div>
              <div>
                <Label htmlFor="packageName">Package Name (for mobile)</Label>
                <Input id="packageName" name="packageName" placeholder="com.example.app" />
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {applications?.applications.map((app: Application) => (
          <Card key={app.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{app.name}</CardTitle>
                <Badge variant="outline">{app.platform}</Badge>
              </div>
              {app.description && (
                <p className="text-sm text-gray-600">{app.description}</p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs text-gray-500">App Key</Label>
                <div className="flex items-center space-x-2 mt-1">
                  <code className="flex-1 text-xs bg-gray-100 p-2 rounded font-mono">
                    {app.appKey}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(app.appKey, 'App Key')}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              
              <div>
                <Label className="text-xs text-gray-500">App Secret</Label>
                <div className="flex items-center space-x-2 mt-1">
                  <code className="flex-1 text-xs bg-gray-100 p-2 rounded font-mono">
                    {showSecrets[app.id] ? app.appSecret : '••••••••••••••••'}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleSecretVisibility(app.id)}
                  >
                    {showSecrets[app.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(app.appSecret, 'App Secret')}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {app.allowedDomains && app.allowedDomains.length > 0 && (
                <div>
                  <Label className="text-xs text-gray-500">Allowed Domains</Label>
                  <div className="mt-1 space-y-1">
                    {app.allowedDomains.map((domain, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {domain}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {app.packageName && (
                <div>
                  <Label className="text-xs text-gray-500">Package Name</Label>
                  <p className="text-sm font-mono bg-gray-100 p-2 rounded mt-1">
                    {app.packageName}
                  </p>
                </div>
              )}

              <div className="text-xs text-gray-500">
                Created: {new Date(app.createdAt).toLocaleDateString()}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {applications?.applications.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">No applications found</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Application
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
