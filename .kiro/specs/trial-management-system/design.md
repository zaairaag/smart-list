# Design Document

## Overview

The Trial Management System is a comprehensive solution for managing trial users and their resource limitations within the existing React/TypeScript application using Supabase as the backend. The system provides centralized configuration management, global enforcement of trial limits, and administrative interfaces for managing trial settings.

The design leverages the existing architecture including:
- React 18 with TypeScript and Vite
- Supabase for database and authentication
- Shadcn/ui components with Tailwind CSS
- React Query for data fetching
- Existing admin panel structure

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Admin Trial Settings UI] --> B[Trial Service Layer]
        C[User Management UI] --> B
        D[Application Components] --> B
        E[Trial Helper Hooks] --> B
    end
    
    subgraph "Service Layer"
        B --> F[Trial Configuration Service]
        B --> G[Trial Validation Service]
        B --> H[User Trial Service]
    end
    
    subgraph "Database Layer"
        F --> I[trial_settings Table]
        G --> I
        H --> J[profiles Table - Extended]
        H --> K[user_trial_usage Table]
    end
    
    subgraph "External Systems"
        L[Supabase Auth] --> H
        M[Existing Business Logic] --> G
    end
```

### Database Schema Design

The system extends the existing database schema with new tables and columns:

#### New Tables

**trial_settings**
```sql
CREATE TABLE public.trial_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

**user_trial_usage**
```sql
CREATE TABLE public.user_trial_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  current_usage INTEGER DEFAULT 0,
  last_reset_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, resource_type)
);
```

#### Extended Tables

**profiles** (add new columns)
```sql
ALTER TABLE public.profiles ADD COLUMN subscription_type TEXT DEFAULT 'trial';
ALTER TABLE public.profiles ADD COLUMN trial_start_date TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN trial_end_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.profiles ADD COLUMN trial_status TEXT DEFAULT 'active';
```

## Components and Interfaces

### Frontend Components

#### 1. Admin Trial Settings Interface (`/admin/trial-settings`)

**TrialSettingsPage.tsx**
- Main page component for trial configuration
- Integrates with existing AdminLayout
- Provides form interface for all trial settings
- Real-time validation and feedback

**TrialSettingsForm.tsx**
- Reusable form component for trial configuration
- Uses react-hook-form with zod validation
- Supports dynamic addition of new resource limits
- Provides preview of changes before saving

**TrialLimitCard.tsx**
- Individual card component for each resource limit
- Allows inline editing of limit values
- Shows current usage statistics
- Provides delete/disable functionality

#### 2. Enhanced User Management Interface

**EnhancedUsuariosPage.tsx**
- Extends existing UsuariosPage with trial information
- Shows trial status, remaining days, and resource usage
- Provides trial-specific filtering and sorting
- Integrates with existing user management workflow

**TrialStatusBadge.tsx**
- Reusable component for displaying trial status
- Shows remaining days with color coding
- Indicates expired/active/suspended states

**TrialUsageIndicator.tsx**
- Visual component showing resource usage vs limits
- Progress bars for each resource type
- Warning indicators for near-limit usage

#### 3. Trial Enforcement Components

**TrialGate.tsx**
- Higher-order component for protecting premium features
- Shows upgrade prompts for trial users
- Handles graceful degradation of functionality

**ResourceLimitModal.tsx**
- Modal component shown when limits are reached
- Provides upgrade options and limit information
- Customizable messaging based on resource type

### Backend Services

#### 1. Trial Configuration Service

**trialConfigService.ts**
```typescript
interface TrialSettings {
  trial_duration_days: number;
  max_shopping_lists_for_trial_users: number;
  [key: string]: number | boolean | string;
}

class TrialConfigService {
  async getTrialSettings(): Promise<TrialSettings>
  async updateTrialSettings(settings: Partial<TrialSettings>): Promise<void>
  async addResourceLimit(resourceType: string, limit: number): Promise<void>
  async removeResourceLimit(resourceType: string): Promise<void>
}
```

#### 2. Trial Validation Service

**trialValidationService.ts**
```typescript
interface TrialValidationResult {
  isAllowed: boolean;
  reason?: string;
  currentUsage: number;
  limit: number;
  remainingUsage: number;
}

class TrialValidationService {
  async validateResourceAccess(userId: string, resourceType: string): Promise<TrialValidationResult>
  async incrementResourceUsage(userId: string, resourceType: string): Promise<void>
  async resetResourceUsage(userId: string, resourceType: string): Promise<void>
  async getUserTrialStatus(userId: string): Promise<TrialStatus>
}
```

#### 3. User Trial Service

**userTrialService.ts**
```typescript
interface TrialStatus {
  isTrialUser: boolean;
  trialStartDate: Date;
  trialEndDate: Date;
  daysRemaining: number;
  isExpired: boolean;
  status: 'active' | 'expired' | 'suspended';
}

class UserTrialService {
  async initializeTrialUser(userId: string): Promise<void>
  async getTrialStatus(userId: string): Promise<TrialStatus>
  async extendTrial(userId: string, additionalDays: number): Promise<void>
  async convertToPremium(userId: string): Promise<void>
  async suspendTrial(userId: string): Promise<void>
}
```

### Custom Hooks

#### 1. useTrialSettings Hook
```typescript
export function useTrialSettings() {
  // Manages trial configuration state
  // Provides CRUD operations for settings
  // Handles caching and real-time updates
}
```

#### 2. useTrialStatus Hook
```typescript
export function useTrialStatus(userId?: string) {
  // Returns current user's trial status
  // Automatically updates on status changes
  // Provides loading and error states
}
```

#### 3. useResourceLimit Hook
```typescript
export function useResourceLimit(resourceType: string) {
  // Validates resource access before actions
  // Returns current usage and limits
  // Provides increment/decrement functions
}
```

## Data Models

### Core Data Structures

#### TrialSettings Model
```typescript
interface TrialSettings {
  id: string;
  setting_key: string;
  setting_value: {
    value: number | boolean | string;
    description?: string;
    category?: string;
  };
  description: string;
  created_at: string;
  updated_at: string;
}
```

#### UserTrialUsage Model
```typescript
interface UserTrialUsage {
  id: string;
  user_id: string;
  resource_type: string;
  current_usage: number;
  last_reset_date: string;
  created_at: string;
  updated_at: string;
}
```

#### Extended Profile Model
```typescript
interface ExtendedProfile extends Profile {
  subscription_type: 'trial' | 'premium';
  trial_start_date: string;
  trial_end_date: string;
  trial_status: 'active' | 'expired' | 'suspended';
}
```

### Resource Types Configuration

The system supports extensible resource types through a centralized configuration:

```typescript
enum ResourceType {
  SHOPPING_LISTS = 'shopping_lists',
  ITEMS_PER_LIST = 'items_per_list',
  FAVORITE_PRODUCTS = 'favorite_products',
  PRICE_ALERTS = 'price_alerts',
  EXPORT_FEATURES = 'export_features'
}

interface ResourceLimitConfig {
  type: ResourceType;
  defaultLimit: number;
  description: string;
  category: 'core' | 'premium' | 'advanced';
  resetPeriod?: 'daily' | 'weekly' | 'monthly' | 'never';
}
```

## Error Handling

### Error Types and Responses

#### Trial-Specific Errors
```typescript
enum TrialErrorType {
  TRIAL_EXPIRED = 'TRIAL_EXPIRED',
  RESOURCE_LIMIT_EXCEEDED = 'RESOURCE_LIMIT_EXCEEDED',
  INVALID_TRIAL_CONFIGURATION = 'INVALID_TRIAL_CONFIGURATION',
  TRIAL_NOT_FOUND = 'TRIAL_NOT_FOUND'
}

interface TrialError {
  type: TrialErrorType;
  message: string;
  details?: {
    resourceType?: string;
    currentUsage?: number;
    limit?: number;
    daysRemaining?: number;
  };
}
```

#### Error Handling Strategy
1. **Graceful Degradation**: Features gracefully disable rather than breaking
2. **User-Friendly Messages**: Clear explanations of limitations and upgrade paths
3. **Logging**: Comprehensive logging for debugging and analytics
4. **Fallback Behavior**: Default to most restrictive settings if configuration fails

## Testing Strategy

### Unit Testing
- **Service Layer**: Test all business logic with mock data
- **Validation Logic**: Test edge cases for resource limits and trial expiration
- **Helper Functions**: Test utility functions with various input scenarios
- **Database Operations**: Test CRUD operations with test database

### Integration Testing
- **API Endpoints**: Test trial settings CRUD operations
- **Authentication Flow**: Test trial user creation and status updates
- **Resource Validation**: Test end-to-end resource limit enforcement
- **Admin Interface**: Test configuration changes and their effects

### End-to-End Testing
- **Trial User Journey**: Complete flow from signup to limit enforcement
- **Admin Configuration**: Test admin setting changes and their global effects
- **Upgrade Flow**: Test conversion from trial to premium
- **Edge Cases**: Test expired trials, suspended accounts, and error scenarios

### Performance Testing
- **Database Queries**: Ensure efficient queries for trial status checks
- **Caching Strategy**: Test cache invalidation and refresh mechanisms
- **Concurrent Users**: Test system behavior under load
- **Resource Usage Tracking**: Test performance of usage increment operations

## Security Considerations

### Access Control
- **Admin-Only Configuration**: Trial settings only accessible to admin users
- **User Data Isolation**: Users can only access their own trial information
- **Resource Validation**: Server-side validation of all resource access attempts
- **Audit Logging**: Track all trial configuration changes and administrative actions

### Data Protection
- **Sensitive Data**: Trial usage data treated as sensitive user information
- **Encryption**: All trial-related data encrypted at rest and in transit
- **Data Retention**: Clear policies for trial data cleanup after conversion/expiration
- **Privacy Compliance**: Ensure trial tracking complies with privacy regulations

### Rate Limiting
- **API Protection**: Rate limiting on trial configuration endpoints
- **Resource Abuse Prevention**: Prevent rapid resource consumption attempts
- **Admin Action Throttling**: Limit frequency of bulk trial operations

## Scalability and Performance

### Database Optimization
- **Indexing Strategy**: Optimize queries for trial status and resource usage
- **Partitioning**: Consider partitioning large usage tables by date
- **Caching Layer**: Implement Redis caching for frequently accessed trial settings
- **Query Optimization**: Use efficient queries for trial status checks

### Frontend Performance
- **Lazy Loading**: Load trial components only when needed
- **State Management**: Efficient state updates for trial information
- **Component Optimization**: Memoization for expensive trial calculations
- **Bundle Optimization**: Code splitting for admin trial features

### Monitoring and Analytics
- **Trial Metrics**: Track trial conversion rates and usage patterns
- **Performance Monitoring**: Monitor response times for trial-related operations
- **Error Tracking**: Comprehensive error tracking for trial system issues
- **Usage Analytics**: Track resource usage patterns for optimization

This design provides a comprehensive, scalable, and maintainable solution for trial management that integrates seamlessly with the existing application architecture while providing room for future expansion and customization.