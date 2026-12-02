import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

interface ProtectedRouteProps {
    allowedRoles: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
    const { user, profile, loading } = useAuth();

    if (loading) {
        return (
            <div className="mx-auto flex h-screen max-w-md flex-col justify-center gap-4 p-6">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
            </div>
        );
    }

    // 1. Not logged in -> Login page
    if (!user || !profile) {
        return <Navigate to="/login" replace />;
    }

    // 2. Logged in, still pending -> Lock to /pending
    if (profile.role === 'pending' && !allowedRoles.includes('pending')) {
        return <Navigate to="/pending" replace />;
    }

    // 3. Approved user visiting /pending -> Redirect to songbook
    if (profile.role !== 'pending' && allowedRoles.length === 1 && allowedRoles[0] === 'pending') {
        return <Navigate to="/" replace />;
    }

    // 4. Insufficient role (e.g., member visiting /admin) -> Redirect to songbook
    if (!allowedRoles.includes(profile.role)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}