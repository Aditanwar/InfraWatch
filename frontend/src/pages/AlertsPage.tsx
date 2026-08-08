import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Send, 
  Trash2, 
  Download, 
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Play
} from 'lucide-react';

interface AlertLog {
  id: number;
  metric: string;
  value: number;
  severity: string;
  timestamp: string;
  telegram_sent: boolean;
}

export function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/alerts');
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, []);

  const triggerTestAlert = async () => {
    setTriggering(true);
    setMessage(null);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        const data = await res.json();
        setMessage({ type: 'success', text: data.message || 'Test alert triggered successfully!' });
        fetchAlerts();
      } else {
        setMessage({ type: 'error', text: 'Failed to trigger test alert.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error connecting to the api server.' });
    } finally {
      setTriggering(false);
    }
  };

  const clearAlertHistory = async () => {
    if (!window.confirm("Are you sure you want to delete all alert history?")) return;
    setClearing(true);
    try {
      const res = await fetch('/api/alerts', { method: 'DELETE' });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Alert history cleared.' });
        setAlerts([]);
      } else {
        setMessage({ type: 'error', text: 'Failed to clear alert history.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error connecting to the api server.' });
    } finally {
      setClearing(false);
    }
  };

  const downloadCSV = () => {
    if (alerts.length === 0) return;
    const headers = ['ID', 'Severity', 'Metric', 'Exceeded Value', 'Timestamp', 'Telegram Sent'];
    const rows = alerts.map(a => [
      a.id,
      a.severity,
      a.metric,
      a.value,
      a.timestamp,
      a.telegram_sent ? 'SUCCESS' : 'FAILED/DISABLED'
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `infrawatch_alert_history_${new Date().toISOString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">ALERT CONFIGURATION & LOGS</h2>
          <p className="text-xs text-gray-400">Manage incident thresholds, test Telegram integrations, and view history</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={fetchAlerts}
            className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700/80 border border-cardBorder text-gray-300 hover:text-white"
            title="Reload Alerts"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button 
            onClick={downloadCSV}
            disabled={alerts.length === 0}
            className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700/80 border border-cardBorder disabled:opacity-50 text-xs font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button 
            onClick={clearAlertHistory}
            disabled={alerts.length === 0 || clearing}
            className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/20 disabled:opacity-50 text-xs font-semibold text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Control panel & alert simulation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder flex flex-col justify-between md:col-span-1">
          <div>
            <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider mb-2">Simulate Alarm</h3>
            <p className="text-xs text-gray-400 mb-4">
              Sends an instantaneous test alert payload containing dummy CPU warning metrics via the alert gateway and logs it.
            </p>
            {message && (
              <div className={`p-3 rounded-xl border text-xs mb-4 ${message.type === 'success' ? 'text-emerald-400 bg-emerald-500/5 border-emerald-500/20' : 'text-red-400 bg-red-500/5 border-red-500/20'}`}>
                {message.text}
              </div>
            )}
          </div>
          <button
            onClick={triggerTestAlert}
            disabled={triggering}
            className="flex items-center justify-center space-x-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>{triggering ? 'Sending Alert...' : 'Dispatch Test Alert'}</span>
          </button>
        </div>

        {/* Timeline details */}
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder md:col-span-2">
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider mb-4">Alert History Timeline</h3>
          
          <div className="max-h-[300px] overflow-y-auto space-y-4 pr-2">
            {loading ? (
              <div className="text-center py-10 text-gray-500 text-xs">Loading incident events...</div>
            ) : alerts.length === 0 ? (
              <div className="text-center py-10 text-gray-500 text-xs">No notifications recorded in history.</div>
            ) : (
              alerts.map((alert) => (
                <div key={alert.id} className="relative pl-6 border-l-2 border-indigo-500/20 pb-1">
                  {/* Timeline dot */}
                  <div className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-indigo-500 shadow-md shadow-indigo-500/40"></div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1">
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                        alert.severity === 'critical' ? 'text-red-400 bg-red-500/10' : 'text-amber-400 bg-amber-500/10'
                      }`}>
                        <AlertTriangle className="h-2.5 w-2.5 mr-1" />
                        {alert.severity}
                      </span>
                      <span className="text-xs font-bold text-white capitalize">{alert.metric} warning</span>
                    </div>
                    <span className="text-[10px] text-gray-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 mb-2">
                    Metric threshold crossed. Registered value: <span className="font-bold text-gray-200">{alert.value.toFixed(1)}%</span>
                  </p>

                  <div className="flex items-center justify-between border-t border-cardBorder/35 pt-1.5 text-[9px] font-semibold text-gray-500 uppercase">
                    <span>Target: localhost</span>
                    <span className="flex items-center gap-1">
                      Telegram Delivery: 
                      {alert.telegram_sent ? (
                        <span className="text-emerald-400 flex items-center gap-0.5"><CheckCircle className="h-3 w-3" /> Sent</span>
                      ) : (
                        <span className="text-gray-400 flex items-center gap-0.5"><XCircle className="h-3 w-3" /> Muted/Disabled</span>
                      )}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
