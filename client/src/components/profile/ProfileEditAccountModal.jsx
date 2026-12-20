import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button';
import FieldGroup from '../common/FieldGroup';
import FormError from '../common/FormError';
import Modal from '../common/Modal';
import { useCryptoSession } from '../../context/CryptoSessionContext';
import { changeAccountPassword, setAccountPassword, updateMyProfile } from '../../services/profileService';
import { rewrapKeysAfterPasswordChange } from '../../utils/crypto/keyCeremony';
import { mapAuthFieldErrors } from '../../utils/formFieldErrors';
import { PASSWORD_HINT, validatePassword } from '../../utils/passwordPolicy';
import { toastError, toastSuccess } from '../../theme/toast';

export default function ProfileEditAccountModal({ open, user, onClose, onSaved }) {
  const { clearSession, unlockWithPassword } = useCryptoSession();
  const [form, setForm] = useState({ name: '', username: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setForm({
      name: user.name || '',
      username: user.username || '',
      email: user.email || '',
    });
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setFieldErrors({});
    setPasswordErrors({});
    setError('');
    setPasswordError('');
  }, [open, user]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setError('');
  }

  function updatePasswordField(key, value) {
    setPasswordForm((prev) => ({ ...prev, [key]: value }));
    setPasswordErrors((prev) => ({ ...prev, [key]: undefined }));
    setPasswordError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      const data = await updateMyProfile(form);
      toastSuccess(data.message || 'Profile updated.');
      onSaved?.(data.user);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message;
      const { formError, fieldErrors: mapped } = mapAuthFieldErrors(msg);
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped);
      }
      const display = formError || msg || 'Could not save profile.';
      setError(display);
      toastError(display);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordErrors({});

    const { currentPassword, newPassword, confirmPassword } = passwordForm;
    const policy = validatePassword(newPassword);
    if (!policy.ok) {
      setPasswordErrors({ newPassword: policy.message });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }

    setChangingPassword(true);
    try {
      await changeAccountPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (user?.hasCryptoKeys) {
        try {
          await rewrapKeysAfterPasswordChange(currentPassword, newPassword);
        } catch {
          setPasswordError(
            'Login password was updated but encryption keys could not be re-wrapped. Sign in again and contact support if Vault will not unlock.',
          );
          toastError('Password updated; key re-wrap failed.');
          clearSession();
          onSaved?.();
          return;
        }
      }

      clearSession();
      await unlockWithPassword(newPassword);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toastSuccess('Password updated.');
      onSaved?.();
    } catch (err) {
      const msg = err.response?.data?.message;
      const { formError, fieldErrors: mapped } = mapAuthFieldErrors(msg);
      if (mapped.currentPassword) {
        setPasswordErrors({ currentPassword: mapped.currentPassword });
      } else if (mapped.newPassword) {
        setPasswordErrors({ newPassword: mapped.newPassword });
      } else if (Object.keys(mapped).length > 0) {
        setPasswordErrors(mapped);
      }
      const display = formError || msg || 'Could not change password.';
      setPasswordError(display);
      toastError(display);
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSetFirstPassword(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordErrors({});

    const { newPassword, confirmPassword } = passwordForm;
    const policy = validatePassword(newPassword);
    if (!policy.ok) {
      setPasswordErrors({ newPassword: policy.message });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }

    setChangingPassword(true);
    try {
      await setAccountPassword({ password: newPassword, confirmPassword });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toastSuccess('Account password saved.');
      onSaved?.();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not save password.';
      setPasswordError(msg);
      toastError(msg);
    } finally {
      setChangingPassword(false);
    }
  }

  const hasPassword = Boolean(user?.hasAccountPassword);
  const formBusy = saving || changingPassword;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit account"
      description="Update your profile. Role is managed by an admin."
      footer={
        <div className="modal-footer-actions">
          <Button type="button" variant="secondary" onClick={onClose} disabled={formBusy}>
            Cancel
          </Button>
          <Button type="submit" form="profile-edit-account-form" loading={saving} disabled={changingPassword}>
            Save profile
          </Button>
        </div>
      }
    >
      <form id="profile-edit-account-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormError message={error} />
        <FieldGroup
          id="profile-edit-name"
          label="Full name"
          required
          value={form.name}
          error={fieldErrors.name}
          onChange={(event) => updateField('name', event.target.value)}
        />
        <FieldGroup
          id="profile-edit-username"
          label="Username"
          required
          value={form.username}
          error={fieldErrors.username}
          onChange={(event) => updateField('username', event.target.value.toLowerCase())}
          helperText="Letters, numbers, dots, underscores, hyphens. 4 to 32 characters."
        />
        <FieldGroup
          id="profile-edit-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          error={fieldErrors.email}
          onChange={(event) => updateField('email', event.target.value)}
          helperText="Changing email requires verification again."
        />
      </form>

      <div className="mt-6 space-y-4 border-t border-border pt-6">
        <p className="text-sm font-medium text-foreground">Password</p>
        <p className="text-xs text-subtle-foreground">{PASSWORD_HINT}</p>
        <FormError message={passwordError} />

        {hasPassword ? (
          <form className="space-y-3" onSubmit={handleChangePassword} noValidate>
            <FieldGroup
              id="profile-current-password"
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              value={passwordForm.currentPassword}
              error={passwordErrors.currentPassword}
              onChange={(event) => updatePasswordField('currentPassword', event.target.value)}
            />
            <p className="-mt-1 text-sm">
              <Link
                to="/forgot-password"
                className="text-link hover:text-link-hover"
                onClick={onClose}
              >
                Forgot password?
              </Link>
            </p>
            <FieldGroup
              id="profile-new-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.newPassword}
              error={passwordErrors.newPassword}
              onChange={(event) => updatePasswordField('newPassword', event.target.value)}
            />
            <FieldGroup
              id="profile-confirm-password"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.confirmPassword}
              error={passwordErrors.confirmPassword}
              onChange={(event) => updatePasswordField('confirmPassword', event.target.value)}
            />
            <Button type="submit" variant="secondary" loading={changingPassword} disabled={saving}>
              Change password
            </Button>
          </form>
        ) : (
          <form className="space-y-3" onSubmit={handleSetFirstPassword} noValidate>
            <p className="text-sm text-muted-foreground">
              Set a password for this account. It unlocks your RSA keys in Workspace and Vault.
            </p>
            <FieldGroup
              id="profile-set-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.newPassword}
              error={passwordErrors.newPassword}
              onChange={(event) => updatePasswordField('newPassword', event.target.value)}
            />
            <FieldGroup
              id="profile-set-confirm-password"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.confirmPassword}
              error={passwordErrors.confirmPassword}
              onChange={(event) => updatePasswordField('confirmPassword', event.target.value)}
            />
            <Button type="submit" variant="secondary" loading={changingPassword} disabled={saving}>
              Set password
            </Button>
          </form>
        )}
      </div>
    </Modal>
  );
}