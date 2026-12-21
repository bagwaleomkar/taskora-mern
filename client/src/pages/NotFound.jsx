import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-code tabular-nums">404</div>
      <h1 className="not-found-title">Page not found</h1>
      <p className="not-found-desc">
        The page you are looking for doesn&rsquo;t exist or may have been moved.
        Head back to your Taskora dashboard or view your saved tasks.
      </p>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary">
          <LayoutDashboard size={16} aria-hidden="true" />
          Go to Dashboard
        </Link>
        <Link to="/tasks" className="btn btn-secondary">
          <ArrowLeft size={16} aria-hidden="true" />
          View All Tasks
        </Link>
      </div>
    </div>
  );
}
