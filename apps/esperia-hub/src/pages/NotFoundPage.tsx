import { Link } from 'react-router';
import { EmptyState } from '@esperia/shared-ux';
import { Button } from '@esperia/shared-ux/components/ui/button';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you are looking for does not exist."
      action={
        <Button asChild variant="outline">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      }
    />
  );
}
