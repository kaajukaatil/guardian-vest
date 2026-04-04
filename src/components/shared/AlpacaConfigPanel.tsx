import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { isAlpacaConfigured, getAlpacaKeys, setAlpacaKeys, clearAlpacaKeys, testConnection, type AlpacaAccount } from '@/lib/alpaca-client';
import { Settings, Wifi, WifiOff, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AlpacaConfigPanel({ className }: { className?: string }) {
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [account, setAccount] = useState<AlpacaAccount | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const keys = getAlpacaKeys();
    if (keys) {
      setApiKey(keys.apiKey);
      setSecretKey(keys.secretKey);
      setConnected(true);
    }
  }, []);

  const handleSave = async () => {
    if (!apiKey.trim() || !secretKey.trim()) return;
    setTesting(true);
    setError('');
    setAlpacaKeys({ apiKey: apiKey.trim(), secretKey: secretKey.trim() });

    const result = await testConnection();
    if (result.success && result.account) {
      setConnected(true);
      setAccount(result.account);
    } else {
      setError(result.error || 'Connection failed');
      clearAlpacaKeys();
      setConnected(false);
    }
    setTesting(false);
  };

  const handleDisconnect = () => {
    clearAlpacaKeys();
    setApiKey('');
    setSecretKey('');
    setConnected(false);
    setAccount(null);
    setError('');
  };

  if (connected) {
    return (
      <div className={cn('flex items-center gap-3 px-4 py-3 border border-border rounded bg-card', className)}>
        <Wifi className="h-4 w-4 text-success shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider">Alpaca Paper Trading</p>
            <StatusBadge status="success" label="Connected" />
          </div>
          {account && (
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Equity: ${parseFloat(account.equity).toLocaleString()} · Buying Power: ${parseFloat(account.buying_power).toLocaleString()}
            </p>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={handleDisconnect} className="text-[10px] text-muted-foreground h-7">
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <div className={cn('border border-border rounded bg-card p-4', className)}>
      <div className="flex items-center gap-2 mb-3">
        <Settings className="h-4 w-4 text-muted-foreground" />
        <p className="text-xs font-semibold uppercase tracking-wider">Alpaca Paper Trading</p>
        <StatusBadge status="idle" label="Not configured" />
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="API Key ID"
            type={showKeys ? 'text' : 'password'}
            className="text-xs bg-card border-border h-8 font-mono"
          />
          <button onClick={() => setShowKeys(!showKeys)} className="p-1.5 text-muted-foreground hover:text-foreground">
            {showKeys ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
        <Input
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          placeholder="Secret Key"
          type={showKeys ? 'text' : 'password'}
          className="text-xs bg-card border-border h-8 font-mono"
        />
        <div className="flex items-center gap-2">
          <Button onClick={handleSave} size="sm" className="text-xs h-7" disabled={testing || !apiKey.trim() || !secretKey.trim()}>
            {testing ? 'Testing…' : 'Connect'}
          </Button>
          {error && <p className="text-[10px] text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  );
}
