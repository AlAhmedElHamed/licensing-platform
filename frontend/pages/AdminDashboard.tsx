import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Shield, Users, Activity, AlertTriangle, Settings, BarChart3 } from 'lucide-react';
import backend from '~backend/client';

export function AdminDashboard() {
  const navigate = useNavigate();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => backend.license.getLicenseAnalytics(),
  });

  const stats = [
    {
      title: 'Total Licenses',
      value: analytics?.totalLicenses || 0,
      icon: Shield,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      href: '/admin/licenses',
    },
    {
      title: 'Active Licenses',
      value: analytics?.activeLicenses || 0,
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      href: '/admin/licenses',
    },
    {
      title: 'Validations Today',
      value: analytics?.validationsToday || 0,
      icon: Activity,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      href: '/admin/analytics',
    },
    {
      title: 'Issues',
      value: (analytics?.suspendedLicenses || 0) + (analytics?.bannedLicenses || 0),
      icon: AlertTriangle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      href: '/admin/licenses',
    },
  ];

  const quickActions = [
    { title: 'Manage Applications', href: '/admin/applications', icon: Settings },
    { title: 'License Plans', href: '/admin/plans', icon: Shield },
    { title: 'Offline Payments', href: '/admin/offline-payments', icon: Activity },
    { title: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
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
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <Badge variant="outline" className="text-sm">
          Real-time monitoring
        </Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card 
              key={stat.title} 
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(stat.href)}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-md ${stat.bgColor}`}>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Button
                  key={action.title}
                  variant="outline"
                  className="h-20 flex flex-col space-y-2"
                  onClick={() => navigate(action.href)}
                >
                  <Icon className="h-6 w-6" />
                  <span className="text-sm">{action.title}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* License Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>License Status Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Active</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full" 
                    style={{ 
                      width: `${analytics?.totalLicenses ? (analytics.activeLicenses / analytics.totalLicenses) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="text-sm font-medium">{analytics?.activeLicenses || 0}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Expired</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-500 h-2 rounded-full" 
                    style={{ 
                      width: `${analytics?.totalLicenses ? (analytics.expiredLicenses / analytics.totalLicenses) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="text-sm font-medium">{analytics?.expiredLicenses || 0}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Suspended</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-orange-500 h-2 rounded-full" 
                    style={{ 
                      width: `${analytics?.totalLicenses ? (analytics.suspendedLicenses / analytics.totalLicenses) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="text-sm font-medium">{analytics?.suspendedLicenses || 0}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Banned</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-red-500 h-2 rounded-full" 
                    style={{ 
                      width: `${analytics?.totalLicenses ? (analytics.bannedLicenses / analytics.totalLicenses) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
                <span className="text-sm font-medium">{analytics?.bannedLicenses || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Validations this week</span>
                <span className="text-sm font-medium">{analytics?.validationsThisWeek || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Active devices</span>
                <span className="text-sm font-medium">{analytics?.deviceCount || 0}</span>
              </div>
              <div className="pt-4 border-t">
                <h4 className="text-sm font-medium text-gray-900 mb-2">Daily Validations</h4>
                <div className="space-y-2">
                  {analytics?.recentValidations?.slice(0, 5).map((validation, index) => (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">{validation.date}</span>
                      <span className="font-medium">{validation.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
