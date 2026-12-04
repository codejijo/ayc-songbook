import { Music } from 'lucide-react';

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/75 px-6 py-3 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-[6px] border border-border bg-card text-foreground">
            <Music className="size-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-medium tracking-[-0.28px] text-foreground">
            AYC Songbook
          </span>
        </div>
        <span className="font-mono text-xs font-medium uppercase tracking-[0.4px] text-muted-foreground">
          Members Only
        </span>
      </div>
    </header>
  );
}
