import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Activity, 
  Bell, 
  Settings, 
  Database, 
  FileText, 
  AlertTriangle,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  Menu,
  X,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useWebSocket } from '../hooks/useWebSocket';

interface Notification {
  id: number;
  metric: string;
  value: number;
  severity: string;
  timestamp: string;
  read: boolean;
}

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  const location = useLocation();
  const { status: wsStatus, data: liveData } = useWebSocket();

  // Tick time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll alerts to update notification bell
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await fetch('/api/alerts');
        if (res.ok) {
          const data = await res.json();
          // Filter unread alerts or show latest 5
          const formatted = data.map((d: any) => ({
            id: d.id,
            metric: d.metric,
            value: d.value,
            severity: d.severity,
            timestamp: d.timestamp,
            read: false
          }));
          setNotifications(formatted.slice(0, 10));
        }
      } catch (err) {
        console.error("Failed to fetch alerts for layout:", err);
      }
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, 10000); // refresh notifications every 10s
    return () => clearInterval(interval);
  }, []);

  // Determine overall health score and text
  const healthScore = liveData?.health_score ?? 100;
  let healthText = "Healthy";
  let healthColor = "text-emerald-400 bg-emerald-400/10 border-emerald-500/30";
  let healthDot = "bg-emerald-500";

  if (wsStatus === 'disconnected') {
    healthText = "Disconnected";
    healthColor = "text-gray-400 bg-gray-400/10 border-gray-500/30";
    healthDot = "bg-gray-500";
  } else if (healthScore < 60) {
    healthText = "Critical";
    healthColor = "text-red-400 bg-red-400/10 border-red-500/30";
    healthDot = "bg-red-500";
  } else if (healthScore < 85) {
    healthText = "Warning";
    healthColor = "text-amber-400 bg-amber-400/10 border-amber-500/30";
    healthDot = "bg-amber-500";
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Metrics', path: '/metrics', icon: Activity },
    { name: 'Alerts', path: '/alerts', icon: AlertTriangle },
    { name: 'Prometheus', path: '/prometheus', icon: Database },
    { name: 'Logs', path: '/logs', icon: FileText },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-darkBg text-gray-100 overflow-hidden">
      {/* Sidebar for Desktop */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 glass-panel border-r border-cardBorder flex flex-col transform transition-transform duration-300 md:translate-x-0 md:static md:inset-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-cardBorder">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">INFRAWATCH</span>
              <span className="block text-[10px] text-indigo-400 font-semibold tracking-widest uppercase">AI Observability</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) => 
                  `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive 
                      ? 'bg-indigo-600/15 text-indigo-400 border-l-2 border-indigo-500 font-medium' 
                      : 'text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                  }`
                }
              >
                <Icon className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
                <span className="text-sm">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-cardBorder bg-gray-900/20">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Agent Status:</span>
            <div className="flex items-center space-x-1.5">
              <span className={`h-2 w-2 rounded-full ${wsStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
              <span className="capitalize font-semibold text-gray-400">{wsStatus}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-cardBorder glass-panel z-40">
          {/* Mobile menu trigger & title */}
          <div className="flex items-center space-x-4">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60">
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center space-x-2 bg-gray-900/60 border border-cardBorder rounded-lg px-3 py-1.5 w-64">
              <Search className="h-4 w-4 text-gray-500" />
              <input 
                type="text" 
                placeholder="Search dashboard..." 
                className="bg-transparent border-none text-xs focus:ring-0 outline-none text-gray-300 w-full placeholder-gray-500"
              />
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center space-x-4">
            {/* Health Badge */}
            <div className={`hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${healthColor}`}>
              <span className={`h-2 w-2 rounded-full ${healthDot} ${wsStatus === 'connected' ? 'animate-ping' : ''}`}></span>
              <span>System: {healthText}</span>
              {wsStatus === 'connected' && <span className="text-[10px] text-gray-400">({healthScore}%)</span>}
            </div>

            {/* Time Indicator */}
            <div className="hidden lg:flex flex-col text-right">
              <span className="text-xs font-medium text-gray-300">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className="text-[10px] text-gray-500 tracking-wider font-semibold">UTC+05:30</span>
            </div>

            {/* Sound Toggler */}
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)} 
              title={soundEnabled ? "Mute notification sound" : "Unmute notification sound"}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60 transition-colors"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-gray-600" />}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)} 
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60 transition-colors relative"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-darkBg animate-pulse"></span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 rounded-xl glass-panel border border-cardBorder shadow-2xl p-4 z-50 text-xs">
                  <div className="flex items-center justify-between border-b border-cardBorder pb-2 mb-2">
                    <span className="font-semibold text-gray-200">System Alerts</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-indigo-400 hover:text-indigo-300 text-[10px] font-medium">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-gray-500">No recent alerts triggered.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-2 rounded-lg border transition-colors ${n.read ? 'bg-gray-900/10 border-transparent text-gray-400' : 'bg-gray-800/30 border-gray-700/50 text-gray-200'}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-bold uppercase tracking-wider text-[10px] text-red-400 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" /> {n.severity}
                            </span>
                            <span className="text-[9px] text-gray-500">
                              {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="mt-1 text-gray-300">
                            <span className="font-semibold text-white capitalize">{n.metric}</span> exceeded threshold. Current: <span className="font-semibold text-red-300">{n.value}%</span>
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar */}
            <div className="flex items-center space-x-2 border-l border-cardBorder pl-4">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-xs text-white border border-indigo-400/30 shadow-md">
                OP
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-gray-300">DevOps Operator</span>
            </div>
          </div>
        </header>

        {/* Dynamic Page Outlet */}
        <main className="flex-1 overflow-y-auto p-6 relative">
          {/* Subtle background color blobs to add depth */}
          <div className="absolute top-1/4 left-1/3 -z-10 w-96 h-96 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 -z-10 w-80 h-80 rounded-full bg-emerald-500/5 blur-[100px] pointer-events-none"></div>
          
          <Outlet />
        </main>
      </div>
    </div>
  );
}
