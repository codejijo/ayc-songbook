import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Music } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function LoginPage() {
  const { user, profile, loading, signInWithGoogle } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
        <Skeleton className="h-48 w-full rounded-xl" />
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
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Music className="size-6" />
          </div>
          <CardTitle className="text-2xl">AYC Choir Songbook</CardTitle>
          <CardDescription>
            Sign in with your Gmail account to access choir sheet music, part
            recordings, and resources.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button
            size="lg"
            className="w-full"
            onClick={handleGoogleLogin}
            disabled={signingIn}
          >
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 24 24"
              data-icon="inline-start"
            >
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
              />
            </svg>
            {signingIn ? 'Redirecting to Google...' : 'Continue with Gmail'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            New members require administrator approval before viewing the
            songbook.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
