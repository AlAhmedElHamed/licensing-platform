import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Users, Monitor, Calendar } from 'lucide-react';
import backend from '~backend/client';
import type { LicensePlan } from '~backend/license/types';

export function Plans() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: plans, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: () => backend.license.listPlans(),
  });

  const createMutation = useMutation({
    mutationFn: backend.license.createPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
      setIsCreateDialogOpen(false);
      toast({
        title: 'Success',
        description: 'Plan created successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to create plan:', error);
      toast({
        title: 'Error',
        description: 'Failed to create plan',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const durationDays = formData.get('durationDays') as string;
    const maxDevices = formData.get('maxDevices') as string;
    const maxUsers = formData.get('maxUsers') as string;
    const priceMonthly = formData.get('priceMonthly') as string;
    const priceYearly = formData.get('priceYearly') as string;
    
    createMutation.mutate({
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      durationDays: durationDays ? parseInt(durationDays) : undefined,
      maxDevices: maxDevices ? parseInt(maxDevices) : 1,
      maxUsers: maxUsers ? parseInt(maxUsers) : 1,
      priceMonthly: priceMonthly ? parseFloat(priceMonthly) : undefined,
      priceYearly: priceYearly ? parseFloat(priceYearly) : undefined,
      features: {},
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">License Plans</h1>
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
        <h1 className="text-3xl font-bold text-gray-900">License Plans</h1>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Plan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Plan</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Plan Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="durationDays">Duration (days)</Label>
                  <Input 
                    id="durationDays" 
                    name="durationDays" 
                    type="number" 
                    placeholder="Leave empty for lifetime"
                  />
                </div>
                <div>
                  <Label htmlFor="maxDevices">Max Devices</Label>
                  <Input 
                    id="maxDevices" 
                    name="maxDevices" 
                    type="number" 
                    defaultValue="1"
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="maxUsers">Max Users</Label>
                <Input 
                  id="maxUsers" 
                  name="maxUsers" 
                  type="number" 
                  defaultValue="1"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priceMonthly">Monthly Price ($)</Label>
                  <Input 
                    id="priceMonthly" 
                    name="priceMonthly" 
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="priceYearly">Yearly Price ($)</Label>
                  <Input 
                    id="priceYearly" 
                    name="priceYearly" 
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>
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
        {plans?.plans.map((plan: LicensePlan) => (
          <Card key={plan.id} className="relative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                <Badge variant={plan.isActive ? "default" : "secondary"}>
                  {plan.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              {plan.description && (
                <p className="text-sm text-gray-600">{plan.description}</p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Monitor className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Max Devices</p>
                    <p className="text-sm font-medium">{plan.maxDevices}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-xs text-gray-500">Max Users</p>
                    <p className="text-sm font-medium">{plan.maxUsers}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Duration</p>
                  <p className="text-sm font-medium">
                    {plan.durationDays ? `${plan.durationDays} days` : 'Lifetime'}
                  </p>
                </div>
              </div>

              {(plan.priceMonthly || plan.priceYearly) && (
                <div className="border-t pt-4">
                  <p className="text-xs text-gray-500 mb-2">Pricing</p>
                  <div className="space-y-1">
                    {plan.priceMonthly && (
                      <p className="text-sm">
                        <span className="font-medium">${plan.priceMonthly}</span>
                        <span className="text-gray-500">/month</span>
                      </p>
                    )}
                    {plan.priceYearly && (
                      <p className="text-sm">
                        <span className="font-medium">${plan.priceYearly}</span>
                        <span className="text-gray-500">/year</span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="text-xs text-gray-500">
                Created: {new Date(plan.createdAt).toLocaleDateString()}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {plans?.plans.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">No plans found</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Plan
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
