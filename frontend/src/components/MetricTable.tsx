import React from 'react';
import type { SystemMetrics } from '../hooks/useWebSocket';
import { CheckCircle2, AlertTriangle, AlertOctagon } from 'lucide-react';

interface MetricTableProps {
  current: SystemMetrics | null;
  history: SystemMetrics[];
  thresholds: {
    cpu: { warning: number; critical: number };
    memory: { warning: number; critical: number };
    disk: { warning: number; critical: number };
    errors: { warning: number; critical: number };
  };
}

export function MetricTable({ current, history, thresholds }: MetricTableProps) {
  if (!current) {
    return (
      <div className="glass-panel rounded-2xl p-6 flex items-center justify-center h-64 text-gray-500">
        Waiting for telemetry feed...
      </div>
    );
  }

  // Helper to extract values for calculation
  const getStats = (extractor: (m: SystemMetrics) => number) => {
    const values = history.map(extractor).filter(v => v !== undefined && !isNaN(v));
    if (values.length === 0) return { avg: 0, max: 0 };
    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const max = Math.max(...values);
    return { avg, max };
  };

  // Helper to format values
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Calculate stats
  const cpuStats = getStats(m => m.cpu);
  const memStats = getStats(m => m.memory);
  const diskStats = getStats(m => m.disk);
  const connStats = getStats(m => m.connections);
  const latStats = getStats(m => m.latency);
  const errorStats = getStats(m => m.errors);
  const netSentStats = getStats(m => m.network.sent_speed || 0);
  const netRecvStats = getStats(m => m.network.received_speed || 0);

  // Status Check helpers
  const getStatus = (val: number, warn: number, crit: number) => {
    if (val >= crit) return { label: 'Critical', icon: AlertOctagon, color: 'text-red-400 bg-red-400/10' };
    if (val >= warn) return { label: 'Warning', icon: AlertTriangle, color: 'text-amber-400 bg-amber-400/10' };
    return { label: 'Healthy', icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-400/10' };
  };

  const metricsRows = [
    {
      name: 'CPU Utilization',
      curr: `${current.cpu.toFixed(1)}%`,
      avg: `${cpuStats.avg.toFixed(1)}%`,
      max: `${cpuStats.max.toFixed(1)}%`,
      status: getStatus(current.cpu, thresholds.cpu.warning, thresholds.cpu.critical)
    },
    {
      name: 'Memory Utilization',
      curr: `${current.memory.toFixed(1)}%`,
      avg: `${memStats.avg.toFixed(1)}%`,
      max: `${memStats.max.toFixed(1)}%`,
      status: getStatus(current.memory, thresholds.memory.warning, thresholds.memory.critical)
    },
    {
      name: 'Disk Utilization',
      curr: `${current.disk.toFixed(1)}%`,
      avg: `${diskStats.avg.toFixed(1)}%`,
      max: `${diskStats.max.toFixed(1)}%`,
      status: getStatus(current.disk, thresholds.disk.warning, thresholds.disk.critical)
    },
    {
      name: 'Network Outbound',
      curr: formatBytes(current.network.sent_speed || 0),
      avg: formatBytes(netSentStats.avg),
      max: formatBytes(netSentStats.max),
      status: { label: 'Healthy', icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-400/10' }
    },
    {
      name: 'Network Inbound',
      curr: formatBytes(current.network.received_speed || 0),
      avg: formatBytes(netRecvStats.avg),
      max: formatBytes(netRecvStats.max),
      status: { label: 'Healthy', icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-400/10' }
    },
    {
      name: 'Active Connections',
      curr: `${current.connections}`,
      avg: `${Math.round(connStats.avg)}`,
      max: `${connStats.max}`,
      status: { label: 'Healthy', icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-400/10' }
    },
    {
      name: 'HTTP Error Rate',
      curr: `${current.errors.toFixed(1)}%`,
      avg: `${errorStats.avg.toFixed(1)}%`,
      max: `${errorStats.max.toFixed(1)}%`,
      status: getStatus(current.errors, thresholds.errors.warning, thresholds.errors.critical)
    },
    {
      name: 'HTTP Response Latency',
      curr: `${current.latency.toFixed(0)} ms`,
      avg: `${latStats.avg.toFixed(0)} ms`,
      max: `${latStats.max.toFixed(0)} ms`,
      status: getStatus(current.latency, 200, 500)
    }
  ];

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-cardBorder">
      <div className="px-6 py-4 border-b border-cardBorder flex items-center justify-between">
        <h3 className="font-bold text-sm text-gray-200 uppercase tracking-wider">Metrics Table Analysis</h3>
        <span className="text-xs text-indigo-400 font-semibold">{history.length} samples collected</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-gray-900/60 text-gray-400 border-b border-cardBorder font-semibold uppercase tracking-wider">
              <th className="py-4.5 px-6">Metric</th>
              <th className="py-4.5 px-6">Current Value</th>
              <th className="py-4.5 px-6">Average</th>
              <th className="py-4.5 px-6">Maximum</th>
              <th className="py-4.5 px-6 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cardBorder/40">
            {metricsRows.map((row) => {
              const StatusIcon = row.status.icon;
              return (
                <tr key={row.name} className="hover:bg-gray-800/25 transition-colors">
                  <td className="py-4 px-6 font-semibold text-gray-200">{row.name}</td>
                  <td className="py-4 px-6 text-gray-300 font-medium">{row.curr}</td>
                  <td className="py-4 px-6 text-gray-400">{row.avg}</td>
                  <td className="py-4 px-6 text-gray-400">{row.max}</td>
                  <td className="py-4 px-6 text-center">
                    <div className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${row.status.color}`}>
                      <StatusIcon className="h-3 w-3" />
                      <span>{row.status.label}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
