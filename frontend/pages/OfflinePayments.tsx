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
import { CreditCard, Phone, FileText, Image, CheckCircle, XCircle, Clock, Eye, MessageSquare } from 'lucide-react';
import backend from '~backend/client';

export function OfflinePayments() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: paymentRequests, isLoading } = useQuery({
    queryKey: ['offline-payments', selectedStatus],
    queryFn: () => backend.license.listOfflinePaymentRequests({
      status: selectedStatus === 'all' ? undefined : selectedStatus
    }),
  });

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: () => backend.license.listApplications(),
  });

  const approveMutation = useMutation({
    mutationFn: backend.license.approveOfflinePayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offline-payments'] });
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
      setIsApproveDialogOpen(false);
      setSelectedRequest(null);
      toast({
        title: 'Success',
        description: 'Payment approved successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to approve payment:', error);
      toast({
        title: 'Error',
        description: 'Failed to approve payment',
        variant: 'destructive',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: backend.license.rejectOfflinePayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offline-payments'] });
      setIsRejectDialogOpen(false);
      setSelectedRequest(null);
      toast({
        title: 'Success',
        description: 'Payment rejected successfully',
      });
    },
    onError: (error) => {
      console.error('Failed to reject payment:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject payment',
        variant: 'destructive',
      });
    },
  });

  const handleApprove = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    approveMutation.mutate({
      id: selectedRequest.id,
      adminNotes: formData.get('adminNotes') as string,
      approvedBy: 'Admin', // In a real app, this would come from auth context
      applicationId: selectedRequest.paymentType === 'one_time' && !selectedRequest.licenseId 
        ? parseInt(formData.get('applicationId') as string)
        : undefined,
      customerEmail: selectedRequest.paymentType === 'one_time' && !selectedRequest.licenseId
        ? formData.get('customerEmail') as string
        : undefined,
      customerName: selectedRequest.paymentType === 'one_time' && !selectedRequest.licenseId
        ? formData.get('customerName') as string
        : undefined,
    });
  };

  const handleReject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    rejectMutation.mutate({
      id: selectedRequest.id,
      rejectionReason: formData.get('rejectionReason') as string,
      rejectedBy: 'Admin', // In a real app, this would come from auth context
      adminNotes: formData.get('adminNotes') as string,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'approved': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-600" />;
      case 'expired': return <XCircle className="h-4 w-4 text-gray-600" />;
      default: return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getPaymentTypeLabel = (type: string) => {
    switch (type) {
      case 'one_time': return 'One-time Purchase';
      case 'subscription_monthly': return 'Monthly Subscription';
      case 'subscription_yearly': return 'Yearly Subscription';
      case 'renewal': return 'License Renewal';
      default: return type;
    }
  };

  const extractCustomerInfo = (customerNote: string) => {
    const emailMatch = customerNote.match(/Email:\s*([^\n]+)/);
    const nameMatch = customerNote.match(/Name:\s*([^\n]+)/);
    
    return {
      email: emailMatch ? emailMatch[1].trim() : '',
      name: nameMatch ? nameMatch[1].trim() : ''
    };
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Offline Payments</h1>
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
        <h1 className="text-3xl font-bold text-gray-900">Offline Payments</h1>
        <div className="flex items-center space-x-4">
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {paymentRequests?.requests.map((request) => (
          <Card key={request.id} className="relative">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-50 rounded-md">
                      <CreditCard className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{getPaymentTypeLabel(request.paymentType)}</span>
                        <Badge className={getStatusColor(request.status)}>
                          {getStatusIcon(request.status)}
                          <span className="ml-1">{request.status}</span>
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {request.planName} • ${request.amount} {request.currency}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span>{request.customerPhone}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-gray-400" />
                      <span className="truncate">{request.paymentText.substring(0, 30)}...</span>
                    </div>
                    {request.paymentScreenshotUrl && (
                      <div className="flex items-center space-x-2">
                        <Image className="h-4 w-4 text-gray-400" />
                        <span>Screenshot attached</span>
                      </div>
                    )}
                    {request.licenseKey && (
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                          {request.licenseKey}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <span>Submitted: {new Date(request.createdAt).toLocaleString()}</span>
                    <span>Expires: {new Date(request.expiresAt).toLocaleString()}</span>
                    {request.approvedAt && (
                      <span>Approved: {new Date(request.approvedAt).toLocaleString()}</span>
                    )}
                    {request.rejectedAt && (
                      <span>Rejected: {new Date(request.rejectedAt).toLocaleString()}</span>
                    )}
                  </div>

                  {(request.adminNotes || request.rejectionReason) && (
                    <div className="p-3 bg-gray-50 rounded-md">
                      <p className="text-sm text-gray-700">
                        <strong>Admin Notes:</strong> {request.adminNotes || request.rejectionReason}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedRequest(request);
                      setIsDetailsDialogOpen(true);
                    }}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Details
                  </Button>

                  {request.status === 'pending' && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setIsApproveDialogOpen(true);
                        }}
                        className="text-green-600 border-green-600 hover:bg-green-50"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setIsRejectDialogOpen(true);
                        }}
                        className="text-red-600 border-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {paymentRequests?.requests.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No payment requests found</p>
          </CardContent>
        </Card>
      )}

      {/* Payment Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payment Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-gray-500">Payment Type</Label>
                  <p className="font-medium">{getPaymentTypeLabel(selectedRequest.paymentType)}</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Amount</Label>
                  <p className="font-medium">${selectedRequest.amount} {selectedRequest.currency}</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Plan</Label>
                  <p className="font-medium">{selectedRequest.planName}</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Status</Label>
                  <Badge className={getStatusColor(selectedRequest.status)}>
                    {selectedRequest.status}
                  </Badge>
                </div>
              </div>

              <div>
                <Label className="text-sm text-gray-500">Customer Phone</Label>
                <p className="font-medium">{selectedRequest.customerPhone}</p>
              </div>

              <div>
                <Label className="text-sm text-gray-500">Payment Details</Label>
                <div className="mt-2 p-3 bg-gray-50 rounded-md">
                  <p className="text-sm whitespace-pre-wrap">{selectedRequest.paymentText}</p>
                </div>
              </div>

              {selectedRequest.paymentScreenshotUrl && (
                <div>
                  <Label className="text-sm text-gray-500">Payment Screenshot</Label>
                  <div className="mt-2">
                    <img 
                      src={selectedRequest.paymentScreenshotUrl} 
                      alt="Payment screenshot"
                      className="max-w-full h-auto rounded-md border"
                    />
                  </div>
                </div>
              )}

              {selectedRequest.customerNote && (
                <div>
                  <Label className="text-sm text-gray-500">Customer Note</Label>
                  <div className="mt-2 p-3 bg-gray-50 rounded-md">
                    <p className="text-sm whitespace-pre-wrap">{selectedRequest.customerNote}</p>
                  </div>
                </div>
              )}

              {selectedRequest.licenseKey && (
                <div>
                  <Label className="text-sm text-gray-500">Associated License</Label>
                  <code className="block text-sm font-mono bg-gray-100 p-2 rounded mt-1">
                    {selectedRequest.licenseKey}
                  </code>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Payment Dialog */}
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Payment Request</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleApprove} className="space-y-4">
            {selectedRequest?.paymentType === 'one_time' && !selectedRequest?.licenseId && (
              <>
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
                  <Label htmlFor="customerEmail">Customer Email</Label>
                  <Input 
                    id="customerEmail" 
                    name="customerEmail" 
                    type="email" 
                    required 
                    defaultValue={selectedRequest ? extractCustomerInfo(selectedRequest.customerNote || '').email : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="customerName">Customer Name</Label>
                  <Input 
                    id="customerName" 
                    name="customerName" 
                    defaultValue={selectedRequest ? extractCustomerInfo(selectedRequest.customerNote || '').name : ''}
                  />
                </div>
              </>
            )}
            <div>
              <Label htmlFor="adminNotes">Admin Notes</Label>
              <Textarea id="adminNotes" name="adminNotes" placeholder="Optional notes about the approval..." />
            </div>
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsApproveDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={approveMutation.isPending}>
                {approveMutation.isPending ? 'Approving...' : 'Approve Payment'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Payment Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Payment Request</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-4">
            <div>
              <Label htmlFor="rejectionReason">Rejection Reason</Label>
              <Textarea 
                id="rejectionReason" 
                name="rejectionReason" 
                required 
                placeholder="Please provide a reason for rejection..."
              />
            </div>
            <div>
              <Label htmlFor="adminNotes">Additional Admin Notes</Label>
              <Textarea id="adminNotes" name="adminNotes" placeholder="Optional additional notes..." />
            </div>
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsRejectDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={rejectMutation.isPending}
                variant="destructive"
              >
                {rejectMutation.isPending ? 'Rejecting...' : 'Reject Payment'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
