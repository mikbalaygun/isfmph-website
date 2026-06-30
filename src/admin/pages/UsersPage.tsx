import { useCallback, useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAdminApi } from "../hooks/useAdminApi";
import { useAuth } from "../hooks/useAuth";
import { toast } from "../lib/toast";

// --- Types ---

interface UserRole {
  id: string;
  name: string;
}

interface User {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roles: string[];
  createdAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// --- Helpers ---

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// --- Constants ---

const PAGE_LIMIT = 10;
const DEBOUNCE_MS = 400;
const MAX_ACTIVE_USERS = 3;
const FORBIDDEN_ASSIGNABLE_ROLES = new Set(["SUPER_ADMIN"]);

interface NewUserForm {
  fullName: string;
  email: string;
  password: string;
  roleNames: string[];
}

const EMPTY_NEW_USER_FORM: NewUserForm = {
  fullName: "",
  email: "",
  password: "",
  roleNames: ["ADMIN"],
};

// --- Component ---

export default function UsersPage() {
  const api = useAdminApi();
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.roles.includes("SUPER_ADMIN") ?? false;

  // --- User list state ---
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Toggle active dialog ---
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);
  const [toggling, setToggling] = useState(false);

  // --- Role editing dialog ---
  const [roleEditTarget, setRoleEditTarget] = useState<User | null>(null);
  const [availableRoles, setAvailableRoles] = useState<UserRole[]>([]);
  const [selectedRoleNames, setSelectedRoleNames] = useState<string[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesSaving, setRolesSaving] = useState(false);

  // --- User creation dialog ---
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState<NewUserForm>(EMPTY_NEW_USER_FORM);
  const [creating, setCreating] = useState(false);

  // --- Password reset dialog ---
  const [passwordResetTarget, setPasswordResetTarget] = useState<User | null>(null);
  const [resetActorPassword, setResetActorPassword] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  // --- Debounce search ---
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
    }, DEBOUNCE_MS);
  };

  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  // --- Fetch users ---
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(PAGE_LIMIT),
      };
      if (debouncedSearch) params.search = debouncedSearch;

      const response = await api.get<User[]>("/admin/users", params);
      setUsers(response.data);
      setMeta((response.meta as unknown as PaginationMeta) ?? null);
    } catch {
      setError("An error occurred while loading users.");
    } finally {
      setLoading(false);
    }
  }, [api, page, debouncedSearch]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  // --- Toggle active handler ---
  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      await api.patch(`/admin/users/${toggleTarget.id}/disable`);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === toggleTarget.id ? { ...u, isActive: !u.isActive } : u,
        ),
      );
      toast.success(
        toggleTarget.isActive ? "User deactivated." : "User activated.",
      );
      setToggleTarget(null);
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setToggling(false);
    }
  };

  // --- Role editing handlers ---
  const handleOpenRoleDialog = async (user: User) => {
    setRoleEditTarget(user);
    setSelectedRoleNames([...user.roles]);
    setRolesLoading(true);

    try {
      const response = await api.get<UserRole[]>("/admin/roles");
      setAvailableRoles(
        response.data.filter((role) => !FORBIDDEN_ASSIGNABLE_ROLES.has(role.name)),
      );
    } catch {
      // ApiClient already shows toast on error
      setRoleEditTarget(null);
    } finally {
      setRolesLoading(false);
    }
  };

  const handleRoleToggle = (roleName: string) => {
    setSelectedRoleNames((prev) =>
      prev.includes(roleName)
        ? prev.filter((r) => r !== roleName)
        : [...prev, roleName],
    );
  };

  const activeUserCount = users.filter((user) => user.isActive).length;
  const canCreateUser = activeUserCount < MAX_ACTIVE_USERS;

  const loadAssignableRoles = async () => {
    const response = await api.get<UserRole[]>("/admin/roles");
    return response.data.filter(
      (role) => !FORBIDDEN_ASSIGNABLE_ROLES.has(role.name),
    );
  };

  const handleOpenCreateDialog = async () => {
    if (!isSuperAdmin) {
      toast.error("Only SUPER_ADMIN can create users.");
      return;
    }

    if (!canCreateUser) {
      toast.error(`User limit reached. Maximum ${MAX_ACTIVE_USERS} active users are allowed.`);
      return;
    }

    setCreateDialogOpen(true);
    setNewUserForm(EMPTY_NEW_USER_FORM);
    setRolesLoading(true);

    try {
      const roles = await loadAssignableRoles();
      setAvailableRoles(roles);
      setNewUserForm((current) => ({
        ...current,
        roleNames: roles.some((role) => role.name === "ADMIN")
          ? ["ADMIN"]
          : roles[0]
            ? [roles[0].name]
            : [],
      }));
    } catch {
      setCreateDialogOpen(false);
    } finally {
      setRolesLoading(false);
    }
  };

  const handleNewUserRoleToggle = (roleName: string) => {
    setNewUserForm((current) => ({
      ...current,
      roleNames: current.roleNames.includes(roleName)
        ? current.roleNames.filter((name) => name !== roleName)
        : [...current.roleNames, roleName],
    }));
  };

  const handleCreateUser = async () => {
    if (!newUserForm.fullName.trim() || !newUserForm.email.trim()) {
      toast.error("Full name and email are required.");
      return;
    }

    if (newUserForm.password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    if (newUserForm.roleNames.length === 0) {
      toast.error("Select at least one role.");
      return;
    }

    setCreating(true);
    try {
      await api.post<User>("/admin/users", {
        fullName: newUserForm.fullName.trim(),
        email: newUserForm.email.trim(),
        password: newUserForm.password,
        roleNames: newUserForm.roleNames,
      });
      toast.success("User created.");
      setCreateDialogOpen(false);
      setNewUserForm(EMPTY_NEW_USER_FORM);
      void fetchUsers();
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setCreating(false);
    }
  };

  const handleSaveRoles = async () => {
    if (!roleEditTarget) return;
    setRolesSaving(true);
    try {
      await api.patch(`/admin/users/${roleEditTarget.id}/roles`, {
        roleNames: selectedRoleNames,
      });
      // Update local state with new roles
      const updatedRoles = selectedRoleNames.filter((name) =>
        availableRoles.some((r) => r.name === name),
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === roleEditTarget.id ? { ...u, roles: updatedRoles } : u,
        ),
      );
      toast.success("Roles successfully updated.");
      setRoleEditTarget(null);
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setRolesSaving(false);
    }
  };

  const handleCloseRoleDialog = () => {
    setRoleEditTarget(null);
    setAvailableRoles([]);
    setSelectedRoleNames([]);
  };

  const handleOpenPasswordResetDialog = (user: User) => {
    setPasswordResetTarget(user);
    setResetActorPassword("");
    setResetPassword("");
    setResetPasswordConfirm("");
  };

  const handleClosePasswordResetDialog = () => {
    setPasswordResetTarget(null);
    setResetActorPassword("");
    setResetPassword("");
    setResetPasswordConfirm("");
  };

  const handleResetPassword = async () => {
    if (!passwordResetTarget) return;

    if (resetActorPassword.length < 8) {
      toast.error("Your current password is required.");
      return;
    }

    if (resetPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    if (resetPassword !== resetPasswordConfirm) {
      toast.error("Passwords do not match.");
      return;
    }

    setResettingPassword(true);
    try {
      await api.patch(`/admin/users/${passwordResetTarget.id}/password`, {
        currentPassword: resetActorPassword,
        password: resetPassword,
      });
      toast.success("Password reset. Share the new password securely.");
      handleClosePasswordResetDialog();
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="mt-1 text-sm text-gray-500">
            {activeUserCount} / {MAX_ACTIVE_USERS} active users.{" "}
            {isSuperAdmin
              ? "SUPER_ADMIN cannot be assigned from this panel."
              : "Only SUPER_ADMIN can create users, edit roles, and reset passwords."}
          </p>
        </div>
        <button
          type="button"
          disabled={!isSuperAdmin || !canCreateUser}
          onClick={() => void handleOpenCreateDialog()}
          className="inline-flex justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + New User
        </button>
      </div>

      {/* Search */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          placeholder="Search by email or name..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none sm:max-w-xs"
          aria-label="Search by email or name"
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
            onClick={() => void fetchUsers()}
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
              <th className="px-4 py-3">Full Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3">
                    <div className="h-4 w-32 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-40 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-24 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-16 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-24 rounded bg-gray-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-20 rounded bg-gray-200" />
                  </td>
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {user.fullName}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{user.email}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {user.roles.length > 0 ? (
                        user.roles.map((role) => (
                          <span
                            key={role}
                            className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800"
                          >
                            {role}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-400">No roles</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setToggleTarget(user)}
                      className="focus:outline-none"
                      aria-label={`${user.fullName} ${user.isActive ? "deactivate" : "activate"}`}
                    >
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          user.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isSuperAdmin ? (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenRoleDialog(user)}
                          className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
                        >
                          Edit Roles
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPasswordResetDialog(user)}
                          className="rounded-md px-3 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Reset Password
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">View only</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Total {meta.total} users — Page {meta.page} / {meta.totalPages}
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
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Toggle Active Confirm Dialog */}
      <ConfirmDialog
        open={toggleTarget !== null}
        title="Change User Status"
        message={
          toggleTarget ? (
            <>
              Are you sure you want to{" "}
              {toggleTarget.isActive ? "deactivate" : "activate"} user{" "}
              <strong>{toggleTarget.fullName}</strong>?
            </>
          ) : (
            ""
          )
        }
        confirmLabel={toggling ? "Processing..." : "Confirm"}
        cancelLabel="Cancel"
        variant="default"
        onConfirm={() => void handleToggleActive()}
        onCancel={() => setToggleTarget(null)}
      />

      {/* Create User Dialog */}
      {createDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateDialogOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-dialog-title"
        >
          <div className="mx-4 w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <h2
              id="create-user-dialog-title"
              className="text-lg font-semibold text-gray-900"
            >
              New User
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Create up to {MAX_ACTIVE_USERS} active users in total. SUPER_ADMIN
              cannot be assigned here.
            </p>

            <div className="mt-5 space-y-4">
              <LabeledInput
                label="Full Name"
                value={newUserForm.fullName}
                onChange={(value) =>
                  setNewUserForm((current) => ({ ...current, fullName: value }))
                }
              />
              <LabeledInput
                label="Email"
                type="email"
                value={newUserForm.email}
                onChange={(value) =>
                  setNewUserForm((current) => ({ ...current, email: value }))
                }
              />
              <LabeledInput
                label="Temporary Password"
                type="password"
                value={newUserForm.password}
                onChange={(value) =>
                  setNewUserForm((current) => ({ ...current, password: value }))
                }
              />

              <div>
                <p className="text-sm font-medium text-gray-700">Roles</p>
                <div className="mt-2 space-y-2">
                  {rolesLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 2 }, (_, i) => (
                        <div
                          key={i}
                          className="h-6 w-32 animate-pulse rounded bg-gray-200"
                        />
                      ))}
                    </div>
                  ) : availableRoles.length === 0 ? (
                    <p className="text-sm text-gray-500">No assignable roles found.</p>
                  ) : (
                    availableRoles.map((role) => (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          checked={newUserForm.roleNames.includes(role.name)}
                          onChange={() => handleNewUserRoleToggle(role.name)}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{role.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rolesLoading || creating}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleCreateUser()}
              >
                {creating ? "Creating..." : "Create User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Editing Dialog */}
      {roleEditTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseRoleDialog();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-dialog-title"
        >
          <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2
              id="role-dialog-title"
              className="text-lg font-semibold text-gray-900"
            >
              Edit Roles
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {roleEditTarget.fullName} — {roleEditTarget.email}
            </p>

            <div className="mt-4 space-y-2">
              {rolesLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div
                      key={i}
                      className="h-6 w-32 animate-pulse rounded bg-gray-200"
                    />
                  ))}
                </div>
              ) : availableRoles.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No available roles found.
                </p>
              ) : (
                availableRoles.map((role) => (
                  <label
                    key={role.id}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedRoleNames.includes(role.name)}
                      onChange={() => handleRoleToggle(role.name)}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{role.name}</span>
                  </label>
                ))
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
                onClick={handleCloseRoleDialog}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rolesLoading || rolesSaving}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleSaveRoles()}
              >
                {rolesSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Reset Dialog */}
      {passwordResetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClosePasswordResetDialog();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-reset-dialog-title"
        >
          <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2
              id="password-reset-dialog-title"
              className="text-lg font-semibold text-gray-900"
            >
              Reset Password
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {passwordResetTarget.fullName} — {passwordResetTarget.email}
            </p>

            <div className="mt-5 space-y-4">
              <LabeledInput
                label="Your Current Password"
                type="password"
                value={resetActorPassword}
                onChange={setResetActorPassword}
              />
              <LabeledInput
                label="New Temporary Password"
                type="password"
                value={resetPassword}
                onChange={setResetPassword}
              />
              <LabeledInput
                label="Confirm Password"
                type="password"
                value={resetPasswordConfirm}
                onChange={setResetPasswordConfirm}
              />
              <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Resetting a password signs this user out from existing sessions.
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
                onClick={handleClosePasswordResetDialog}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingPassword}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => void handleResetPassword()}
              >
                {resettingPassword ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
      />
    </div>
  );
}
