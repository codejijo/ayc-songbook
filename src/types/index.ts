export type UserRole = 'pending' | 'member' | 'editor' | 'admin';
export type VoicePart = 'main' | 'soprano' | 'alto' | 'tenor' | 'bass';
export type ResourceType = 'pdf' | 'image' | 'audio';

export interface UserProfile {
  id: string; // Matches auth.users.id (UUID)
  full_name: string;
  email: string;
  avatar_url?: string;
  role: UserRole;
  voice_part?: Exclude<VoicePart, 'main'>;
  created_at: string;
}

export interface SongResource {
  id: string;
  song_id: string;
  name: string;
  type: ResourceType;
  part: VoicePart;
  storage_path: string; // e.g., "songs/{song_id}/soprano.mp3"
  url?: string;         // Signed URL generated on demand
}

export interface Song {
  id: string;
  title: string;
  composer?: string;
  musical_key?: string;
  youtube_url?: string;
  tags: string[];
  created_by: string;
  updated_at: string;
  song_resources?: SongResource[];
}