import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { STORAGE_BUCKET } from '@/lib/constants';
import { canManageSong } from '@/lib/permissions';
import {
  evictCachedResources,
  getCachedResourceUrl,
} from '@/lib/resourceCache';
import { supabase } from '@/lib/supabase';
import { extractYouTubeId } from '@/lib/utils';
import type { Song, SongResource } from '@/types';
import { ResourceList } from '@/components/songs/ResourceList';
import { SongFormModal } from '@/components/songs/SongFormModal';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

export default function SongDetailPage() {
  const { songId } = useParams<{ songId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [song, setSong] = useState<Song | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchSongData = useCallback(async () => {
    if (!songId) return null;

    const { data, error } = await supabase
      .from('songs')
      .select('*, song_resources(*)')
      .eq('id', songId)
      .single();

    if (error || !data) {
      return { error: true as const };
    }

    const fetchedSong = data as Song;
    const resources = fetchedSong.song_resources ?? [];

    if (resources.length > 0) {
      const urlMap = new Map<string, string>();
      const uncachedPaths: string[] = [];

      // Reuse already-cached blob URLs first to avoid unnecessary storage requests
      await Promise.all(
        resources.map(async (r) => {
          const cachedUrl = await getCachedResourceUrl(r.storage_path);
          if (cachedUrl) {
            urlMap.set(r.storage_path, cachedUrl);
          } else {
            uncachedPaths.push(r.storage_path);
          }
        })
      );

      if (uncachedPaths.length > 0) {
        const { data: signedData } = await supabase.storage
          .from(STORAGE_BUCKET)
          .createSignedUrls(uncachedPaths, 3600);

        if (signedData) {
          for (const item of signedData) {
            if (item.path && item.signedUrl) {
              urlMap.set(item.path, item.signedUrl);
            }
          }
        }
      }

      fetchedSong.song_resources = resources.map((r): SongResource => ({
        ...r,
        url: urlMap.get(r.storage_path),
      }));
    }

    return { error: false as const, song: fetchedSong };
  }, [songId]);

  const loadSong = useCallback(async () => {
    setLoading(true);
    const result = await fetchSongData();
    if (!result) return;
    if (result.error) {
      toast.error('Song not found');
      navigate('/', { replace: true });
      return;
    }
    setSong(result.song);
    setLoading(false);
  }, [fetchSongData, navigate]);

  useEffect(() => {
    let cancelled = false;
    fetchSongData().then((result) => {
      if (cancelled || !result) return;
      if (result.error) {
        toast.error('Song not found');
        navigate('/', { replace: true });
        return;
      }
      setSong(result.song);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchSongData, navigate]);

  const handleDelete = async () => {
    if (!song) return;
    setDeleting(true);

    try {
      const paths = (song.song_resources ?? []).map((r) => r.storage_path);
      if (paths.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(paths);
        await evictCachedResources(paths);
      }

      const { error } = await supabase.from('songs').delete().eq('id', song.id);
      if (error) throw error;

      toast.success('Song deleted');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete song');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!song) return null;

  const canEdit = canManageSong(profile, song);
  const youtubeVideoId = song.youtube_url ? extractYouTubeId(song.youtube_url) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="ghost" size="sm" render={<Link to="/" />}>
          <ArrowLeft data-icon="inline-start" />
          Back to Songbook
        </Button>

        {canEdit && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil data-icon="inline-start" />
              Edit Song
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                render={<Button variant="destructive" size="sm" disabled={deleting} />}
              >
                <Trash2 data-icon="inline-start" />
                Delete
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete &ldquo;{song.title}&rdquo;?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this song and all of its
                    sheet music and audio resources.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>
                    Delete Song
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-xs font-medium uppercase tracking-[0.4px] text-muted-foreground">
          Song Details
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[32px] leading-[36px] font-semibold tracking-[-1.28px] text-foreground">
            {song.title}
          </h1>
          {song.musical_key && (
            <Badge variant="outline" className="border-border font-mono text-xs">
              Key: {song.musical_key}
            </Badge>
          )}
        </div>
        {song.composer && (
          <p className="text-base text-muted-foreground">{song.composer}</p>
        )}
        {song.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {song.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-normal text-muted-foreground"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <Separator />

      {youtubeVideoId && (
        <>
          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.4px] text-muted-foreground">
                Reference Video
              </span>
              {/* <h2 className="text-lg font-semibold tracking-[-0.4px]">YouTube</h2> */}
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-border bg-card">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}`}
                title={`${song.title} — YouTube video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </section>
          <Separator />
        </>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-[-0.4px]">Resources</h2>
        <ResourceList
          songTitle={song.title}
          resources={song.song_resources ?? []}
        />
      </div>

      {editOpen && (
        <SongFormModal
          key={song.id}
          open={editOpen}
          onOpenChange={setEditOpen}
          song={song}
          onSaved={() => {
            loadSong();
          }}
        />
      )}
    </div>
  );
}
