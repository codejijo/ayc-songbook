import type { ResourceType, UserRole, VoicePart } from '@/types';

export const PART_LABELS: Record<VoicePart, string> = {
  main: 'All Parts',
  soprano: 'Soprano',
  alto: 'Alto',
  tenor: 'Tenor',
  bass: 'Bass',
};

export const VOICE_PARTS: VoicePart[] = ['main', 'soprano', 'alto', 'tenor', 'bass'];

export const MEMBER_VOICE_PARTS: Exclude<VoicePart, 'main'>[] = [
  'soprano',
  'alto',
  'tenor',
  'bass',
];

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  pdf: 'PDF Score',
  image: 'Image',
  audio: 'Audio',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  pending: 'Pending',
  member: 'Member',
  editor: 'Editor',
  admin: 'Admin',
};

export const SUGGESTED_SONG_TAGS = [
  'Christmas',
  'Easter',
  'Wedding',
  'Advent',
  'Lent',
  'Pentecost',
  'Thanksgiving',
  'Communion',
  'Praise & Worship',
  'Hymn',
  'English',
  'Malayalam',
  'Tamil',
] as const;

export const STORAGE_BUCKET = 'song-resources';
