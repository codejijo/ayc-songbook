import { useCallback, useEffect, useMemo, useState } from 'react';
import { Music, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { canCreateSong, canManageSong } from '@/lib/permissions';
import { supabase } from '@/lib/supabase';
import type { Song } from '@/types';
import { SongCard } from '@/components/songs/SongCard';
import { SongFormModal } from '@/components/songs/SongFormModal';
import { Badge } from '@/components/ui/badge';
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Choir Songbook</h1>
          <p className="text-sm text-muted-foreground">
            Browse sheet music, part notation, and practice recordings.
          </p>
        </div>
        {canCreateSong(profile) && (
          <Button onClick={handleCreate}>
            <Plus data-icon="inline-start" />
            Add Song
          </Button>
        )}
      </div>

      {/* Search & Tag Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title, composer, key, or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant={selectedTag === null ? 'default' : 'outline'}
              className="cursor-pointer select-none"
              onClick={() => setSelectedTag(null)}
            >
              All
            </Badge>
            {allTags.map((tag) => (
              <Badge
                key={tag}
                variant={selectedTag === tag ? 'default' : 'outline'}
                className="cursor-pointer select-none"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Song Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredSongs.length === 0 ? (
        <Empty>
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
              <Button onClick={handleCreate}>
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
