import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

interface Props {
  allowed: string[]; // role types, e.g. ['agent']
}

export default function RoleRoute({ allowed }: Props) {
  const { user } = useAuth();
  const type = user?.role?.type;

  if (!type || !allowed.includes(type)) {
    return <Navigate to="/properties" replace />;
  }
  return <Outlet />;
}