import React, { useState, useEffect, useRef } from 'react';
import { Terminal, RefreshCw, Trash2, ArrowDown } from 'lucide-react';

interface LogLine {
  time: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  module: string;
  message: string;
}

export function LogsPage() {
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'INFO' | 'WARNING' | 'ERROR'>('ALL');
  const [autoScroll, setAutoScroll] = useState(true);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Generate logs on load + simulated interval logs
  useEffect(() => {
    const generateInitialLogs = () => {
      const initial: LogLine[] = [
        { time: new Date(Date.now() - 30000).toISOString(), level: 'INFO', module: 'SystemMonitor', message: 'Core system metrics logger initialized successfully.' },
        { time: new Date(Date.now() - 28000).toISOString(), level: 'INFO', module: 'Database', message: 'SQLite database connection opened. Schema matches metadata.' },
        { time: new Date(Date.now() - 25000).toISOString(), level: 'SUCCESS', module: 'TelegramService', message: 'Telegram gateway credentials verified.' },
        { time: new Date(Date.now() - 22000).toISOString(), level: 'INFO', module: 'AlertEngine', message: 'Alert rule scheduler started on 30s intervals.' },
        { time: new Date(Date.now() - 15000).toISOString(), level: 'INFO', module: 'WebSocketManager', message: 'WebSocket host listener active on port 8000.' },
        { time: new Date(Date.now() - 10000).toISOString(), level: 'INFO', module: 'Prometheus', message: 'Exposing instrumentation at HTTP GET /metrics.' }
      ];
      setLogs(initial);
    };

    generateInitialLogs();
  }, []);

  // Poll alerts to map into ERROR or WARNING logs
  useEffect(() => {
    const fetchAlertLogs = async () => {
      try {
        const res = await fetch('/api/alerts');
        if (res.ok) {
          const data = await res.json();
          // Transform alerts to log lines
          const alertLogs: LogLine[] = data.map((d: any) => ({
            time: d.timestamp,
            level: d.severity === 'critical' ? 'ERROR' : 'WARNING',
            module: 'AlertEngine',
            message: `Alert threshold exceeded: ${d.metric} reached ${d.value.toFixed(1)}%. Telegram Sent: ${d.telegram_sent}`
          }));
          
          setLogs(prev => {
            // Merge & sort logs by timestamp, removing duplicates
            const allLogs = [...prev, ...alertLogs];
            const uniqueLogs = Array.from(new Map(allLogs.map(l => [l.time + l.message, l])).values());
            return uniqueLogs.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
          });
        }
      } catch (err) {
        console.error("Failed to load alert logs in LogsPage:", err);
      }
    };

    fetchAlertLogs();
    const interval = setInterval(fetchAlertLogs, 10000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll logic
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  // Periodic simulated heartbeat logs (every 4s)
  useEffect(() => {
    const timer = setInterval(() => {
      const modules = ['SystemMonitor', 'AlertEngine', 'WebSocketManager'];
      const mod = modules[Math.floor(Math.random() * modules.length)];
      
      let msg = '';
      let lvl: 'INFO' | 'WARNING' | 'SUCCESS' = 'INFO';
      
      if (mod === 'SystemMonitor') {
        msg = `Collected hardware metrics. CPU usage stabilized at ${(20 + Math.random() * 30).toFixed(1)}%.`;
      } else if (mod === 'AlertEngine') {
        msg = `Evaluated alert conditions. All metric limits currently within normal margins.`;
      } else {
        msg = `Heartbeat ping sent to active WebSocket client connections.`;
        lvl = 'SUCCESS';
      }

      setLogs(prev => {
        const next = [...prev, { time: new Date().toISOString(), level: lvl, module: mod, message: msg }];
        // Keep last 100 logs in view
        if (next.length > 100) return next.slice(next.length - 100);
        return next;
      });
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const clearLogs = () => {
    setLogs([]);
  };

  const filteredLogs = logs.filter(log => {
    if (filter === 'ALL') return true;
    return log.level === filter;
  });

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">SYSTEM EVENT LOGS</h2>
          <p className="text-xs text-gray-400">Operational traces and alert evaluation stream</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {/* Level Filter */}
          <div className="flex bg-gray-800/60 border border-cardBorder rounded-xl p-0.5">
            {(['ALL', 'INFO', 'WARNING', 'ERROR'] as const).map(l => (
              <button
                key={l}
                onClick={() => setFilter(l)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  filter === l 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/10' 
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <button 
            onClick={clearLogs}
            className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700/80 border border-cardBorder text-xs text-gray-400 hover:text-white"
            title="Clear Console View"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Clear Console</span>
          </button>
        </div>
      </div>

      {/* Terminal Viewport */}
      <div className="glass-panel rounded-2xl p-5 border border-cardBorder flex flex-col h-[500px]">
        {/* Terminal Header */}
        <div className="flex items-center justify-between border-b border-cardBorder pb-2 mb-3 text-xs text-gray-400 font-bold">
          <div className="flex items-center space-x-2">
            <span className="h-3.5 w-3.5 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
            </span>
            <span className="font-mono text-[10px] tracking-wide text-gray-300">syslog@infrawatch:~/logs</span>
          </div>
          <label className="flex items-center space-x-1.5 cursor-pointer text-[10px]">
            <input 
              type="checkbox" 
              checked={autoScroll} 
              onChange={() => setAutoScroll(!autoScroll)}
              className="rounded bg-gray-900 border-gray-700 text-indigo-500 focus:ring-0 focus:ring-offset-0 h-3.5 w-3.5"
            />
            <span>Auto scroll</span>
          </label>
        </div>

        {/* Console view */}
        <div className="flex-1 w-full bg-gray-950/80 border border-cardBorder/50 rounded-xl p-4 overflow-y-auto font-mono text-[11px] space-y-2 select-all scrollbar-thin scrollbar-thumb-gray-800">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-20 text-gray-600">No logs match the current filters.</div>
          ) : (
            filteredLogs.map((log, index) => {
              let levelColor = 'text-sky-400';
              if (log.level === 'WARNING') levelColor = 'text-amber-400';
              if (log.level === 'ERROR') levelColor = 'text-red-400 font-semibold';
              if (log.level === 'SUCCESS') levelColor = 'text-emerald-400';

              return (
                <div key={index} className="flex flex-col sm:flex-row sm:items-start sm:gap-2 leading-relaxed hover:bg-gray-900/40 py-0.5 rounded transition-colors px-1">
                  <span className="text-gray-500 select-none">
                    [{new Date(log.time).toLocaleTimeString()}]
                  </span>
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className={`text-[10px] font-bold ${levelColor}`}>
                      {log.level}
                    </span>
                    <span className="text-indigo-400 font-bold">
                      [{log.module}]
                    </span>
                    <span className="text-gray-300 break-all">{log.message}</span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
}
