import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Calendar, CreditCard, Zap, Star, Clock } from 'lucide-react';
import backend from '~backend/client';

interface RenewalDialogProps {
  licenseId: number;
  isOpen: boolean;
  onClose: () => void;
}

export function RenewalDialog({ licenseId, isOpen, onClose }: RenewalDialogProps) {
  const [selectedOption, setSelectedOption] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: renewalData, isLoading } = useQuery({
    queryKey: ['renewal-options', licenseId],
    queryFn: () => backend.license.getRenewalOptions({ id: licenseId }),
    enabled: isOpen && licenseId > 0,
  });

  const renewMutation = useMutation({
    mutationFn: backend.license.renewLicense,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      onClose();
      toast({
        title: 'Success',
        description: data.message,
      });
    },
    onError: (error) => {
      console.error('Failed to renew license:', error);
      toast({
        title: 'Error',
        description: 'Failed to renew license',
        variant: 'destructive',
      });
    },
  });

  const handleRenewal = () => {
    if (!selectedOption || !renewalData) return;

    const option = renewalData.options.find(opt => 
      `${opt.type}-${opt.planId || 'current'}-${opt.extensionDays || ''}-${opt.billingCycle || ''}` === selectedOption
    );

    if (!option) return;

    const renewalRequest: any = { id: licenseId };

    switch (option.type) {
      case 'extend':
        renewalRequest.extensionDays = option.extensionDays;
        break;
      case 'upgrade':
        renewalRequest.newPlanId = option.planId;
        break;
      case 'subscription':
        renewalRequest.convertToSubscription = true;
        renewalRequest.billingCycle = option.billingCycle;
        if (option.planId !== renewalData.license.id) {
          renewalRequest.newPlanId = option.planId;
        }
        break;
    }

    renewMutation.mutate(renewalRequest);
  };

  const getOptionIcon = (type: string) => {
    switch (type) {
      case 'extend': return <Clock className="h-4 w-4" />;
      case 'upgrade': return <Zap className="h-4 w-4" />;
      case 'subscription': return <CreditCard className="h-4 w-4" />;
      default: return <Calendar className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'expired': return 'bg-red-100 text-red-800';
      case 'suspended': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>License Renewal Options</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="animate-pulse space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Renew License</DialogTitle>
        </DialogHeader>

        {renewalData && (
          <div className="space-y-6">
            {/* Current License Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Current License</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-gray-500">License Key</Label>
                    <p className="font-mono text-sm">{renewalData.license.licenseKey}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-gray-500">Status</Label>
                    <div className="mt-1">
                      <Badge className={getStatusColor(renewalData.license.status)}>
                        {renewalData.license.status}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm text-gray-500">Current Plan</Label>
                    <p className="text-sm">{renewalData.license.currentPlanName}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-gray-500">Customer</Label>
                    <p className="text-sm">
                      {renewalData.license.customerName || renewalData.license.customerEmail}
                    </p>
                  </div>
                  {renewalData.license.expiresAt && (
                    <div>
                      <Label className="text-sm text-gray-500">Expires</Label>
                      <p className="text-sm">
                        {new Date(renewalData.license.expiresAt).toLocaleDateString()}
                        {renewalData.license.daysUntilExpiration !== undefined && (
                          <span className={`ml-2 text-xs ${
                            renewalData.license.daysUntilExpiration <= 7 ? 'text-red-600' :
                            renewalData.license.daysUntilExpiration <= 30 ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            ({renewalData.license.daysUntilExpiration > 0 
                              ? `${renewalData.license.daysUntilExpiration} days left`
                              : `Expired ${Math.abs(renewalData.license.daysUntilExpiration)} days ago`
                            })
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Renewal Options */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Choose Renewal Option</h3>
              <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
                <div className="space-y-3">
                  {renewalData.options.map((option, index) => {
                    const optionId = `${option.type}-${option.planId || 'current'}-${option.extensionDays || ''}-${option.billingCycle || ''}`;
                    
                    return (
                      <div key={index} className="relative">
                        <RadioGroupItem
                          value={optionId}
                          id={optionId}
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor={optionId}
                          className="flex items-center space-x-4 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 peer-checked:border-blue-500 peer-checked:bg-blue-50"
                        >
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="p-2 bg-gray-100 rounded-md">
                              {getOptionIcon(option.type)}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <p className="font-medium">{option.description}</p>
                                {option.recommended && (
                                  <Badge variant="default" className="bg-blue-100 text-blue-800">
                                    <Star className="h-3 w-3 mr-1" />
                                    Recommended
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                <span className="capitalize">{option.type}</span>
                                {option.planName && option.planName !== renewalData.license.currentPlanName && (
                                  <span>→ {option.planName}</span>
                                )}
                                {option.extensionDays && (
                                  <span>+{option.extensionDays} days</span>
                                )}
                                {option.billingCycle && (
                                  <span>{option.billingCycle} billing</span>
                                )}
                              </div>
                            </div>
                            {option.price && (
                              <div className="text-right">
                                <p className="font-semibold text-lg">${option.price}</p>
                                {option.billingCycle && (
                                  <p className="text-xs text-gray-500">/{option.billingCycle}</p>
                                )}
                              </div>
                            )}
                          </div>
                        </Label>
                      </div>
                    );
                  })}
                </div>
              </RadioGroup>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                onClick={handleRenewal}
                disabled={!selectedOption || renewMutation.isPending}
              >
                {renewMutation.isPending ? 'Processing...' : 'Renew License'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
