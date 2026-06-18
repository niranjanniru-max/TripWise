'use client';

import { X, AlertCircle, Key, Lock, Server, Wifi, Clipboard, AlertTriangle } from 'lucide-react';

const ERROR_ICON = {
  quota: <AlertCircle className="text-sunset" size={20} />,
  invalid_key: <Key className="text-sunset" size={20} />,
  permission: <Lock className="text-sunset" size={20} />,
  server: <Server className="text-sunset" size={20} />,
  network: <Wifi className="text-sunset" size={20} />,
  parse: <Clipboard className="text-sunset" size={20} />,
  unknown: <AlertTriangle className="text-sunset" size={20} />,
};

export default function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;

  const icon = ERROR_ICON[error.type] || <AlertTriangle className="text-sunset" size={20} />;

  return (
    <div className="flex items-start gap-4 bg-sunset/5 border border-sunset/20 rounded-2xl px-5 py-4 mb-8 animate-in fade-in slide-in-from-top-2 duration-300">
      <span className="shrink-0 mt-0.5">{icon}</span>
      <p className="text-sm text-midnight flex-1 leading-relaxed font-medium">{error.message}</p>
      <button
        onClick={onDismiss}
        className="text-midnight/30 hover:text-midnight shrink-0 mt-0.5 transition-colors"
        aria-label="Dismiss"
      >
        <X size={18} />
      </button>
    </div>
  );
}
