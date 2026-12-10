import React, { useEffect, useState } from 'react';
import { Alert } from '@cmsgov/design-system';

type ProtectedModeAlertProps = {
  baseUrl?: string;
  containerClassName?: string;
  alertClassName?: string;
  alertVariation?: "warn" | "error" | "success" | undefined;
  alertText?: string;
}

const ProtectedModeAlert = ({
  baseUrl = "",
  containerClassName,
  alertClassName,
  alertVariation = "warn",
  alertText = "We're sorry. The site is experiencing a high volume of requests, so some features are temporarily unavailable."
}: ProtectedModeAlertProps) => {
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

    return () => controller.abort()
  }, [baseUrl]);

  if (!inProtectedMode) return null;
  return (
    <div className={containerClassName}>
      <Alert variation={alertVariation} className={['ds-u-measure--wide', alertClassName].filter(Boolean).join(' ')}>
        {alertText}
      </Alert>
    </div>
  );
}
  
export default ProtectedModeAlert;
