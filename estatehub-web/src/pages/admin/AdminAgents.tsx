import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { getAgentProperties, listAgents } from '../../api/admin.api';
import type { AdminAgent } from '../../types/admin';
import type { Pagination as PageInfo, Property } from '../../types/property';
import PropertyCard from '../../components/PropertyCard';
import Pagination from '../../components/Pagination';
import Avatar from '../../components/Avatar';
import { getErrorMessage } from '../../utils/errors';

export default function AdminAgents() {
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [page, setPage] = useState(1);
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<Record<string, Property[] | 'loading'>>({});

  useEffect(() => {
    let cancelled = false;
    listAgents({ page, q })
      .then((result) => {
        if (!cancelled) {
          setAgents(result.items);
          setPageInfo(result.pagination);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load agents.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, q]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQ(qInput.trim());
  };

  const toggle = async (agent: AdminAgent) => {
    const id = agent.documentId;
    if (open[id]) {
      setOpen((o) => {
        const copy = { ...o };
        delete copy[id];
        return copy;
      });
      return;
    }
    setOpen((o) => ({ ...o, [id]: 'loading' }));
    try {
      const items = await getAgentProperties(id);
      setOpen((o) => ({ ...o, [id]: items }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the properties.'));
      setOpen((o) => {
        const copy = { ...o };
        delete copy[id];
        return copy;
      });
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Agents</h1>

      <form className="toolbar" onSubmit={handleSearch}>
        <input
          placeholder="Search agent name..."
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          maxLength={100}
        />
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && agents.length === 0 && <div className="card empty">No agents found.</div>}

      <div className="list">
        {agents.map((a) => {
          const props = open[a.documentId];
          return (
            <div className="card" key={a.documentId}>
              <div className="list-head">
                <div className="agent-line">
                  <Avatar name={a.fullName} size={44} />
                  <div>
                    <strong>{a.fullName}</strong>
                    <p className="muted">
                      {a.user ? `${a.user.username} · ${a.user.email}` : 'No linked account'}
                      {a.phone ? ` · ${a.phone}` : ''}
                    </p>
                  </div>
                </div>
                <div className="agent-meta">
                  {a.user?.role && (
                    <span className={`role-pill role-${a.user.role.type}`}>{a.user.role.name}</span>
                  )}
                  <span className="muted">
                    {a.propertyCount} propert{a.propertyCount === 1 ? 'y' : 'ies'}
                  </span>
                  <button type="button" className="btn btn-outline" onClick={() => toggle(a)}>
                    {props ? 'Hide properties' : 'View properties'}
                  </button>
                </div>
              </div>

              {props === 'loading' && <p className="muted">Loading...</p>}
              {Array.isArray(props) &&
                (props.length === 0 ? (
                  <p className="muted">This agent has no properties.</p>
                ) : (
                  <div className="prop-grid">
                    {props.map((p) => (
                      <PropertyCard key={p.documentId} property={p} />
                    ))}
                  </div>
                ))}
            </div>
          );
        })}
      </div>

      {pageInfo && <Pagination page={page} pageCount={pageInfo.pageCount} onChange={setPage} />}
    </div>
  );
}