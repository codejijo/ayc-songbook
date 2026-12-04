import { useCallback, useEffect, useMemo, useState } from 'react';
import { Music, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAudio } from '@/context/AudioContext';
import { useAuth } from '@/context/AuthContext';
import { canCreateSong, canManageSong } from '@/lib/permissions';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Song } from '@/types';
import { SongCard } from '@/components/songs/SongCard';
import { SongFormModal } from '@/components/songs/SongFormModal';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function SongListPage() {
  const { profile } = useAuth();
  const { currentTrack } = useAudio();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);

  const loadSongs = useCallback(async () => {
    const { data, error } = await supabase
      .from('songs')
      .select('*, song_resources(*)')
      .order('updated_at', { ascending: false });

    if (error) {
      toast.error('Failed to load songs: ' + error.message);
    } else {
      setSongs((data ?? []) as Song[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('songs')
      .select('*, song_resources(*)')
      .order('updated_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          toast.error('Failed to load songs: ' + error.message);
        } else {
          setSongs((data ?? []) as Song[]);
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const song of songs) {
      for (const tag of song.tags ?? []) {
        set.add(tag);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return songs.filter((song) => {
      if (selectedTag && !song.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        (song.composer?.toLowerCase().includes(q) ?? false) ||
        (song.musical_key?.toLowerCase().includes(q) ?? false) ||
        song.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [songs, searchQuery, selectedTag]);

  const handleCreate = () => {
    setEditingSong(null);
    setModalOpen(true);
  };

  const handleEdit = (song: Song) => {
    setEditingSong(song);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] leading-[36px] font-semibold tracking-[-1.28px] text-foreground">
          Choir Songbook
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse sheet music, part notation, and practice recordings.
        </p>
      </div>

      {/* Search & Tag Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title, composer, key, or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 rounded-[6px] border-border bg-card pl-9 text-sm placeholder:text-muted-foreground"
          />
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter songs by tag">
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={cn(
                'cursor-pointer rounded-full px-3 py-1 text-sm font-medium transition-colors duration-120 select-none',
                selectedTag === null
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={cn(
                  'cursor-pointer rounded-full px-3 py-1 text-sm font-medium transition-colors duration-120 select-none',
                  selectedTag === tag
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Song Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full rounded-[12px]" />
          ))}
        </div>
      ) : filteredSongs.length === 0 ? (
        <Empty className="rounded-[12px] border border-border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Music />
            </EmptyMedia>
            <EmptyTitle>
              {songs.length === 0 ? 'No songs yet' : 'No matching songs'}
            </EmptyTitle>
            <EmptyDescription>
              {songs.length === 0
                ? 'Add your first choir song with sheet music and part recordings.'
                : 'Try clearing your search or selecting a different tag.'}
            </EmptyDescription>
          </EmptyHeader>
          {songs.length === 0 && canCreateSong(profile) && (
            <EmptyContent>
              <Button className="rounded-full" onClick={handleCreate}>
                <Plus data-icon="inline-start" />
                Add Song
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSongs.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              canEdit={canManageSong(profile, song)}
              onEdit={handleEdit}
            />
          ))}
        </div>
      )}

      {/* Floating Add Song Button (Bottom Right Corner) */}
      {canCreateSong(profile) && (
        <Button
          type="button"
          onClick={handleCreate}
          className={cn(
            'fixed right-6 z-40 min-h-[44px] rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-lg transition-all duration-120 ease-out hover:bg-primary/90 active:scale-[0.99]',
            currentTrack ? 'bottom-28 sm:bottom-20' : 'bottom-6'
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add Song</span>
        </Button>
      )}

      {modalOpen && (
        <SongFormModal
          key={editingSong?.id ?? 'new'}
          open={modalOpen}
          onOpenChange={setModalOpen}
          song={editingSong}
          onSaved={() => {
            loadSongs();
          }}
        />
      )}
    </div>
  );
}
