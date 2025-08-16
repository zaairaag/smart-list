
import React from 'react';
import { OptimizedSubscriptionGate } from './subscription/OptimizedSubscriptionGate';

interface SubscriptionGateProps {
  children: React.ReactNode;
}

// Wrapper para manter compatibilidade com código existente
export function SubscriptionGate(props: SubscriptionGateProps) {
  return <OptimizedSubscriptionGate {...props} />;
}
