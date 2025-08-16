
import React from 'react';
import { PremiumBanner } from './PremiumBanner';

interface SubscriptionStatusBannerProps {
  onUpgrade?: () => void;
  showUpgradeButton?: boolean;
}

// Wrapper para manter compatibilidade
export function SubscriptionStatusBanner(props: SubscriptionStatusBannerProps) {
  return <PremiumBanner onUpgrade={props.onUpgrade || (() => {})} />;
}
