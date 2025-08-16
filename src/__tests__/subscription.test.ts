
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { useSubscription } from '@/hooks/useSubscription';

// Mock do Supabase
const mockSupabase = {
  rpc: vi.fn(),
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        order: vi.fn(() => ({
          limit: vi.fn(() => ({
            single: vi.fn()
          }))
        }))
      }))
    }))
  })),
  functions: {
    invoke: vi.fn()
  }
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: mockSupabase
}));

// Mock do AuthProvider
const mockUser = {
  id: 'test-user-id',
  created_at: '2024-01-01T00:00:00Z'
};

vi.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({ user: mockUser })
}));

describe('Subscription Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should calculate trial days correctly for new user', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: 'free', error: null });
    mockSupabase.from().select().eq().order().limit().single.mockResolvedValue({
      data: { trial_days: 7 },
      error: null
    });

    const { result } = renderHook(() => useSubscription());

    await waitFor(() => {
      expect(result.current.getTrialDaysLeft()).toBeGreaterThan(0);
    });
  });

  it('should return premium status for active subscription', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: 'premium', error: null });
    
    const { result } = renderHook(() => useSubscription());

    await waitFor(() => {
      expect(result.current.status).toBe('premium');
      expect(result.current.hasAccess).toBe(true);
    });
  });

  it('should handle subscription creation', async () => {
    mockSupabase.functions.invoke.mockResolvedValue({
      data: { payment_url: 'https://test.com', success: true },
      error: null
    });

    const { result } = renderHook(() => useSubscription());

    await waitFor(async () => {
      const response = await result.current.createSubscription();
      expect(response.success).toBe(true);
    });
  });
});
