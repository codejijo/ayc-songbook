import type { Song, UserProfile } from '@/types';

export function canManageSong(
  profile: UserProfile | null,
  song: Pick<Song, 'created_by'>
): boolean {
  if (!profile) return false;
  if (profile.role === 'admin' || profile.role === 'editor') return true;
  if (profile.role === 'member') return song.created_by === profile.id;
  return false;
}

export function canCreateSong(profile: UserProfile | null): boolean {
  if (!profile) return false;
  return profile.role === 'member' || profile.role === 'editor' || profile.role === 'admin';
}
