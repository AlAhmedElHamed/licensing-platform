import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { 
  Shield, 
  BarChart3, 
  Settings, 
  Key, 
  Package, 
  Bell, 
  Users, 
  CreditCard, 
  LogOut, 
  Code,
  ChevronDown,
  Menu
} from 'lucide-react';

export function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('auth');
    navigate('/login');
  };

  const menuSections = [
    {
      label: 'Dashboard & Analytics',
      items: [
        { path: '/admin/dashboard', label: 'Dashboard', icon: BarChart3, description: 'Overview and metrics' },
        { path: '/admin/analytics', label: 'Analytics', icon: BarChart3, description: 'Detailed analytics and reports' },
      ]
    },
    {
      label: 'License Management',
      items: [
        { path: '/admin/applications', label: 'Applications', icon: Package, description: 'Manage your applications' },
        { path: '/admin/plans', label: 'Plans', icon: Settings, description: 'License plans and pricing' },
        { path: '/admin/licenses', label: 'Licenses', icon: Key, description: 'View and manage licenses' },
      ]
    },
    {
      label: 'Payments & Customers',
      items: [
        { path: '/admin/offline-payments', label: 'Offline Payments', icon: CreditCard, description: 'Process payment requests' },
        { path: '/admin/clients', label: 'Client Management', icon: Users, description: 'Manage customer accounts' },
      ]
    },
    {
      label: 'System & Tools',
      items: [
        { path: '/admin/notifications', label: 'Notifications', icon: Bell, description: 'Email notifications settings' },
        { path: '/admin/integration', label: 'Integration', icon: Code, description: 'API docs and SDKs' },
      ]
    }
  ];

  const isActiveSection = (items: any[]) => {
    return items.some(item => location.pathname === item.path);
  };

  const getActiveItem = () => {
    for (const section of menuSections) {
      const activeItem = section.items.find(item => location.pathname === item.path);
      if (activeItem) return activeItem;
    }
    return null;
  };

  const activeItem = getActiveItem();

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <Shield className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">LicenseGuard Admin</span>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            {/* Mega Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className={`flex items-center space-x-2 ${
                    activeItem ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {activeItem ? (
                    <>
                      <activeItem.icon className="h-4 w-4" />
                      <span>{activeItem.label}</span>
                    </>
                  ) : (
                    <>
                      <BarChart3 className="h-4 w-4" />
                      <span>Menu</span>
                    </>
                  )}
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-96 p-0" align="start">
                <div className="grid grid-cols-2 gap-0">
                  {menuSections.map((section, sectionIndex) => (
                    <div key={section.label} className="p-4 border-r border-b last:border-r-0 even:border-r-0">
                      <DropdownMenuLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                        {section.label}
                      </DropdownMenuLabel>
                      <div className="space-y-1">
                        {section.items.map((item) => {
                          const Icon = item.icon;
                          const isActive = location.pathname === item.path;
                          
                          return (
                            <Link
                              key={item.path}
                              to={item.path}
                              className={`flex items-start space-x-3 p-2 rounded-md transition-colors ${
                                isActive
                                  ? 'text-blue-600 bg-blue-50'
                                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                              }`}
                            >
                              <Icon className="h-4 w-4 mt-0.5 flex-shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-medium">{item.label}</div>
                                <div className="text-xs text-gray-500">{item.description}</div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Logout Button */}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center space-x-2">
            <DropdownMenu open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Menu className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-80" align="end">
                {menuSections.map((section, sectionIndex) => (
                  <div key={section.label}>
                    <DropdownMenuLabel className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {section.label}
                    </DropdownMenuLabel>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;
                      
                      return (
                        <DropdownMenuItem key={item.path} asChild>
                          <Link
                            to={item.path}
                            className={`flex items-center space-x-3 ${
                              isActive ? 'text-blue-600 bg-blue-50' : ''
                            }`}
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            <Icon className="h-4 w-4" />
                            <div>
                              <div className="font-medium">{item.label}</div>
                              <div className="text-xs text-gray-500">{item.description}</div>
                            </div>
                          </Link>
                        </DropdownMenuItem>
                      );
                    })}
                    {sectionIndex < menuSections.length - 1 && <DropdownMenuSeparator />}
                  </div>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
}
