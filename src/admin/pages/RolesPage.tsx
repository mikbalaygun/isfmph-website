import { useCallback, useEffect, useState } from 'react';

import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

// --- Types ---

interface Role {
  id: string;
  name: string;
  createdAt: string;
}

// --- Helpers ---

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// --- Component ---

export default function RolesPage() {
  const api = useAdminApi();

  // --- Role list state ---
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Create form state ---
  const [showForm, setShowForm] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // --- Fetch roles ---
  const fetchRoles = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<Role[]>('/admin/roles');
      setRoles(response.data);
    } catch {
      setError('An error occurred while loading roles.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchRoles();
  }, [fetchRoles]);

  // --- Validation ---
  function validateRoleName(value: string): string | null {
    const trimmed = value.trim();
    if (!trimmed) return 'Role name is required.';
    return null;
  }

  // --- Create handler ---
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateRoleName(roleName);
    if (validationError) {
      setNameError(validationError);
      return;
    }

    setCreating(true);
    setNameError(null);

    try {
      await api.post('/admin/roles', { name: roleName.trim() });
      toast.success('Role successfully created.');
      setRoleName('');
      setShowForm(false);
      void fetchRoles();
    } catch {
      // ApiClient already shows toast on error (e.g. 409 conflict)
    } finally {
      setCreating(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setRoleName('');
    setNameError(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
          <p className="mt-1 text-sm text-gray-500">
            Only accessible to SUPER_ADMIN.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
          >
            New Role
          </button>
        )}
      </div>

      {/* Inline Create Form */}
      {showForm && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
        >
          <h2 className="mb-3 text-sm font-semibold text-gray-700">
            Create New Role
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <label htmlFor="role-name" className="sr-only">
                Role Name
              </label>
              <input
                id="role-name"
                type="text"
                placeholder="Enter role name..."
                value={roleName}
                onChange={(e) => {
                  setRoleName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm placeholder-gray-400 focus:ring-1 focus:outline-none ${
                  nameError
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                }`}
                aria-label="Role name"
                aria-invalid={nameError ? 'true' : 'false'}
                aria-describedby={nameError ? 'role-name-error' : undefined}
                autoFocus
              />
              {nameError && (
                <p
                  id="role-name-error"
                  className="mt-1 text-xs text-red-600"
                  role="alert"
                >
                  {nameError}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={creating}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchRoles()}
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
              <th className="px-4 py-3">Role Name</th>
              <th className="px-4 py-3">Created Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 4 }, (_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3">
                    <div className="h-4 w-32 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-24 rounded bg-gray-200" />
                  </td>
                </tr>
              ))
            ) : roles.length === 0 ? (
              <tr>
                <td
                  colSpan={2}
                  className="px-4 py-8 text-center text-gray-500"
                >
                  No roles defined yet.
                </td>
              </tr>
            ) : (
              roles.map((role) => (
                <tr key={role.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                      {role.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatDate(role.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
