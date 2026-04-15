import { useEffect } from 'react';
import { useMobilityStore } from '../store/useMobilityStore';

export function useMobilityBootstrap() {
  const refreshData = useMobilityStore((state) => state.refreshData);

  useEffect(() => {
    refreshData();
    const interval = setInterval(() => {
      refreshData();
    }, 8500);

    return () => clearInterval(interval);
  }, [refreshData]);
}
