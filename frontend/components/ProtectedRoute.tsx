import React from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'customer';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const auth = localStorage.getItem('auth');
  
  if (!auth) {
    return <Navigate to="/login" replace />;
  }

  try {
    const authData = JSON.parse(auth);
    
    if (requiredRole && authData.type !== requiredRole) {
      // Redirect to appropriate dashboard based on user type
      const redirectPath = authData.type === 'admin' ? '/admin' : '/customer';
      return <Navigate to={redirectPath} replace />;
    }

    return <>{children}</>;
  } catch (error) {
    // Invalid auth data, redirect to login
    localStorage.removeItem('auth');
    return <Navigate to="/login" replace />;
  }
}
