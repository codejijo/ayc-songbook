import { useMemo, useState } from 'react';
import { FileText, Headphones, Image as ImageIcon, Pause, Play } from 'lucide-react';
import { useAudio } from '@/context/AudioContext';
import { PART_LABELS, RESOURCE_TYPE_LABELS, VOICE_PARTS } from '@/lib/constants';
import type { SongResource, VoicePart } from '@/types';
import { ImageLightbox } from '@/components/media/ImageLightbox';
import { PdfViewer } from '@/components/media/PdfViewer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ResourceListProps {
  songTitle: string;
  resources: SongResource[];
}

export function ResourceList({ songTitle, resources }: ResourceListProps) {
  const { currentTrack, isPlaying, playTrack } = useAudio();
  const [partFilter, setPartFilter] = useState<'all' | VoicePart>('all');
  const [selectedPdf, setSelectedPdf] = useState<SongResource | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredResources = useMemo(() => {
    if (partFilter === 'all') return resources;
    return resources.filter((r) => r.part === partFilter);
  }, [resources, partFilter]);

  const images = useMemo(
    () => filteredResources.filter((r) => r.type === 'image'),
    [filteredResources]
  );

  const availableParts = useMemo(() => {
    const present = new Set(resources.map((r) => r.part));
    return VOICE_PARTS.filter((part) => present.has(part));
  }, [resources]);

  const handleResourceClick = (resource: SongResource) => {
    if (resource.type === 'pdf') {
      setSelectedPdf(resource);
      return;
    }
    if (resource.type === 'image') {
      const idx = images.findIndex((img) => img.id === resource.id);
      setLightboxIndex(idx >= 0 ? idx : 0);
      return;
    }
    if (resource.type === 'audio') {
      playTrack({ ...resource, songTitle });
    }
  };

  if (resources.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>No resources uploaded</EmptyTitle>
          <EmptyDescription>
            Sheet music PDFs, notation images, and audio recordings will appear
            here once added.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={partFilter}
        onValueChange={(value) => setPartFilter(value as 'all' | VoicePart)}
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All ({resources.length})</TabsTrigger>
          {availableParts.map((part) => (
            <TabsTrigger key={part} value={part}>
              {PART_LABELS[part]} (
              {resources.filter((r) => r.part === part).length})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filteredResources.map((resource) => {
          const isCurrentAudio =
            resource.type === 'audio' && currentTrack?.id === resource.id;

          return (
            <Card
              key={resource.id}
              className="cursor-pointer rounded-[12px] border border-border bg-card transition-colors duration-120 hover:border-foreground/25"
              onClick={() => handleResourceClick(resource)}
            >
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[6px] border border-border bg-background text-foreground">
                    {resource.type === 'pdf' && <FileText className="size-5" />}
                    {resource.type === 'image' && <ImageIcon className="size-5" />}
                    {resource.type === 'audio' &&
                      (isCurrentAudio && isPlaying ? (
                        <Pause className="size-5" />
                      ) : (
                        <Play className="size-5" />
                      ))}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{resource.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {RESOURCE_TYPE_LABELS[resource.type]}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {PART_LABELS[resource.part]}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant={isCurrentAudio ? 'default' : 'ghost'}
                  size="sm"
                >
                  {resource.type === 'audio' ? (
                    <>
                      <Headphones data-icon="inline-start" />
                      {isCurrentAudio && isPlaying ? 'Playing' : 'Play'}
                    </>
                  ) : (
                    'View'
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <PdfViewer
        resource={selectedPdf}
        open={Boolean(selectedPdf)}
        onOpenChange={(open) => {
          if (!open) setSelectedPdf(null);
        }}
      />

      <ImageLightbox
        key={lightboxIndex ?? 'closed'}
        images={images}
        initialIndex={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
      />
    </div>
  );
}
