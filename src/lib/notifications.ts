import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types';

/**
 * Fetch all users currently waiting for admin approval.
 */
export async function fetchPendingUsers(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'pending')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as UserProfile[];
}

/**
 * Subscribe to real-time profile inserts and updates so admins
 * are immediately notified when a new user signs in and awaits approval.
 */
export function subscribeToPendingUsers(
  onNewPendingUser: (profile: UserProfile) => void,
  onProfilesChanged: () => void
) {
  const channelName = `admin-pending-users-${Math.random().toString(36).slice(2, 9)}`;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'profiles',
      },
      (payload) => {
        const newProfile = payload.new as UserProfile;
        if (newProfile.role === 'pending') {
          onNewPendingUser(newProfile);
        }
        onProfilesChanged();
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'profiles',
      },
      () => {
        onProfilesChanged();
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'profiles',
      },
      () => {
        onProfilesChanged();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
