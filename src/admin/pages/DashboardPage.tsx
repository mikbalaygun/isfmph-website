import { useCallback, useEffect, useState } from 'react';

import { useAdminApi } from '../hooks/useAdminApi';

// --- Types ---

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

interface DashboardStats {
  totalUsers: number;
  pendingApplications: number;
  totalNews: number;
  totalProjects: number;
  recentAuditLogs: AuditLog[];
  recentApplications: MembershipApplication[];
}

// --- Stat Card ---

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
}

function StatCard({ label, value, icon, gradient }: StatCardProps) {
  return (
    <div
      className={`rounded-xl ${gradient} p-6 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-md`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white/80">{label}</p>
          <p className="mt-1 text-3xl font-bold text-white">{value}</p>
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
          {icon}
        </span>
      </div>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl bg-slate-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-4 w-24 rounded bg-slate-300" />
          <div className="mt-2 h-8 w-16 rounded bg-slate-300" />
        </div>
        <div className="h-12 w-12 rounded-xl bg-slate-300" />
      </div>
    </div>
  );
}

// --- Status Badge ---

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
};

function truncateEntityId(entityId: string | null): string {
  if (!entityId) {
    return '—';
  }

  return entityId.length > 8 ? `${entityId.slice(0, 8)}…` : entityId;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700'}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

// --- Table Skeleton ---

function TableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-5 rounded bg-slate-200" />
      ))}
    </div>
  );
}

// --- Helpers ---

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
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

// --- Stat Icons ---

const UsersIcon = (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
  </svg>
);

const ApplicationsIcon = (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 012.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
  </svg>
);

const NewsIcon = (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25H5.625a2.25 2.25 0 01-2.25-2.25V8.625c0-.621.504-1.125 1.125-1.125H7.5" />
  </svg>
);

const ProjectsIcon = (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
  </svg>
);

// --- Main Component ---

export default function DashboardPage() {
  const api = useAdminApi();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<DashboardStats>('/admin/dashboard/stats');
      setStats(response.data);
    } catch {
      setError('An error occurred while loading dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchStats()}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : stats ? (
          <>
            <StatCard
              label="Total Users"
              value={stats.totalUsers}
              icon={UsersIcon}
              gradient="bg-gradient-to-br from-blue-500 to-blue-600"
            />
            <StatCard
              label="Pending Applications"
              value={stats.pendingApplications}
              icon={ApplicationsIcon}
              gradient="bg-gradient-to-br from-amber-500 to-amber-600"
            />
            <StatCard
              label="Total News"
              value={stats.totalNews}
              icon={NewsIcon}
              gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
            />
            <StatCard
              label="Total Projects"
              value={stats.totalProjects}
              icon={ProjectsIcon}
              gradient="bg-gradient-to-br from-blue-500 to-blue-600"
            />
          </>
        ) : null}
      </div>

      {/* Bottom Grid: Audit Logs + Recent Applications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Audit Logs */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <span className="inline-block h-5 w-1 rounded-full bg-blue-500" />
            Recent Audit Logs
          </h2>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : stats && stats.recentAuditLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Action</th>
                    <th className="pb-3 pr-4">Entity</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentAuditLogs.map((log) => (
                    <tr key={log.id} className="transition-colors hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {log.action}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {log.entityType}
                        <span className="ml-1 text-xs text-slate-400">
                          {truncateEntityId(log.entityId)}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">
                        {formatDate(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No audit logs yet.</p>
          )}
        </div>

        {/* Recent Membership Applications */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <span className="inline-block h-5 w-1 rounded-full bg-amber-500" />
            Recent Membership Applications
          </h2>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : stats && stats.recentApplications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Full Name</th>
                    <th className="pb-3 pr-4">Email</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentApplications.map((app) => (
                    <tr key={app.id} className="transition-colors hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {app.fullName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{app.email}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-3 text-slate-500">
                        {formatDate(app.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No membership applications yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
