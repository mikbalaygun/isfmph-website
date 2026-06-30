import { useCallback, useEffect, useState } from 'react';

import { useAdminApi } from '../hooks/useAdminApi';

// --- Types ---

interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  actorUserId: string | null;
  payloadJson: Record<string, unknown> | null;
  createdAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

// --- Constants ---

const PAGE_LIMIT = 20;

const ENTITY_OPTIONS = [
  'User',
  'NewsArticle',
  'BoardMember',
  'ScientificProject',
  'MedicalGuideline',
  'MembershipApplication',
  'UploadedFile',
] as const;

const ACTION_BADGE_COLORS: Record<string, string> = {
  CREATED: 'bg-green-100 text-green-800',
  UPDATED: 'bg-blue-100 text-blue-800',
  DELETED: 'bg-red-100 text-red-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-orange-100 text-orange-800',
};

// --- Helpers ---

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getActionBadgeColor(action: string): string {
  for (const [keyword, color] of Object.entries(ACTION_BADGE_COLORS)) {
    if (action.includes(keyword)) return color;
  }
  return 'bg-gray-100 text-gray-800';
}

function truncateId(id: string | null): string {
  if (!id) return '—';
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// --- Component ---

export default function AuditLogsPage() {
  const api = useAdminApi();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail modal
  const [detailTarget, setDetailTarget] = useState<AuditLog | null>(null);

  // Fetch logs
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(PAGE_LIMIT),
      };
      if (actionFilter.trim()) params.action = actionFilter.trim();
      if (entityFilter) params.entity = entityFilter;
      if (actorFilter.trim()) params.actorUserId = actorFilter.trim();

      const response = await api.get<AuditLog[]>('/admin/audit-logs', params);
      setLogs(response.data);
      setMeta((response.meta as unknown as PaginationMeta) ?? null);
    } catch {
      setError('An error occurred while loading audit logs.');
    } finally {
      setLoading(false);
    }
  }, [api, page, actionFilter, entityFilter, actorFilter]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleActionFilterChange = (value: string) => {
    setActionFilter(value);
    setPage(1);
  };

  const handleEntityFilterChange = (value: string) => {
    setEntityFilter(value);
    setPage(1);
  };

  const handleActorFilterChange = (value: string) => {
    setActorFilter(value);
    setPage(1);
  };

  const totalPages = meta ? Math.ceil(meta.total / PAGE_LIMIT) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          placeholder="Action filter (e.g. NEWS_CREATED)"
          value={actionFilter}
          onChange={(e) => handleActionFilterChange(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none sm:max-w-xs"
          aria-label="Action filter"
        />
        <select
          value={entityFilter}
          onChange={(e) => handleEntityFilterChange(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
          aria-label="Entity filter"
        >
          <option value="">All Entities</option>
          {ENTITY_OPTIONS.map((entity) => (
            <option key={entity} value={entity}>
              {entity}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="User ID (UUID)"
          value={actorFilter}
          onChange={(e) => handleActorFilterChange(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none sm:max-w-xs"
          aria-label="User ID filter"
        />
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchLogs()}
            className="ml-4 rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-medium uppercase text-gray-500">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Entity ID</th>
              <th className="px-4 py-3">User ID</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 w-28 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-24 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-28 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-12 rounded bg-gray-200" /></td>
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No audit logs found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${getActionBadgeColor(log.action)}`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{log.entity}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {truncateId(log.entityId)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {truncateId(log.actorUserId)}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {log.payloadJson ? (
                      <button
                        type="button"
                        onClick={() => setDetailTarget(log)}
                        className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
                      >
                        View
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Total {meta.total} records - Page {page} / {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailTarget(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-dialog-title"
        >
          <div className="mx-4 w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="detail-dialog-title" className="text-lg font-semibold text-gray-900">
                Log Detail
              </h2>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 space-y-2 text-sm text-gray-600">
              <p><span className="font-medium text-gray-900">Action:</span> {detailTarget.action}</p>
              <p><span className="font-medium text-gray-900">Entity:</span> {detailTarget.entity}</p>
              <p><span className="font-medium text-gray-900">Entity ID:</span> {detailTarget.entityId ?? '—'}</p>
              <p><span className="font-medium text-gray-900">User ID:</span> {detailTarget.actorUserId ?? '—'}</p>
              <p><span className="font-medium text-gray-900">Date:</span> {formatDate(detailTarget.createdAt)}</p>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-gray-900">Payload (JSON):</p>
              <pre className="max-h-96 overflow-auto rounded-md bg-gray-50 p-4 text-xs text-gray-700">
                {JSON.stringify(detailTarget.payloadJson, null, 2)}
              </pre>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
