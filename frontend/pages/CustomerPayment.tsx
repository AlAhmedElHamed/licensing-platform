import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { CreditCard, Phone, FileText, Image, Upload, CheckCircle } from 'lucide-react';
import backend from '~backend/client';

export function CustomerPayment() {
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [paymentType, setPaymentType] = useState<string>('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toast } = useToast();

  const { data: plans } = useQuery({
    queryKey: ['plans'],
    queryFn: () => backend.license.listPlans(),
  });

  const submitPaymentMutation = useMutation({
    mutationFn: backend.license.createOfflinePaymentRequest,
    onSuccess: () => {
      setIsSubmitted(true);
      toast({
        title: 'Success',
        description: 'Payment request submitted successfully. You will be contacted once verified.',
      });
    },
    onError: (error) => {
      console.error('Failed to submit payment request:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit payment request',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    if (!selectedPlan || !paymentType) {
      toast({
        title: 'Error',
        description: 'Please select a plan and payment type',
        variant: 'destructive',
      });
      return;
    }

    const amount = paymentType === 'subscription_monthly' 
      ? selectedPlan.priceMonthly 
      : paymentType === 'subscription_yearly'
      ? selectedPlan.priceYearly
      : selectedPlan.priceMonthly || selectedPlan.priceYearly || 0;

    // In a real implementation, you would upload the screenshot to object storage
    // and get a URL. For now, we'll simulate this.
    const screenshotUrl = screenshotFile ? `https://example.com/screenshots/${Date.now()}.jpg` : undefined;

    submitPaymentMutation.mutate({
      planId: selectedPlan.id,
      paymentType: paymentType as 'one_time' | 'subscription_monthly' | 'subscription_yearly',
      amount: amount,
      customerPhone: formData.get('customerPhone') as string,
      paymentText: formData.get('paymentText') as string,
      paymentScreenshotUrl: screenshotUrl,
      customerNote: formData.get('customerNote') as string,
      customerEmail: formData.get('customerEmail') as string,
      customerName: formData.get('customerName') as string,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: 'Error',
          description: 'File size must be less than 5MB',
          variant: 'destructive',
        });
        return;
      }
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Error',
          description: 'Please select an image file',
          variant: 'destructive',
        });
        return;
      }
      setScreenshotFile(file);
    }
  };

  if (isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardContent className="text-center py-12">
            <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Request Submitted!</h2>
            <p className="text-gray-600 mb-6">
              Your payment request has been submitted successfully. Our team will verify your payment and activate your license within 24 hours.
            </p>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>What happens next?</strong><br />
                1. Our team will verify your payment details<br />
                2. Once verified, your license will be activated<br />
                3. You'll receive your license key via email
              </p>
            </div>
            <Button 
              className="mt-6" 
              onClick={() => {
                setIsSubmitted(false);
                setSelectedPlan(null);
                setPaymentType('');
                setScreenshotFile(null);
              }}
            >
              Submit Another Payment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Purchase License</h1>
        <p className="text-gray-600 mt-2">
          Submit your payment details for manual verification and license activation
        </p>
      </div>

      {/* Plan Selection */}
      <Card>
        <CardHeader>
          <CardTitle>1. Select a Plan</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans?.plans.filter(plan => plan.isActive).map((plan) => (
              <div
                key={plan.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedPlan?.id === plan.id 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedPlan(plan)}
              >
                <h3 className="font-semibold">{plan.name}</h3>
                {plan.description && (
                  <p className="text-sm text-gray-600 mt-1">{plan.description}</p>
                )}
                <div className="mt-3 space-y-1">
                  <div className="text-sm text-gray-600">
                    Duration: {plan.durationDays ? `${plan.durationDays} days` : 'Lifetime'}
                  </div>
                  <div className="text-sm text-gray-600">
                    Max Devices: {plan.maxDevices}
                  </div>
                  {(plan.priceMonthly || plan.priceYearly) && (
                    <div className="mt-2 pt-2 border-t">
                      {plan.priceMonthly && (
                        <div className="text-sm font-medium">${plan.priceMonthly}/month</div>
                      )}
                      {plan.priceYearly && (
                        <div className="text-sm font-medium">${plan.priceYearly}/year</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Payment Type Selection */}
      {selectedPlan && (
        <Card>
          <CardHeader>
            <CardTitle>2. Select Payment Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {selectedPlan.priceMonthly && (
                <div
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    paymentType === 'subscription_monthly' 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setPaymentType('subscription_monthly')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">Monthly Subscription</h4>
                      <p className="text-sm text-gray-600">Recurring monthly payment</p>
                    </div>
                    <div className="text-lg font-bold">${selectedPlan.priceMonthly}/month</div>
                  </div>
                </div>
              )}
              
              {selectedPlan.priceYearly && (
                <div
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    paymentType === 'subscription_yearly' 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setPaymentType('subscription_yearly')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">Yearly Subscription</h4>
                      <p className="text-sm text-gray-600">Recurring yearly payment</p>
                    </div>
                    <div className="text-lg font-bold">${selectedPlan.priceYearly}/year</div>
                  </div>
                </div>
              )}
              
              <div
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  paymentType === 'one_time' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setPaymentType('one_time')}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">One-time Purchase</h4>
                    <p className="text-sm text-gray-600">Single payment for license duration</p>
                  </div>
                  <div className="text-lg font-bold">
                    ${selectedPlan.priceMonthly || selectedPlan.priceYearly || 'Contact us'}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Details Form */}
      {selectedPlan && paymentType && (
        <Card>
          <CardHeader>
            <CardTitle>3. Payment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customerName">Full Name</Label>
                  <Input id="customerName" name="customerName" required />
                </div>
                <div>
                  <Label htmlFor="customerEmail">Email Address</Label>
                  <Input id="customerEmail" name="customerEmail" type="email" required />
                </div>
              </div>

              <div>
                <Label htmlFor="customerPhone">Phone Number</Label>
                <Input 
                  id="customerPhone" 
                  name="customerPhone" 
                  type="tel" 
                  required 
                  placeholder="+1234567890"
                />
              </div>

              <div>
                <Label htmlFor="paymentText">Payment Details</Label>
                <Textarea 
                  id="paymentText" 
                  name="paymentText" 
                  required 
                  rows={4}
                  placeholder="Please provide details about your payment method and transaction (e.g., bank transfer details, transaction ID, payment method used, etc.)"
                />
              </div>

              <div>
                <Label htmlFor="paymentScreenshot">Payment Screenshot (Optional)</Label>
                <div className="mt-2">
                  <input
                    type="file"
                    id="paymentScreenshot"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('paymentScreenshot')?.click()}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {screenshotFile ? screenshotFile.name : 'Upload Payment Screenshot'}
                  </Button>
                  {screenshotFile && (
                    <p className="text-sm text-green-600 mt-2">
                      ✓ File selected: {screenshotFile.name}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="customerNote">Additional Notes (Optional)</Label>
                <Textarea 
                  id="customerNote" 
                  name="customerNote" 
                  rows={3}
                  placeholder="Any additional information or special requests..."
                />
              </div>

              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Important Information:</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Your payment will be manually verified by our team</li>
                  <li>• License activation typically takes 24 hours after payment verification</li>
                  <li>• You will receive your license key via email once approved</li>
                  <li>• Payment requests expire after 7 days if not processed</li>
                </ul>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={submitPaymentMutation.isPending} className="px-8">
                  {submitPaymentMutation.isPending ? 'Submitting...' : 'Submit Payment Request'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
