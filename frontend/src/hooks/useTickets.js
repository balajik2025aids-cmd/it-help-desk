import { useCallback, useEffect, useState } from 'react';
import { getTickets } from '../services/ticketService';
import { getErrorMessage } from '../services/api';

export const useTickets = (initialFilters = {}) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(initialFilters);

  const loadTickets = useCallback(async (overrideFilters) => {
    setLoading(true);
    setError('');
    try {
      const activeFilters = overrideFilters ?? filters;
      const cleanParams = Object.fromEntries(
        Object.entries(activeFilters).filter(([, val]) => val !== '' && val !== 'All' && val !== undefined)
      );
      const res = await getTickets(cleanParams);
      setTickets(res.tickets || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load tickets'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  return {
    tickets,
    loading,
    error,
    filters,
    setFilters,
    refetch: loadTickets
  };
};
