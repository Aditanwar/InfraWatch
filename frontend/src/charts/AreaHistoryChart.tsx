import React from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import type { SystemMetrics } from '../hooks/useWebSocket';

interface AreaHistoryChartProps {
  data: SystemMetrics[];
  metricType: 'cpu' | 'memory' | 'network' | 'latency' | 'errors';
  title: string;
}

export function AreaHistoryChart({ data, metricType, title }: AreaHistoryChartProps) {
  // Format timestamps on XAxis
  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '';
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  };

  // Helper to format bytes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B/s';
    const k = 1024;
    const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Custom Tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel rounded-xl p-3 border border-cardBorder shadow-xl text-xs space-y-1.5">
          <p className="text-gray-400 font-semibold">{formatTime(label)}</p>
          {payload.map((p: any, idx: number) => {
            let displayValue = p.value;
            if (metricType === 'network') {
              displayValue = formatBytes(p.value);
            } else if (metricType === 'latency') {
              displayValue = `${p.value.toFixed(0)} ms`;
            } else if (metricType === 'errors') {
              displayValue = `${p.value.toFixed(1)}%`;
            } else {
              displayValue = `${p.value.toFixed(1)}%`;
            }
            return (
              <p key={idx} className="font-medium" style={{ color: p.color }}>
                {p.name}: <span className="text-white font-bold">{displayValue}</span>
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };

  // Prepare chart data format
  const chartData = data.map((d) => ({
    time: d.timestamp || new Date().toISOString(),
    cpu: d.cpu,
    memory: d.memory,
    latency: d.latency,
    errors: d.errors,
    net_sent: d.network.sent_speed || 0,
    net_received: d.network.received_speed || 0,
  }));

  // Render chart configurations based on metricType
  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-bold text-gray-200 uppercase tracking-wider">{title}</h4>
      </div>
      <div className="flex-1 w-full min-h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          {metricType === 'network' ? (
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorRecv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis 
                dataKey="time" 
                tickFormatter={formatTime} 
                stroke="#6B7280" 
                fontSize={10} 
                tickLine={false} 
              />
              <YAxis 
                tickFormatter={formatBytes} 
                stroke="#6B7280" 
                fontSize={10} 
                tickLine={false} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
              <Area 
                type="monotone" 
                name="Network Sent"
                dataKey="net_sent" 
                stroke="#4F46E5" 
                fillOpacity={1} 
                fill="url(#colorSent)" 
                strokeWidth={2}
                dot={false}
              />
              <Area 
                type="monotone" 
                name="Network Received"
                dataKey="net_received" 
                stroke="#10B981" 
                fillOpacity={1} 
                fill="url(#colorRecv)" 
                strokeWidth={2}
                dot={false}
              />
            </AreaChart>
          ) : (
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                  <stop 
                    offset="5%" 
                    stopColor={
                      metricType === 'cpu' ? '#6366F1' : 
                      metricType === 'memory' ? '#EC4899' : 
                      metricType === 'latency' ? '#F59E0B' : '#EF4444'
                    } 
                    stopOpacity={0.2}
                  />
                  <stop 
                    offset="95%" 
                    stopColor={
                      metricType === 'cpu' ? '#6366F1' : 
                      metricType === 'memory' ? '#EC4899' : 
                      metricType === 'latency' ? '#F59E0B' : '#EF4444'
                    } 
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis 
                dataKey="time" 
                tickFormatter={formatTime} 
                stroke="#6B7280" 
                fontSize={10} 
                tickLine={false} 
              />
              <YAxis 
                stroke="#6B7280" 
                fontSize={10} 
                tickFormatter={(v) => metricType === 'latency' ? `${v}ms` : `${v}%`}
                tickLine={false} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                name={
                  metricType === 'cpu' ? 'CPU Usage' : 
                  metricType === 'memory' ? 'Memory Usage' : 
                  metricType === 'latency' ? 'Response Latency' : 'HTTP Error Rate'
                }
                dataKey={metricType} 
                stroke={
                  metricType === 'cpu' ? '#6366F1' : 
                  metricType === 'memory' ? '#EC4899' : 
                  metricType === 'latency' ? '#F59E0B' : '#EF4444'
                } 
                fillOpacity={1} 
                fill="url(#colorMetric)" 
                strokeWidth={2}
                dot={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
