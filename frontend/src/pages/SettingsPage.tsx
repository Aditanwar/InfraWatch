import React, { useState, useEffect } from 'react';
import { Save, Shield, Settings, AlertTriangle, MessageSquare, Volume2 } from 'lucide-react';

interface SettingsData {
  cpu_warning_threshold: number;
  cpu_critical_threshold: number;
  memory_warning_threshold: number;
  memory_critical_threshold: number;
  disk_warning_threshold: number;
  disk_critical_threshold: number;
  polling_interval_seconds: number;
  telegram_enabled: boolean;
  telegram_bot_token: string;
  telegram_chat_id: string;
}

export function SettingsPage() {
  const [formData, setFormData] = useState<SettingsData>({
    cpu_warning_threshold: 75,
    cpu_critical_threshold: 85,
    memory_warning_threshold: 80,
    memory_critical_threshold: 90,
    disk_warning_threshold: 85,
    disk_critical_threshold: 95,
    polling_interval_seconds: 5,
    telegram_enabled: false,
    telegram_bot_token: '',
    telegram_chat_id: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setFormData(data);
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? Number(value) : value)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Settings updated successfully!' });
      } else {
        setMessage({ type: 'error', text: 'Failed to update settings.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Connection failed.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-gray-500 text-xs">
        Loading config profiles...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-wide">SYSTEM SETTINGS</h2>
        <p className="text-xs text-gray-400">Configure alert thresholds, polling intervals, and notification channels</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Hardware Alert Thresholds */}
        <div className="glass-panel rounded-2xl p-5 border border-cardBorder space-y-4 lg:col-span-2">
          <div className="flex items-center space-x-2 border-b border-cardBorder/50 pb-2">
            <AlertTriangle className="h-4.5 w-4.5 text-indigo-400" />
            <h3 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Hardware Threshold Limits</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* CPU */}
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">CPU Warning Threshold (%)</label>
              <input 
                type="number" 
                name="cpu_warning_threshold"
                value={formData.cpu_warning_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">CPU Critical Threshold (%)</label>
              <input 
                type="number" 
                name="cpu_critical_threshold"
                value={formData.cpu_critical_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* RAM */}
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Memory Warning Threshold (%)</label>
              <input 
                type="number" 
                name="memory_warning_threshold"
                value={formData.memory_warning_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Memory Critical Threshold (%)</label>
              <input 
                type="number" 
                name="memory_critical_threshold"
                value={formData.memory_critical_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Disk */}
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Disk Warning Threshold (%)</label>
              <input 
                type="number" 
                name="disk_warning_threshold"
                value={formData.disk_warning_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Disk Critical Threshold (%)</label>
              <input 
                type="number" 
                name="disk_critical_threshold"
                value={formData.disk_critical_threshold}
                onChange={handleChange}
                min={0} max={100}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Polling */}
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs text-gray-400 font-semibold">Telemetry Polling Frequency (seconds)</label>
              <input 
                type="number" 
                name="polling_interval_seconds"
                value={formData.polling_interval_seconds}
                onChange={handleChange}
                min={1} max={300}
                className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Telegram Integrations & Global save */}
        <div className="flex flex-col gap-6">
          <div className="glass-panel rounded-2xl p-5 border border-cardBorder space-y-4">
            <div className="flex items-center space-x-2 border-b border-cardBorder/50 pb-2">
              <MessageSquare className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Telegram Notifications</h3>
            </div>

            <label className="flex items-center space-x-2.5 cursor-pointer pb-2">
              <input 
                type="checkbox" 
                name="telegram_enabled"
                checked={formData.telegram_enabled}
                onChange={handleChange}
                className="rounded bg-gray-900 border-gray-700 text-indigo-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
              />
              <span className="text-xs text-gray-300 font-semibold">Enable Telegram Alerts</span>
            </label>

            {formData.telegram_enabled && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-semibold">Bot API Token</label>
                  <input 
                    type="password" 
                    name="telegram_bot_token"
                    value={formData.telegram_bot_token}
                    onChange={handleChange}
                    placeholder="Enter Telegram bot token"
                    className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-semibold">Chat / Channel ID</label>
                  <input 
                    type="text" 
                    name="telegram_chat_id"
                    value={formData.telegram_chat_id}
                    onChange={handleChange}
                    placeholder="Enter chat ID (e.g. -100...)"
                    className="w-full bg-gray-900 border border-cardBorder rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Theme / Options panel */}
          <div className="glass-panel rounded-2xl p-5 border border-cardBorder space-y-4">
            <div className="flex items-center space-x-2 border-b border-cardBorder/50 pb-2">
              <Volume2 className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-bold text-gray-200 uppercase tracking-wider">UI Sound Preferences</h3>
            </div>
            <div className="flex items-center justify-between text-xs py-1">
              <span className="text-gray-400 font-medium">Critical Sound Alerts</span>
              <span className="font-bold text-indigo-400">Enabled</span>
            </div>
            <div className="flex items-center justify-between text-xs py-1">
              <span className="text-gray-400 font-medium">Layout Theme</span>
              <span className="font-bold text-gray-300">Dark observability (Default)</span>
            </div>
          </div>

          {/* Save button & success info */}
          <div className="space-y-3">
            {message && (
              <div className={`p-3 rounded-xl border text-xs text-center ${message.type === 'success' ? 'text-emerald-400 bg-emerald-500/5 border-emerald-500/20' : 'text-red-400 bg-red-500/5 border-red-500/20'}`}>
                {message.text}
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center space-x-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
            >
              <Save className="h-4.5 w-4.5" />
              <span>{saving ? 'Saving changes...' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
