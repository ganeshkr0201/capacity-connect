import { Link } from 'react-router';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function TraineeDashboardPage() {
  useDocumentTitle('Trainee Workspace');
  const { user } = useAuth();
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email;

  return (
    <AppShell
      title={`Welcome, ${fullName}`}
      subtitle="Your trainee learning workspace."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Name</span>
              <span className="font-medium text-ink">{fullName}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Email</span>
              <span className="font-medium text-ink">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Role</span>
              <Badge variant="primary">{user?.role}</Badge>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Status</span>
              <Badge variant={user?.status}>{user?.status}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Courses &amp; Learning</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-secondary">
              Browse published courses, enroll in one click, and stream video lessons with local
              chunk caching.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={ROUTES.TRAINEE_COURSES}>
                <Button variant="primary" size="sm">
                  Browse Course Catalog
                </Button>
              </Link>
              <Link to={ROUTES.TRAINEE_COMPETENCIES}>
                <Button variant="secondary" size="sm">
                  View Skill Gaps
                </Button>
              </Link>
              <Link to={ROUTES.PROFILE}>
                <Button variant="ghost" size="sm">
                  Edit Profile
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
export default TraineeDashboardPage;
