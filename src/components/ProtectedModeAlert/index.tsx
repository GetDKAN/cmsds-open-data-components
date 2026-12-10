import React from 'react';
import { Alert } from '@cmsgov/design-system';
import useProtectedMode from '../../services/useProtectedMode';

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
  const inProtectedMode = useProtectedMode({ baseUrl });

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
