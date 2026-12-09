import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, ShieldCheck, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { MEMBER_VOICE_PARTS, PART_LABELS, ROLE_LABELS } from '@/lib/constants';
import { subscribeToPendingUsers } from '@/lib/notifications';
import type { UserProfile, UserRole, VoicePart } from '@/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to load users');
    } else {
      setProfiles((data ?? []) as UserProfile[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          toast.error('Failed to load users');
        } else {
          setProfiles((data ?? []) as UserProfile[]);
        }
        setLoading(false);
      });

    const unsubscribe = subscribeToPendingUsers(() => {}, loadProfiles);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [loadProfiles]);

  const updateUser = async (
    userId: string,
    updates: Partial<Pick<UserProfile, 'role' | 'voice_part'>>
  ) => {
    setUpdatingId(userId);
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId);

    if (error) {
      toast.error('Could not update user: ' + error.message);
    } else {
      toast.success('User updated');
      await loadProfiles();
    }
    setUpdatingId(null);
  };

  const deletePendingUser = async (person: UserProfile) => {
    setUpdatingId(person.id);
    const { error } = await supabase.rpc('delete_pending_user', {
      target_user_id: person.id,
    });

    if (error) {
      toast.error('Could not delete user: ' + error.message);
    } else {
      toast.success('Access request and user data deleted');
      await loadProfiles();
    }
    setUpdatingId(null);
  };

  const pendingUsers = profiles.filter((p) => p.role === 'pending');
  const approvedUsers = profiles.filter((p) => p.role !== 'pending');

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-xs font-medium uppercase tracking-[0.4px] text-muted-foreground">
          Administration
        </span>
        <h1 className="flex items-center gap-2 text-[32px] leading-[36px] font-semibold tracking-[-1.28px] text-foreground">
          <ShieldCheck className="size-6" />
          Admin Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Approve new choir member requests and manage roles and voice parts.
        </p>
      </div>

      {/* Pending Access Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-4" />
            Pending Access Requests
            {pendingUsers.length > 0 && (
              <Badge variant="destructive">{pendingUsers.length}</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Users who signed in with Gmail and are waiting for access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingUsers.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Check />
                </EmptyMedia>
                <EmptyTitle>All caught up</EmptyTitle>
                <EmptyDescription>
                  No pending access requests right now.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col gap-3">
              {pendingUsers.map((person) => (
                <div
                  key={person.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarImage src={person.avatar_url} alt={person.full_name} />
                      <AvatarFallback>
                        {(person.full_name || person.email || 'U').slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {person.full_name || 'Unnamed User'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {person.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      disabled={updatingId === person.id}
                      onClick={() => updateUser(person.id, { role: 'member' })}
                    >
                      <Check data-icon="inline-start" />
                      Approve as Member
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingId === person.id}
                      onClick={() => updateUser(person.id, { role: 'editor' })}
                    >
                      Approve as Editor
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={updatingId === person.id}
                          />
                        }
                      >
                        <Trash2 data-icon="inline-start" />
                        Delete
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete access request for &ldquo;
                            {person.full_name || person.email}&rdquo;?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this access request and
                            remove all user data for {person.email} from the
                            database.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            variant="destructive"
                            onClick={() => deletePendingUser(person)}
                          >
                            Delete User
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Approved Members */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="size-4" />
            Choir Members ({approvedUsers.length})
          </CardTitle>
          <CardDescription>
            Manage member permissions and default voice parts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Voice Part</TableHead>
                <TableHead className="text-right">Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvedUsers.map((person) => {
                const isSelf = person.id === currentUser?.id;
                return (
                  <TableRow key={person.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarImage src={person.avatar_url} alt={person.full_name} />
                          <AvatarFallback>
                            {(person.full_name || person.email || 'U').slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {person.full_name || 'Unnamed User'}
                            {isSelf && (
                              <Badge variant="outline" className="ml-2 text-xs">
                                You
                              </Badge>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {person.email}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={person.role}
                        disabled={isSelf || updatingId === person.id}
                        onValueChange={(value) => {
                          if (value) {
                            updateUser(person.id, { role: value as UserRole });
                          }
                        }}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue>
                            {ROLE_LABELS[person.role]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={person.voice_part ?? 'none'}
                        disabled={updatingId === person.id}
                        onValueChange={(value) => {
                          updateUser(person.id, {
                            voice_part:
                              value === 'none' || !value
                                ? undefined
                                : (value as Exclude<VoicePart, 'main'>),
                          });
                        }}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue>
                            {person.voice_part
                              ? PART_LABELS[person.voice_part]
                              : 'Unassigned'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="none">Unassigned</SelectItem>
                            {MEMBER_VOICE_PARTS.map((part) => (
                              <SelectItem key={part} value={part}>
                                {PART_LABELS[part]}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      {!isSelf && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={updatingId === person.id}
                          onClick={() => updateUser(person.id, { role: 'pending' })}
                        >
                          Revoke
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
