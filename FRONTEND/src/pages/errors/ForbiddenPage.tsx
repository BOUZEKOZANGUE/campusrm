import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

export function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-4xl font-bold text-gray-900">403</h1>
      <p className="text-sm text-gray-500">You don't have permission to access this page.</p>
      <Link to="/">
        <Button>Go home</Button>
      </Link>
    </div>
  );
}
