import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface DataRow {
  ticker: string;
  price: number;
  volume: number;
  timestamp: string;
}

interface DataContextType {
  dataset: DataRow[];
  datasetName: string | null;
  useUploadedData: boolean;
  uploadData: (rows: DataRow[], name: string) => void;
  clearData: () => void;
  setUseUploadedData: (v: boolean) => void;
}

const DataContext = createContext<DataContextType | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<DataRow[]>([]);
  const [datasetName, setDatasetName] = useState<string | null>(null);
  const [useUploadedData, setUseUploadedData] = useState(false);

  const uploadData = useCallback((rows: DataRow[], name: string) => {
    setDataset(rows);
    setDatasetName(name);
    setUseUploadedData(true);
  }, []);

  const clearData = useCallback(() => {
    setDataset([]);
    setDatasetName(null);
    setUseUploadedData(false);
  }, []);

  return (
    <DataContext.Provider value={{ dataset, datasetName, useUploadedData, uploadData, clearData, setUseUploadedData }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
