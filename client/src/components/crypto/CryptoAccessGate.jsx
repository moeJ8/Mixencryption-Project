import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../common/Alert';
import Button from '../common/Button';
import Card from '../common/Card';
import FieldGroup from '../common/FieldGroup';
import Spinner from '../common/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useCryptoSession } from '../../context/CryptoSessionContext';
import { setAccountPassword } from '../../services/profileService';
import { PASSWORD_HINT, validatePassword } from '../../utils/passwordPolicy';
import { toastError, toastSuccess } from '../../theme/toast';

export default function CryptoAccessGate({ children }) {
  const { user, refreshUser } = useAuth();
  const { isLocalCryptoReady, initializing, error, unlockWithPassword } = useCryptoSession();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [setupError, setSetupError] = useState('');

  if (!user) {
    return null;
  }

  if (!user.isEmailVerified) {
    return (
      <Alert variant="warning" title="Verify your email" className="mb-6">
        Confirm your inbox before encrypting or decrypting payloads.{' '}
        <Link to="/profile" className="text-link hover:text-link-hover">
          Open profile
        </Link>
      </Alert>
    );
  }

  if (!user.hasAccountPassword) {
    return (
      <Card title="Set account password" className="mb-6">
        <p className="mb-4 text-sm text-muted-foreground">
          {user.authProvider === 'google'
            ? 'You signed in with Google. Choose a password for this account. It wraps your RSA private key and is required for Workspace and Vault.'
            : 'Set a password for this account before using encryption.'}
        </p>
        <p className="mb-4 text-xs text-subtle-foreground">{PASSWORD_HINT}</p>
        {setupError ? (
          <p className="mb-3 text-sm text-danger-foreground" role="alert">
            {setupError}
          </p>
        ) : null}
        <form
          className="flex max-w-md flex-col gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setSetupError('');
            const policy = validatePassword(password);
            if (!policy.ok) {
              setSetupError(policy.message);
              return;
            }
            if (password !== confirmPassword) {
              setSetupError('Passwords do not match.');
              return;
            }
            setSavingPassword(true);
            try {
              await setAccountPassword({ password, confirmPassword });
              const updatedUser = await refreshUser();
              const { ok, keysCreated } = await unlockWithPassword(
                password,
                updatedUser ?? undefined,
              );
              if (ok && keysCreated) {
                toastSuccess('Password saved and encryption keys registered.');
              } else if (ok) {
                toastSuccess('Password saved and encryption keys are ready.');
              } else {
                toastSuccess('Password saved. Unlock encryption if prompted.');
              }
              setPassword('');
              setConfirmPassword('');
            } catch (err) {
              const message =
                err.response?.data?.message || 'Could not save account password. Try again.';
              setSetupError(message);
              toastError(message);
            } finally {
              setSavingPassword(false);
            }
          }}
        >
          <FieldGroup
            id="crypto-setup-password"
            label="Account password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FieldGroup
            id="crypto-setup-confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" disabled={savingPassword || !password || !confirmPassword}>
            {savingPassword ? 'Saving…' : 'Save and unlock encryption'}
          </Button>
        </form>
      </Card>
    );
  }

  if (initializing || unlocking) {
    return (
      <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner />
        Unlocking encryption keys…
      </div>
    );
  }

  if (!isLocalCryptoReady) {
    return (
      <Card title="Unlock encryption" className="mb-6">
        <p className="mb-4 text-sm text-muted-foreground">
          Enter your account password to load your RSA private key in this browser session.
        </p>
        {error ? (
          <p className="mb-3 text-sm text-danger-foreground" role="alert">
            {error}
          </p>
        ) : null}
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={async (event) => {
            event.preventDefault();
            setUnlocking(true);
            try {
              await unlockWithPassword(password, user);
            } finally {
              setUnlocking(false);
            }
          }}
        >
          <div className="min-w-0 flex-1">
            <FieldGroup
              id="crypto-unlock-password"
              label="Account password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={unlocking || !password}>
            Unlock
          </Button>
        </form>
      </Card>
    );
  }

  return children;
}