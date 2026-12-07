import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../../api/admin.api';
import type { AdminStats } from '../../types/admin';
import { getErrorMessage } from '../../utils/errors';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err, 'Could not load the numbers.')));
  }, []);

  const cards = stats
    ? [
        { label: 'Customers', value: stats.customers, to: '/admin/users' },
        { label: 'Agents', value: stats.agents, to: '/admin/agents' },
        { label: 'Properties', value: stats.properties, to: '/admin/agents' },
        { label: 'Pending applications', value: stats.pendingApplications, to: '/admin/applications' },
        { label: 'New inquiries', value: stats.newInquiries },
        { label: 'Pending visits', value: stats.pendingAppointments },
      ]
    : [];

  return (
    <div className="container">
      <h1 className="page-title">Admin dashboard</h1>
      <p className="muted">Manage users, agents and agent applications.</p>

      {error && <p className="error">{error}</p>}
      {!stats && !error && <p className="muted">Loading...</p>}

      <div className="stat-grid">
        {cards.map((c) => {
          const body = (
            <>
              <span className="stat-value">{c.value}</span>
              <span className="stat-label">{c.label}</span>
            </>
          );
          return c.to ? (
            <Link key={c.label} to={c.to} className="card stat-card">
              {body}
            </Link>
          ) : (
            <div key={c.label} className="card stat-card">
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}