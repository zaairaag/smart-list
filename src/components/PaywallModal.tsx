
import React from 'react';
import { StreamlinedPaywallModal } from './subscription/StreamlinedPaywallModal';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  showCloseButton?: boolean;
}

// Wrapper para manter compatibilidade com código existente
export function PaywallModal(props: PaywallModalProps) {
  return <StreamlinedPaywallModal {...props} />;
}
