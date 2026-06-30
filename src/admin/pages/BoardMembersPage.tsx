import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

// --- Types ---

interface BoardMember {
  id: string;
  fullName: string;
  title: string;
  position: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

// --- Component ---

export default function BoardMembersPage() {
  const api = useAdminApi();

  const [members, setMembers] = useState<BoardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<BoardMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Reorder / toggle loading
  const [reordering, setReordering] = useState(false);

  // Fetch members
  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<BoardMember[]>('/admin/board-members');
      setMembers(response.data);
    } catch {
      setError('An error occurred while loading board members.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  // Reorder handler — swap displayOrder with adjacent member
  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= members.length) return;

    setReordering(true);
    const current = members[index];
    const adjacent = members[swapIndex];

    // Swap displayOrder values
    const items = [
      { id: current.id, displayOrder: adjacent.displayOrder },
      { id: adjacent.id, displayOrder: current.displayOrder },
    ];

    try {
      await api.patch('/admin/board-members/reorder', { items });
      // Optimistic update — swap in local state
      const updated = [...members];
      const tempOrder = updated[index].displayOrder;
      updated[index] = { ...updated[index], displayOrder: updated[swapIndex].displayOrder };
      updated[swapIndex] = { ...updated[swapIndex], displayOrder: tempOrder };
      // Re-sort by displayOrder
      updated.sort((a, b) => a.displayOrder - b.displayOrder);
      setMembers(updated);
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setReordering(false);
    }
  };

  // Toggle active/inactive
  const handleToggleActive = async (member: BoardMember) => {
    try {
      await api.patch(`/admin/board-members/${member.id}`, {
        isActive: !member.isActive,
      });
      setMembers((prev) =>
        prev.map((m) =>
          m.id === member.id ? { ...m, isActive: !m.isActive } : m,
        ),
      );
      toast.success(
        member.isActive ? 'Member deactivated.' : 'Member activated.',
      );
    } catch {
      // ApiClient already shows toast on error
    }
  };

  // Delete handler
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/board-members/${deleteTarget.id}`);
      toast.success('Member successfully deleted.');
      setDeleteTarget(null);
      void fetchMembers();
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Board Members</h1>
        <Link
          to="/admin/board-members/new"
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
        >
          + New Member
        </Link>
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
            onClick={() => void fetchMembers()}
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
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Full Name</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Position</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 w-8 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-36 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-24 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-24 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-16 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-32 rounded bg-gray-200" /></td>
                </tr>
              ))
            ) : members.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No board members found.
                </td>
              </tr>
            ) : (
              members.map((member, index) => (
                <tr key={member.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">
                    <div className="flex items-center gap-1">
                      <span className="w-6 text-center">{member.displayOrder}</span>
                      <div className="flex flex-col">
                        <button
                          type="button"
                          disabled={index === 0 || reordering}
                          onClick={() => void handleReorder(index, 'up')}
                          className="rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label={`Move ${member.fullName} up`}
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          disabled={index === members.length - 1 || reordering}
                          onClick={() => void handleReorder(index, 'down')}
                          className="rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label={`Move ${member.fullName} down`}
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {member.fullName}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{member.title}</td>
                  <td className="px-4 py-3 text-gray-500">{member.position}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(member)}
                      className="focus:outline-none"
                      aria-label={`${member.fullName} ${member.isActive ? 'deactivate' : 'activate'}`}
                    >
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          member.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/admin/board-members/${member.id}/edit`}
                        className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="rounded-md px-3 py-1 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Member"
        message={
          deleteTarget ? (
            <>
              Are you sure you want to delete member <strong>{deleteTarget.fullName}</strong>? This action cannot be undone.
            </>
          ) : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
