import { Clock, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

export default function PendingPage() {
  const { profile, logout } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <Clock className="size-6" />
          </div>
          <CardTitle className="text-xl">Access Pending Approval</CardTitle>
          <CardDescription>
            Welcome, {profile?.full_name || profile?.email}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-sm">
            <span className="truncate text-muted-foreground">
              {profile?.email}
            </span>
            <Badge variant="secondary">Pending</Badge>
          </div>

          <Alert>
            <Clock className="size-4" />
            <AlertTitle>Waiting for Admin</AlertTitle>
            <AlertDescription>
              An administrator has been notified of your sign-in and will grant
              you access to the choir songbook shortly. This page will
              automatically open once approved.
            </AlertDescription>
          </Alert>
        </CardContent>

        <CardFooter className="flex justify-between gap-2">
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
          >
            <RefreshCw data-icon="inline-start" />
            Refresh
          </Button>
          <Button variant="ghost" onClick={logout}>
            <LogOut data-icon="inline-start" />
            Sign out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
