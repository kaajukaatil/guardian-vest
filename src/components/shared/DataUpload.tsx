import { useCallback, useRef, useState } from 'react';
import { useData, type DataRow } from '@/lib/data-context';
import { Upload, X, Database } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DataUpload({ className }: { className?: string }) {
  const { dataset, datasetName, useUploadedData, uploadData, clearData } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [parsing, setParsing] = useState(false);

  const parseCSV = (text: string): DataRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) throw new Error('CSV must have at least a header row and one data row.');
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());

    const tickerIdx = headers.indexOf('ticker');
    const priceIdx = headers.indexOf('price');
    const volumeIdx = headers.indexOf('volume');
    const timeIdx = headers.indexOf('timestamp');

    if (tickerIdx === -1 || priceIdx === -1) throw new Error('CSV must have "ticker" and "price" columns.');

    return lines.slice(1).filter(Boolean).map((line) => {
      const parts = line.split(',').map((s) => s.trim());
      return {
        ticker: parts[tickerIdx],
        price: parseFloat(parts[priceIdx]) || 0,
        volume: volumeIdx !== -1 ? parseInt(parts[volumeIdx]) || 0 : 0,
        timestamp: timeIdx !== -1 ? parts[timeIdx] : new Date().toISOString(),
      };
    });
  };

  const parseJSON = (text: string): DataRow[] => {
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : [data];
    return arr.map((item: Record<string, unknown>) => ({
      ticker: String(item.ticker || ''),
      price: Number(item.price) || 0,
      volume: Number(item.volume) || 0,
      timestamp: String(item.timestamp || new Date().toISOString()),
    }));
  };

  const handleFile = useCallback(async (file: File) => {
    setError('');
    setParsing(true);
    try {
      const text = await file.text();
      let rows: DataRow[];
      if (file.name.endsWith('.json')) {
        rows = parseJSON(text);
      } else {
        rows = parseCSV(text);
      }
      if (rows.length === 0) throw new Error('No valid rows found.');
      uploadData(rows, file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse file.');
    }
    setParsing(false);
  }, [uploadData]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  if (useUploadedData && dataset.length > 0) {
    return (
      <div className={cn('flex items-center gap-3 px-4 py-3 border border-border rounded bg-card', className)}>
        <Database className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-foreground truncate">{datasetName}</p>
          <p className="text-[10px] text-muted-foreground">{dataset.length} rows · Active source</p>
        </div>
        <button onClick={clearData} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <input ref={fileRef} type="file" accept=".csv,.json" onChange={onFileChange} className="hidden" />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={parsing}
        className="flex items-center gap-2 px-4 py-2.5 border border-dashed border-border rounded text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
      >
        <Upload className="h-4 w-4" />
        {parsing ? 'Parsing...' : 'Upload Dataset (CSV / JSON)'}
      </button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
