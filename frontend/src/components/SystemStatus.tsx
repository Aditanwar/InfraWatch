import React, { useState, useEffect } from 'react';
import { Radio, RefreshCw, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useWebSocket';

interface SystemStatusProps {
  wsStatus: ConnectionStatus;
  lastUpdated: Date | null;
}

interface StatusDetails {
  api_healthy: boolean;
  prometheus_running: boolean;
  telegram_connected: boolean;
  docker_running: boolean;
  health_score: number;
}

export function SystemStatus({ wsStatus, lastUpdated }: SystemStatusProps) {
  const [statuses, setStatuses] = useState<StatusDetails>({
    api_healthy: false,
    prometheus_running: false,
    telegram_connected: false,
    docker_running: false,
    health_score: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setStatuses({
          api_healthy: data.status === 'healthy',
          prometheus_running: data.prometheus_running,
          telegram_connected: data.telegram_connected,
          docker_running: data.docker_running,
          health_score: data.health_score || 100,
        });
      } else {
        setStatuses(prev => ({ ...prev, api_healthy: false }));
      }
    } catch {
      setStatuses(prev => ({ ...prev, api_healthy: false }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const statusItems = [
    { name: 'API Server', state: statuses.api_healthy, label: statuses.api_healthy ? 'Healthy' : 'Offline' },
    { name: 'WebSocket Stream', state: wsStatus === 'connected', label: wsStatus === 'connected' ? 'Connected' : 'Disconnected' },
    { name: 'Prometheus Scraper', state: statuses.prometheus_running, label: statuses.prometheus_running ? 'Scraping' : 'Down' },
    { name: 'Telegram Gateway', state: statuses.telegram_connected, label: statuses.telegram_connected ? 'Connected' : 'Unconfigured' },
    { name: 'Docker Engine', state: statuses.docker_running, label: statuses.docker_running ? 'Running' : 'Standalone' },
  ];

  return (
    <div className="glass-panel rounded-2xl p-5 border border-cardBorder h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Radio className={`h-4.5 w-4.5 text-indigo-400 ${wsStatus === 'connected' ? 'animate-pulse' : ''}`} />
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Agent Health Indicators</h4>
          </div>
          <button 
            onClick={fetchStatus} 
            className="p-1 rounded-lg text-gray-500 hover:text-white hover:bg-gray-800/60 transition-colors"
            title="Refresh Health Checks"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Health Score Big Display */}
        <div className="flex items-center space-x-4 mb-5 p-3 rounded-xl bg-gray-900/40 border border-cardBorder/40">
          <div className="h-12 w-12 rounded-full border-2 border-indigo-500/30 flex items-center justify-center bg-indigo-500/10">
            <span className="text-lg font-bold text-indigo-300">{wsStatus === 'connected' ? statuses.health_score : 0}</span>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 block">Overall Health Score</span>
            <span className="text-[10px] text-gray-500 font-medium">Derived from cpu, ram, errors & disks</span>
          </div>
        </div>

        {/* Status Checklist */}
        <div className="space-y-3">
          {statusItems.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-xs py-1">
              <span className="text-gray-400 font-medium">{item.name}</span>
              <div className="flex items-center space-x-1.5 font-bold">
                <span className="text-gray-300">{item.label}</span>
                {item.state ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 fill-emerald-500/10" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-400 fill-red-500/10" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-cardBorder/50 mt-5 pt-3 flex justify-between items-center text-[10px] text-gray-500 font-semibold uppercase">
        <span>Updated:</span>
        <span>
          {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
        </span>
      </div>
    </div>
  );
}
