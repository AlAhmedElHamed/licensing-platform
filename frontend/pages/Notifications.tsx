import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { Bell, Settings, History, Mail, CheckCircle, XCircle, Clock } from 'lucide-react';
import backend from '~backend/client';

export function Notifications() {
  const [selectedApplication, setSelectedApplication] = useState<string>('all');
  const [isSettingsDialogOpen, setIsSettingsDialogOpen] = useState(false);
  const [selectedSetting, setSelectedSetting] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: () => backend.license.listApplications(),
  });

  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['notification-settings', selectedApplication],
    queryFn: () => backend.license.getNotificationSettings({
      applicationId: selectedApplication === 'all' ? undefined : parseInt(selectedApplication)
    }),
  });

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ['notification-history', selectedApplication],
    queryFn: () => backend.license.getNotificationHistory({
      applicationId: selectedApplication === 'all' ? undefined : parseInt(selectedApplication),
      limit: 20
    }),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: backend.license.updateNotificationSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      setIsSettingsDialogOpen(false);
      toast({
        title: 'Success',
        description: 'Notification settings updated successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to update notification settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to update notification settings',
        variant: 'destructive',
      });
    },
  });

  const handleToggleSetting = async (settingId: number, isEnabled: boolean) => {
    try {
      await updateSettingsMutation.mutateAsync({
        id: settingId,
        isEnabled: !isEnabled
      });
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  const openSettingsDialog = (setting: any) => {
    setSelectedSetting(setting);
    setIsSettingsDialogOpen(true);
  };

  const handleUpdateTemplate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    updateSettingsMutation.mutate({
      id: selectedSetting.id,
      emailTemplate: formData.get('emailTemplate') as string,
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-600" />;
      default: return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
        <div className="flex items-center space-x-4">
          <Select value={selectedApplication} onValueChange={setSelectedApplication}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select application" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Applications</SelectItem>
              {applications?.applications.map((app) => (
                <SelectItem key={app.id} value={app.id.toString()}>
                  {app.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>Notification Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settingsLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {settings?.settings.map((setting) => (
                  <div key={setting.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Bell className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">
                          {setting.daysBeforeExpiration} days before expiration
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Send notification {setting.daysBeforeExpiration} days before license expires
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openSettingsDialog(setting)}
                      >
                        <Mail className="h-3 w-3 mr-1" />
                        Template
                      </Button>
                      <Switch
                        checked={setting.isEnabled}
                        onCheckedChange={() => handleToggleSetting(setting.id, setting.isEnabled)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <History className="h-5 w-5" />
              <span>Recent Notifications</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {history?.notifications.map((notification) => (
                  <div key={notification.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                    <div className="mt-1">
                      {getStatusIcon(notification.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium truncate">
                          {notification.recipientEmail}
                        </span>
                        <Badge className={getStatusColor(notification.status)}>
                          {notification.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {notification.notificationType === 'expiration_warning' && notification.daysBeforeExpiration
                          ? `${notification.daysBeforeExpiration} days warning`
                          : notification.notificationType
                        } • {notification.applicationName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(notification.sentAt).toLocaleString()}
                      </p>
                      {notification.errorMessage && (
                        <p className="text-xs text-red-600 mt-1">
                          Error: {notification.errorMessage}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
                {history?.notifications.length === 0 && (
                  <p className="text-center text-gray-500 py-8">
                    No notifications sent yet
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Email Template Dialog */}
      <Dialog open={isSettingsDialogOpen} onOpenChange={setIsSettingsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Email Template - {selectedSetting?.daysBeforeExpiration} Days Warning
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateTemplate} className="space-y-4">
            <div>
              <Label htmlFor="emailTemplate">Email Template (HTML)</Label>
              <Textarea
                id="emailTemplate"
                name="emailTemplate"
                rows={15}
                defaultValue={selectedSetting?.emailTemplate || ''}
                placeholder="Enter custom HTML email template..."
                className="font-mono text-sm"
              />
              <p className="text-xs text-gray-500 mt-2">
                Available variables: {'{customerName}'}, {'{applicationName}'}, {'{planName}'}, {'{licenseKey}'}, {'{expirationDate}'}, {'{daysBeforeExpiration}'}
              </p>
            </div>
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsSettingsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateSettingsMutation.isPending}>
                {updateSettingsMutation.isPending ? 'Saving...' : 'Save Template'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
