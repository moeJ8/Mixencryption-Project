import { useState } from 'react';
import Alert from '../components/common/Alert';
import Card from '../components/common/Card';
import TypeToConfirmModal from '../components/common/TypeToConfirmModal';
import Spinner from '../components/common/Spinner';
import AdminEditUserModal from '../components/admin/AdminEditUserModal';
import AdminUserDirectory from '../components/admin/AdminUserDirectory';
import PageHeader from '../components/shared/PageHeader';
import AuditLogTable from '../components/shared/AuditLogTable';
import { useAuth } from '../context/AuthContext';
import { useServerPagination } from '../hooks/useServerPagination';
import { deleteAdminUser, fetchAdminAudit, fetchAdminUsers } from '../services/adminService';
import { toastError, toastSuccess } from '../theme/toast';

export default function AdminPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const users = useServerPagination(fetchAdminUsers);
  const audit = useServerPagination(fetchAdminAudit);

  const [editUser, setEditUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(false);

  function refreshTables() {
    users.invalidate();
    users.goToPage(users.page);
    audit.invalidate();
  }

  function handleUserSaved(updated) {
    refreshTables();
    if (updated?.id === currentUser?.id) {
      refreshUser();
    }
  }

  function openEdit(user) {
    setActionError('');
    setEditUser(user);
  }

  function openDelete(user) {
    setActionError('');
    setDeleteUser(user);
  }

  async function handleConfirmDelete() {
    if (!deleteUser?.id) return;

    setDeleting(true);
    setActionError('');
    try {
      await deleteAdminUser(deleteUser.id);
      toastSuccess('User deleted.');
      setDeleteUser(null);
      refreshTables();
    } catch (err) {
      const message = err.response?.data?.message || 'Could not delete user.';
      setActionError(message);
      toastError(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Dashboard"
        description="Admin only: user directory and audit feed. Includes auth, key registration, encrypt-on-save, and client-reported decrypt and tamper events. No password hashes, wrapped keys, file names, or plaintext."
      />
      <div className="grid gap-6">
        <Card title="Users">
          {actionError ? (
            <Alert variant="failure" className="mb-3">
              {actionError}
            </Alert>
          ) : null}
          {users.loading && users.items.length === 0 ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : users.error ? (
            <Alert variant="failure" className="my-6 text-center">
              {users.error}
            </Alert>
          ) : (
            <AdminUserDirectory
              items={users.items}
              currentUserId={currentUser?.id}
              switching={users.switching}
              page={users.page}
              totalPages={users.totalPages}
              onPageChange={users.goToPage}
              onPrefetchPage={users.prefetchPage}
              prefetchingPages={users.prefetchingPages}
              onEdit={openEdit}
              onDelete={openDelete}
            />
          )}
        </Card>
        <Card title="Audit log">
          <AuditLogTable
            items={audit.items}
            loading={audit.loading && audit.items.length === 0}
            error={audit.error}
            showUser
            emptyMessage="No audit events yet."
            page={audit.page}
            totalPages={audit.totalPages}
            onPageChange={audit.goToPage}
            onPrefetchPage={audit.prefetchPage}
            prefetchingPages={audit.prefetchingPages}
            switching={audit.switching}
          />
        </Card>
      </div>

      <AdminEditUserModal
        open={Boolean(editUser)}
        user={editUser}
        onClose={() => setEditUser(null)}
        onSaved={handleUserSaved}
      />

      <TypeToConfirmModal
        open={Boolean(deleteUser)}
        onClose={() => !deleting && setDeleteUser(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={deleteUser ? `Delete @${deleteUser.username}?` : 'Delete user?'}
        confirmPhrase={deleteUser ? `delete ${deleteUser.username}` : 'delete user'}
        confirmLabel="Delete user"
      >
        <p>
          This permanently deletes{' '}
          <span className="font-semibold">{deleteUser ? `@${deleteUser.username}` : 'this user'}</span>
          . Their account is removed from the system. This cannot be undone. Audit history may still
          reference this user id.
        </p>
      </TypeToConfirmModal>
    </>
  );
}