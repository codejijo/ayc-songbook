import { Clock, LogOut, RefreshCw } from 'lucide-react';
import groupImage from '@/assets/Group.webp';
import { useAuth } from '@/context/AuthContext';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PendingPage() {
  const { profile, logout } = useAuth();

  return (
    <main className="relative flex min-h-screen w-full flex-col overflow-hidden bg-background text-foreground">
      {/* Background Ensemble Image */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <img
          src={groupImage}
          alt="AYC Choir ensemble studio portrait"
          className="h-full w-full object-cover object-center"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-background/70 backdrop-blur-[2px]" />
        <div className="absolute inset-0 bg-linear-to-b from-background/50 via-transparent to-background/85" />
      </div>

      <PublicNavbar />

      <section className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-8">
        <article className="flex w-full flex-col gap-6 rounded-[12px] border border-border bg-card/90 p-6 backdrop-blur-md">
          <header className="flex flex-col gap-3">
            <div className="flex size-10 items-center justify-center rounded-[6px] border border-border bg-secondary text-foreground">
              <Clock className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.4px] text-muted-foreground">
                Access Status
              </span>
              <h1 className="text-2xl font-semibold tracking-[-0.6px] text-foreground">
                Access Pending Approval
              </h1>
              <p className="text-sm text-muted-foreground">
                Welcome, {profile?.full_name || profile?.email}
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 rounded-[6px] border border-border bg-background px-3 py-2.5 text-sm">
              <span className="truncate font-mono text-xs text-muted-foreground">
                {profile?.email}
              </span>
              <Badge
                variant="secondary"
                className="shrink-0 font-mono text-[11px] uppercase tracking-[0.4px]"
              >
                Pending
              </Badge>
            </div>

            <Alert className="rounded-[6px] border-border bg-background/60">
              <Clock className="size-4" />
              <AlertTitle className="text-sm font-medium">
                Waiting for Admin
              </AlertTitle>
              <AlertDescription className="text-xs leading-5 text-muted-foreground">
                An administrator has been notified of your sign-in and will
                grant you access to the choir songbook shortly. This page will
                automatically open once approved.
              </AlertDescription>
            </Alert>
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              <RefreshCw data-icon="inline-start" />
              Refresh
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={logout}
            >
              <LogOut data-icon="inline-start" />
              Sign out
            </Button>
          </footer>
        </article>
      </section>
    </main>
  );
}
