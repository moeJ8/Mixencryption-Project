import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import Button from '../common/Button';
import Pagination from '../common/Pagination';
import {
  DataTable,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '../common/Table';
import { getUserAvatarUrl } from '../../utils/userAvatar';

function VerifiedBadge({ verified }) {
  return verified ? (
    <span className="text-muted-foreground">Yes</span>
  ) : (
    <span className="text-danger-foreground">No</span>
  );
}

function UserActions({ user, isSelf, onEdit, onDelete }) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        type="button"
        variant="chrome"
        size="iconSm"
        aria-label={`Edit ${user.username}`}
        onClick={() => onEdit(user)}
      >
        <Pencil className="size-3.5" aria-hidden />
      </Button>
      <Button
        type="button"
        variant="chrome"
        size="iconSm"
        aria-label={`Delete ${user.username}`}
        disabled={isSelf}
        title={isSelf ? 'You cannot delete your own account' : undefined}
        onClick={() => onDelete(user)}
        className="hover:border-danger/50 hover:text-danger-foreground"
      >
        <Trash2 className="size-3.5" aria-hidden />
      </Button>
    </div>
  );
}

function UserAvatarName({ user }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <img
        src={getUserAvatarUrl(user)}
        alt=""
        className="size-8 shrink-0 rounded-full border border-border object-cover"
        width={32}
        height={32}
        referrerPolicy="no-referrer"
      />
      <span className="truncate font-medium text-foreground">{user.name}</span>
    </div>
  );
}

/**
 * @param {object} props
 * @param {object[]} props.items
 * @param {string | undefined} props.currentUserId
 * @param {boolean} props.switching
 * @param {number} props.page
 * @param {number} props.totalPages
 * @param {(page: number) => void} props.onPageChange
 * @param {(page: number) => void} [props.onPrefetchPage]
 * @param {Set<number> | number[]} [props.prefetchingPages]
 * @param {(user: object) => void} props.onEdit
 * @param {(user: object) => void} props.onDelete
 */
export default function AdminUserDirectory({
  items,
  currentUserId,
  switching,
  page,
  totalPages,
  onPageChange,
  onPrefetchPage,
  prefetchingPages,
  onEdit,
  onDelete,
}) {
  const pagination = (
    <Pagination
      page={page}
      totalPages={totalPages}
      onPageChange={onPageChange}
      onPrefetchPage={onPrefetchPage}
      prefetchingPages={prefetchingPages}
    />
  );

  return (
    <>
      <div className="hidden md:block">
        <DataTable
          minWidth="32rem"
          maxBodyHeight="20rem"
          scrollAriaLabel="User directory"
          bodyBusy={switching}
          footer={pagination}
        >
          <TableHeader sticky>
            <TableRow className="hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Verified</TableHead>
              <TableHead align="right" className="w-[1%] whitespace-nowrap">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableEmpty colSpan={6}>No users yet.</TableEmpty>
            ) : (
              items.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <UserAvatarName user={user} />
                    </TableCell>
                    <TableCell tone="mono">
                      <Link
                        to={`/profile/${user.id}`}
                        className="text-link hover:text-link-hover hover:underline"
                      >
                        @{user.username}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-48 truncate" title={user.email}>
                      {user.email}
                    </TableCell>
                    <TableCell className="capitalize">{user.role}</TableCell>
                    <TableCell>
                      <VerifiedBadge verified={user.isEmailVerified} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <UserActions
                          user={user}
                          isSelf={isSelf}
                          onEdit={onEdit}
                          onDelete={onDelete}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </DataTable>
      </div>

      <div
        className={
          switching
            ? 'opacity-50 transition-opacity duration-150 md:hidden'
            : 'md:hidden'
        }
        aria-busy={switching}
      >
        {items.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">No users yet.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <li
                  key={user.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <UserAvatarName user={user} />
                    <UserActions
                      user={user}
                      isSelf={isSelf}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </div>
                  <dl className="mt-3 grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-2 text-xs">
                    <dt className="text-subtle-foreground">Username</dt>
                    <dd className="min-w-0 font-mono text-[11px]">
                      <Link
                        to={`/profile/${user.id}`}
                        className="text-link hover:text-link-hover hover:underline"
                      >
                        @{user.username}
                      </Link>
                    </dd>
                    <dt className="text-subtle-foreground">Email</dt>
                    <dd className="min-w-0 break-all text-muted-foreground">{user.email}</dd>
                    <dt className="text-subtle-foreground">Role</dt>
                    <dd className="capitalize text-foreground">{user.role}</dd>
                    <dt className="text-subtle-foreground">Verified</dt>
                    <dd>
                      <VerifiedBadge verified={user.isEmailVerified} />
                    </dd>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-3 border-t border-border pt-3">{pagination}</div>
      </div>
    </>
  );
}