import React from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { MetricTable } from '../components/MetricTable';
import { AreaHistoryChart } from '../charts/AreaHistoryChart';
import { Download } from 'lucide-react';

export function MetricsPage() {
  const { status: wsStatus, data: current, history } = useWebSocket();

  // Settings thresholds for table checks
  const thresholds = {
    cpu: { warning: 75, critical: 85 },
    memory: { warning: 80, critical: 90 },
    disk: { warning: 85, critical: 95 },
    errors: { warning: 5, critical: 10 }
  };

  // CSV Exporter for Metrics History
  const exportToCSV = () => {
    if (history.length === 0) return;
    
    const headers = ['Timestamp', 'CPU (%)', 'Memory (%)', 'Disk (%)', 'Network Sent (B/s)', 'Network Received (B/s)', 'Connections', 'Latency (ms)', 'Errors (%)'];
    const rows = history.map(h => [
      h.timestamp || new Date().toISOString(),
      h.cpu,
      h.memory,
      h.disk,
      h.network.sent_speed || 0,
      h.network.received_speed || 0,
      h.connections,
      h.latency,
      h.errors
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `infrawatch_metrics_history_${new Date().toISOString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Intro section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">DETAILED METRICS</h2>
          <p className="text-xs text-gray-400">Statistical aggregation table and parameter histories</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={history.length === 0}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-600 text-xs font-bold text-white transition-all shadow-lg shadow-indigo-500/10 cursor-pointer self-start"
        >
          <Download className="h-4 w-4" />
          <span>Export Metrics History (CSV)</span>
        </button>
      </div>

      {/* Metrics Table */}
      <div>
        <MetricTable current={current} history={history} thresholds={thresholds} />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder min-h-[280px]">
          <AreaHistoryChart data={history} metricType="cpu" title="CPU Core Usage" />
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder min-h-[280px]">
          <AreaHistoryChart data={history} metricType="memory" title="Memory Allocation" />
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder min-h-[280px]">
          <AreaHistoryChart data={history} metricType="network" title="Network Bandwidth" />
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder min-h-[280px]">
          <AreaHistoryChart data={history} metricType="latency" title="HTTP Request Latencies" />
        </div>
      </div>
    </div>
  );
}
