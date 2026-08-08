import { useEffect, useRef, useState } from 'react';

export interface SystemMetrics {
  cpu: number;
  memory: number;
  disk: number;
  network: {
    sent: number;
    received: number;
    sent_speed?: number; // Bytes per second
    received_speed?: number; // Bytes per second
  };
  connections: number;
  latency: number;
  errors: number;
  processes?: Array<{
    pid: number;
    name: string;
    cpu: number;
    memory: number;
    status: string;
  }>;
  load_avg?: [number, number, number];
  swap?: number;
  timestamp?: string;
  health_score?: number;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export function useWebSocket(url: string = '') {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [data, setData] = useState<SystemMetrics | null>(null);
  const [history, setHistory] = useState<SystemMetrics[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);

  // Compute WS url
  const getWsUrl = () => {
    if (url) return url;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host;
    return `${protocol}//${host}/ws`;
  };

  const connect = () => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    setStatus('connecting');
    const wsUrl = getWsUrl();
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        setError(null);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === 'history') {
            // Bulk initial history load
            setHistory(message.data);
            if (message.data.length > 0) {
              setData(message.data[message.data.length - 1]);
            }
          } else if (message.type === 'metrics') {
            const newMetrics = message.data as SystemMetrics;
            setData(newMetrics);
            setHistory((prev) => {
              const updated = [...prev, newMetrics];
              // Keep last 60 data points for live view
              if (updated.length > 60) {
                return updated.slice(updated.length - 60);
              }
              return updated;
            });
          }
        } catch (err) {
          console.error("Failed to parse WebSocket message:", err);
        }
      };

      ws.onclose = (event) => {
        setStatus('disconnected');
        wsRef.current = null;
        
        // Attempt reconnect with exponential backoff, max 10s
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 10000);
        reconnectAttemptsRef.current += 1;
        
        reconnectTimeoutRef.current = window.setTimeout(() => {
          connect();
        }, delay);
      };

      ws.onerror = (err) => {
        setError("WebSocket connection error");
        wsRef.current?.close();
      };
    } catch (err) {
      setError("Failed to create WebSocket client");
      setStatus('disconnected');
    }
  };

  useEffect(() => {
    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [url]);

  return { status, data, history, error, reconnect: connect };
}
