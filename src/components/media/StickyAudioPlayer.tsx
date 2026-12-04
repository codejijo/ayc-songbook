import { Pause, Play, Volume2, X } from 'lucide-react';
import { useAudio } from '@/context/AudioContext';
import { PART_LABELS } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function StickyAudioPlayer() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    seek,
    closePlayer,
  } = useAudio();

  if (!currentTrack) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            size="icon"
            className="rounded-full"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause /> : <Play />}
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium">
                {currentTrack.name}
              </span>
              <Badge variant="secondary" className="shrink-0 border border-border font-mono text-[11px]">
                {PART_LABELS[currentTrack.part]}
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {currentTrack.songTitle}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:hidden"
            onClick={closePlayer}
            aria-label="Close audio player"
          >
            <X />
          </Button>
        </div>

        <div className="flex flex-1 items-center gap-2">
          <Volume2 className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
          <span className="w-10 text-right font-mono text-xs tabular-nums text-muted-foreground">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek audio"
            className="h-1.5 flex-1 cursor-pointer accent-primary"
          />
          <span className="w-10 font-mono text-xs tabular-nums text-muted-foreground">
            {formatTime(duration)}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden sm:inline-flex"
            onClick={closePlayer}
            aria-label="Close audio player"
          >
            <X />
          </Button>
        </div>
      </div>
    </div>
  );
}
