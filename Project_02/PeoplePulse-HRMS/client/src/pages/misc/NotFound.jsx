import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Card, EmptyState } from '../../components/ui';

export default function NotFound() {
  return <Card><EmptyState icon={Compass} title="Page not found" text="The page you're looking for doesn't exist or you don't have access to it." action={<Link to="/dashboard" className="btn-primary">Back to dashboard</Link>} /></Card>;
}
