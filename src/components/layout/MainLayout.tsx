import { Outlet } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { StickyAudioPlayer } from '@/components/media/StickyAudioPlayer';
import { useAudio } from '@/context/AudioContext';
import { cn } from '@/lib/utils';

export function MainLayout() {
  const { currentTrack } = useAudio();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main
        className={cn(
          'mx-auto w-full max-w-6xl flex-1 px-4 py-6',
          currentTrack && 'pb-28'
        )}
      >
        <Outlet />
      </main>
      <StickyAudioPlayer />
    </div>
  );
}
