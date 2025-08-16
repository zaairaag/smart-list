// Tipos e interfaces para o sistema de trial

export interface TrialResourceUsage {
  id: string;
  user_id: string;
  resource_type: TrialResourceType;
  current_usage: number;
  max_allowed: number;
  reset_period: 'daily' | 'weekly' | 'monthly' | 'never';
  last_reset_at: string;
  created_at: string;
  updated_at: string;
}

export enum TrialResourceType {
  LISTS = 'lists',
  ITEMS_PER_LIST = 'items_per_list',
  FAVORITES = 'favorites',
  PRICE_ALERTS = 'price_alerts',
  EXPORTS = 'exports'
}

export interface TrialConfig {
  trial_days: number;
  trial_enabled: boolean;
  trial_max_lists: number;
  trial_max_items_per_list: number;
  trial_max_favorites: number;
  trial_allow_sharing: boolean;
  trial_allow_export: boolean;
  trial_max_price_alerts: number;
}

export interface TrialStatus {
  isTrialUser: boolean;
  daysRemaining: number;
  startDate: Date;
  endDate: Date;
  resources: TrialResourceUsage[];
  planName: string;
  accountStatus?: string;
  subscriptionStatus?: string;
}

export interface TrialValidationResult {
  isAllowed: boolean;
  reason?: string;
  currentUsage: number;
  limit: number;
  remainingUsage: number;
  percentage: number;
}

export interface TrialAnalytics {
  users: TrialUserAnalytics[];
  metrics: TrialMetrics;
}

export interface TrialUserAnalytics {
  userId: string;
  daysRemaining: number;
  totalResourcesUsed: number;
  resourceUsage: Array<{
    resourceType: TrialResourceType;
    current: number;
    max: number;
    isNearLimit: boolean;
  }>;
}

export interface TrialMetrics {
  totalTrialUsers: number;
  averageListUsage: number;
  usersNearLimit: number;
  conversionRate: number;
}