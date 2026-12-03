import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Music, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/constants';
import {
  fetchPendingUsers,
  subscribeToPendingUsers,
} from '@/lib/notifications';
import type { UserProfile } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Navbar() {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;

    const loadPending = async () => {
      const users = await fetchPendingUsers();
      setPendingUsers(users);
    };

    loadPending();

    const unsubscribe = subscribeToPendingUsers(
      (newUser) => {
        toast.info(`New access request from ${newUser.full_name || newUser.email}`, {
          description: 'Review and approve in the Admin Dashboard.',
          action: {
            label: 'Review',
            onClick: () => navigate('/admin'),
          },
        });
      },
      loadPending
    );

    return unsubscribe;
  }, [isAdmin, navigate]);

  const initials = (profile?.full_name || profile?.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Music className="size-4" />
            </div>
            <span className="hidden sm:inline">AYC Choir Songbook</span>
            <span className="sm:hidden">Songbook</span>
          </Link>

          <nav className="flex items-center gap-1">
            <Button
              variant={location.pathname === '/' ? 'secondary' : 'ghost'}
              size="sm"
              nativeButton={false}
              render={<Link to="/" />}
            >
              Songs
            </Button>
            {isAdmin && (
              <Button
                variant={location.pathname === '/admin' ? 'secondary' : 'ghost'}
                size="sm"
                nativeButton={false}
                render={<Link to="/admin" />}
              >
                <ShieldCheck data-icon="inline-start" />
                Admin
                {pendingUsers.length > 0 && (
                  <Badge variant="destructive" className="ml-1 px-1.5 py-0 text-xs">
                    {pendingUsers.length}
                  </Badge>
                )}
              </Button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative"
                    aria-label="Pending access notifications"
                  />
                }
              >
                <Bell />
                {pendingUsers.length > 0 && (
                  <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                    {pendingUsers.length > 9 ? '9+' : pendingUsers.length}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Access Requests</span>
                    <Badge variant="secondary">{pendingUsers.length}</Badge>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {pendingUsers.length === 0 ? (
                  <div className="px-2 py-4 text-center text-xs text-muted-foreground">
                    No pending requests
                  </div>
                ) : (
                  <DropdownMenuGroup>
                    {pendingUsers.slice(0, 5).map((u) => (
                      <DropdownMenuItem
                        key={u.id}
                        onClick={() => navigate('/admin')}
                        className="flex flex-col items-start gap-0.5"
                      >
                        <span className="font-medium">
                          {u.full_name || 'Unnamed User'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {u.email}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/admin')}>
                  Open Admin Dashboard
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="sm" className="gap-2 px-2" />
              }
            >
              <Avatar className="size-7">
                <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-32 truncate text-sm md:inline">
                {profile?.full_name || profile?.email}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-1">
                  <span className="truncate font-medium">
                    {profile?.full_name || 'Choir Member'}
                  </span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {profile?.email}
                  </span>
                  {profile && (
                    <Badge variant="outline" className="mt-1 w-fit">
                      {ROLE_LABELS[profile.role]}
                    </Badge>
                  )}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate('/admin')}>
                    <ShieldCheck />
                    Admin Dashboard
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={logout}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
