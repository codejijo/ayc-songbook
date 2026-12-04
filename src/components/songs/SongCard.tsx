import { Link } from 'react-router-dom';
import { FileText, Headphones, Image as ImageIcon, Music2, Pencil } from 'lucide-react';
import { extractYouTubeId } from '@/lib/utils';
import type { Song } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface SongCardProps {
  song: Song;
  canEdit: boolean;
  onEdit: (song: Song) => void;
}

export function SongCard({ song, canEdit, onEdit }: SongCardProps) {
  const resources = song.song_resources ?? [];
  const pdfCount = resources.filter((r) => r.type === 'pdf').length;
  const imageCount = resources.filter((r) => r.type === 'image').length;
  const audioCount = resources.filter((r) => r.type === 'audio').length;
  const youtubeVideoId = song.youtube_url ? extractYouTubeId(song.youtube_url) : null;
  const thumbnailUrl = youtubeVideoId
    ? `https://i.ytimg.com/vi_webp/${youtubeVideoId}/maxresdefault.webp`
    : null;

  return (
    <Card className="relative flex flex-col justify-between overflow-hidden rounded-[12px] border border-border bg-card transition-colors duration-120 hover:border-foreground/25">
      {thumbnailUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-0 w-3/5 aspect-14/9"
        >
          <img
            src={thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-center opacity-55 transition-opacity duration-200 group-hover/card:opacity-70"
          />
          <div className="absolute inset-0 bg-linear-to-r from-card via-card/75 to-transparent" />
        </div>
      )}

      <Link to={`/songs/${song.id}`} className="relative z-10 flex flex-1 flex-col">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="line-clamp-2 text-lg leading-snug font-semibold tracking-[-0.4px]">
              {song.title}
            </CardTitle>
            {song.musical_key && (
              <Badge
                variant="outline"
                className="shrink-0 border-border bg-card/85 font-mono text-[11px] backdrop-blur-xs"
              >
                Key: {song.musical_key}
              </Badge>
            )}
          </div>
          {song.composer && (
            <CardDescription className="truncate">
              {song.composer}
            </CardDescription>
          )}
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-end gap-3">
          {song.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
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

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            {pdfCount > 0 && (
              <span className="flex items-center gap-1">
                <FileText className="size-3.5" />
                {pdfCount} PDF
              </span>
            )}
            {imageCount > 0 && (
              <span className="flex items-center gap-1">
                <ImageIcon className="size-3.5" />
                {imageCount} {imageCount === 1 ? 'Image' : 'Images'}
              </span>
            )}
            {audioCount > 0 && (
              <span className="flex items-center gap-1">
                <Headphones className="size-3.5" />
                {audioCount} Audio
              </span>
            )}
            {resources.length === 0 && (
              <span className="flex items-center gap-1">
                <Music2 className="size-3.5" />
                No resources yet
              </span>
            )}
          </div>
        </CardContent>
      </Link>

      <CardFooter className="relative z-10 flex items-center justify-between border-t border-border bg-card px-5 py-3">
        <Link
          to={`/songs/${song.id}`}
          className="text-sm font-medium tracking-[-0.28px] text-muted-foreground transition-colors duration-120 hover:text-foreground"
        >
          View Resources
        </Link>
        {canEdit && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-[6px] border-border bg-background hover:bg-secondary"
            onClick={(e) => {
              e.preventDefault();
              onEdit(song);
            }}
          >
            <Pencil data-icon="inline-start" />
            Edit
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
