import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navigation } from './components/Navigation';
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/AdminDashboard';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { Dashboard } from './pages/Dashboard';
import { Applications } from './pages/Applications';
import { Plans } from './pages/Plans';
import { Licenses } from './pages/Licenses';
import { OfflinePayments } from './pages/OfflinePayments';
import { Notifications } from './pages/Notifications';
import { Analytics } from './pages/Analytics';
import { ClientManagement } from './pages/ClientManagement';
import { CustomerPayment } from './pages/CustomerPayment';
import { Integration } from './pages/Integration';

const queryClient = new QueryClient();

function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}

function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <main>
        {children}
      </main>
    </div>
  );
}

function AppInner() {
  // Check if user is authenticated and redirect accordingly
  const auth = localStorage.getItem('auth');
  let authData = null;
  
  try {
    authData = auth ? JSON.parse(auth) : null;
  } catch (error) {
    localStorage.removeItem('auth');
  }

  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        
        {/* Root redirect based on auth status */}
        <Route 
          path="/" 
          element={
            authData ? (
              <Navigate to={authData.type === 'admin' ? '/admin' : '/customer'} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* Admin routes - all wrapped with AdminLayout */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/dashboard" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Dashboard />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/applications" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Applications />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/plans" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Plans />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/licenses" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Licenses />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/offline-payments" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <OfflinePayments />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/notifications" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Notifications />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/analytics" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Analytics />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/clients" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <ClientManagement />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/integration" 
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout>
                <Integration />
              </AdminLayout>
            </ProtectedRoute>
          } 
        />

        {/* Customer routes - wrapped with CustomerLayout */}
        <Route 
          path="/customer" 
          element={
            <ProtectedRoute requiredRole="customer">
              <CustomerLayout>
                <CustomerDashboard />
              </CustomerLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/purchase" 
          element={
            <ProtectedRoute requiredRole="customer">
              <CustomerLayout>
                <CustomerPayment />
              </CustomerLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/integration" 
          element={
            <ProtectedRoute requiredRole="customer">
              <CustomerLayout>
                <div className="min-h-screen bg-gray-50">
                  <div className="container mx-auto px-4 py-8">
                    <Integration />
                  </div>
                </div>
              </CustomerLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/support" 
          element={
            <ProtectedRoute requiredRole="customer">
              <CustomerLayout>
                <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                  <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Support</h1>
                    <p className="text-gray-600">Contact support at support@licenseguard.com</p>
                  </div>
                </div>
              </CustomerLayout>
            </ProtectedRoute>
          } 
        />

        {/* Legacy routes for backward compatibility */}
        <Route path="/applications" element={<Navigate to="/admin/applications" replace />} />
        <Route path="/plans" element={<Navigate to="/admin/plans" replace />} />
        <Route path="/licenses" element={<Navigate to="/admin/licenses" replace />} />
        <Route path="/offline-payments" element={<Navigate to="/admin/offline-payments" replace />} />
        <Route path="/notifications" element={<Navigate to="/admin/notifications" replace />} />
        <Route path="/analytics" element={<Navigate to="/admin/analytics" replace />} />
        <Route path="/customer-portal" element={<Navigate to="/admin/clients" replace />} />
        <Route path="/customer-payment" element={<Navigate to="/customer/purchase" replace />} />
        <Route path="/integration" element={<Navigate to="/admin/integration" replace />} />

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </Router>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
