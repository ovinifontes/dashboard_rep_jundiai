import { useState, useEffect, useCallback } from 'react';
import { fetchSheetData } from '@/lib/googleSheets';

export function useGoogleSheetData<T>(
  url: string | null,
  parseFn: (raw: unknown[]) => T[],
  intervalMs = 30000
): { data: T[]; loading: boolean; error: string | null; refetch: () => Promise<void>; lastUpdated: Date | null } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    if (!url) {
      setLoading(false);
      setData([]);
      return;
    }
    try {
      setError(null);
      const raw = await fetchSheetData<unknown>(url);
      const parsed = parseFn(raw);
      setData(parsed);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao buscar dados');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [url, parseFn]);

  useEffect(() => {
    fetchData();
    if (!url) return;
    const id = setInterval(fetchData, intervalMs);
    return () => clearInterval(id);
  }, [fetchData, url, intervalMs]);

  return { data, loading, error, refetch: fetchData, lastUpdated };
}
