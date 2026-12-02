import { Link } from 'react-router-dom';
import { FileText, Headphones, Image as ImageIcon, Music2, Pencil } from 'lucide-react';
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

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <Link to={`/songs/${song.id}`} className="flex flex-1 flex-col">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="line-clamp-2 text-lg leading-snug">
              {song.title}
            </CardTitle>
            {song.musical_key && (
              <Badge variant="outline" className="shrink-0">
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
                <Badge key={tag} variant="secondary" className="text-xs">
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

      <CardFooter className="flex items-center justify-between border-t pt-3">
        <Button variant="ghost" size="sm" render={<Link to={`/songs/${song.id}`} />}>
          View Resources
        </Button>
        {canEdit && (
          <Button
            variant="outline"
            size="sm"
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
