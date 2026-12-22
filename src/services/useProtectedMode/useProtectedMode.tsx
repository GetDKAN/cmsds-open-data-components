import { useEffect, useState } from 'react';

type useProtectedModeArgs = {
  baseUrl?: string;
}
const useProtectedMode = ({ baseUrl = '' }: useProtectedModeArgs = {}) => {
  const [inProtectedMode, setInProtectedMode] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const fetchData = async () => {
      try {
        const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/sites/default/files/dkan_api_status.json`, {
          signal,
          cache: 'no-store'
        });

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const result = await response.json();

        if (!signal.aborted) {
          setInProtectedMode(result?.mode === 'protected');
        }
      } catch (err) {
        if (!signal.aborted) {
          console.error('Protected mode status check failed:', err);
        }
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2 * 60 * 1000); // Poll every 2 minutes

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, [baseUrl]);

  return inProtectedMode;
};

export default useProtectedMode;
