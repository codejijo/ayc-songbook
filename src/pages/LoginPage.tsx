import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import groupImage from '@/assets/Group.webp';
import { useAuth } from '@/context/AuthContext';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function LoginPage() {
  const { user, profile, loading, signInWithGoogle } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <PublicNavbar />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
          <Skeleton className="aspect-4/3 w-full rounded-[12px]" />
          <Skeleton className="h-56 w-full rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (user && profile) {
    return <Navigate to={profile.role === 'pending' ? '/pending' : '/'} replace />;
  }

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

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

      {/* Centered Sign-In Card Section */}
      <section className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-8">
        <article className="flex w-full flex-col gap-6 rounded-[12px] border border-border bg-card/90 p-6 backdrop-blur-md">
          <header className="flex flex-col gap-2">
            <h1 className="text-[32px] leading-9 font-semibold tracking-[-1.28px] text-balance text-foreground">
              AYC Choir Songbook
            </h1>
            <p className="text-sm leading-5 text-pretty text-muted-foreground">
              Sign in with your Gmail account to access choir sheet music, part
              recordings, and resources.
            </p>
          </header>

          <div className="flex flex-col gap-4">
            <Button
              type="button"
              size="lg"
              className="min-h-11 w-full rounded-full bg-primary px-4 py-3 text-base font-medium text-primary-foreground transition-opacity duration-120 ease-out hover:bg-primary/90 active:scale-[0.99]"
              onClick={handleGoogleLogin}
              disabled={signingIn}
            >
              <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" fill-rule="evenodd" clip-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2"><path d="M32.582 370.734C15.127 336.291 5.12 297.425 5.12 256c0-41.426 10.007-80.291 27.462-114.735C74.705 57.484 161.047 0 261.12 0c69.12 0 126.836 25.367 171.287 66.793l-73.31 73.309c-26.763-25.135-60.276-38.168-97.977-38.168-66.56 0-123.113 44.917-143.36 105.426-5.12 15.36-8.146 31.65-8.146 48.64 0 16.989 3.026 33.28 8.146 48.64l-.303.232h.303c20.247 60.51 76.8 105.426 143.36 105.426 34.443 0 63.534-9.31 86.341-24.67 27.23-18.152 45.382-45.148 51.433-77.032H261.12v-99.142h241.105c3.025 16.757 4.654 34.211 4.654 52.364 0 77.963-27.927 143.592-76.334 188.276-42.356 39.098-100.305 61.905-169.425 61.905-100.073 0-186.415-57.483-228.538-141.032v-.233z" /></svg>
              <span>
                {signingIn ? 'Redirecting to Google...' : 'Continue with Gmail'}
              </span>
            </Button>

            <footer className="border-t border-border pt-4">
              <p className="text-xs leading-4 text-pretty text-muted-foreground">
                New members require administrator approval before viewing the
                songbook.
              </p>
            </footer>
          </div>
        </article>
      </section>
    </main>
  );
}
