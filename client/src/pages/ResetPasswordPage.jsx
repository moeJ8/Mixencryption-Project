import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import FieldGroup from '../components/common/FieldGroup';
import { useAuth } from '../context/AuthContext';
import { useCryptoSession } from '../context/CryptoSessionContext';
import { resetPassword } from '../services/authService';
import { rewrapKeysAfterPasswordChange } from '../utils/crypto/keyCeremony';
import { mapAuthFieldErrors } from '../utils/formFieldErrors';
import { PASSWORD_HINT, validatePassword } from '../utils/passwordPolicy';
import { toastError, toastSuccess } from '../theme/toast';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { login, refreshUser } = useAuth();
  const { unlockWithPassword } = useCryptoSession();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [previousWrapPassword, setPreviousWrapPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rewrapping, setRewrapping] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [wrapError, setWrapError] = useState('');
  const [done, setDone] = useState(false);
  const [resetMeta, setResetMeta] = useState({ hasCryptoKeys: false, email: '' });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!token) {
      toastError('Reset token is missing. Use the link from your email.');
      return;
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.ok) {
      setPasswordError(passwordCheck.message);
      toastError(passwordCheck.message);
      return;
    }
    setPasswordError('');
    setSubmitting(true);
    try {
      const data = await resetPassword({ token, password });
      setResetMeta({
        hasCryptoKeys: Boolean(data.hasCryptoKeys),
        email: data.email || '',
      });
      setDone(true);
      toastSuccess(data.message || 'Password updated.');
    } catch (err) {
      const msg = err.response?.data?.message;
      const { formError, fieldErrors: mapped } = mapAuthFieldErrors(msg);
      setPasswordError(mapped.password || '');
      const displayError = formError || (mapped.password ? '' : msg || 'Could not reset password.');
      if (displayError) toastError(displayError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRewrapAndSignIn() {
    if (!resetMeta.email || !password) return;
    if (!previousWrapPassword) {
      setWrapError('Enter the password you used before this reset.');
      return;
    }

    setRewrapping(true);
    setWrapError('');
    try {
      await login({ identifier: resetMeta.email, password });
      await rewrapKeysAfterPasswordChange(previousWrapPassword, password);
      await refreshUser();
      await unlockWithPassword(password);
      toastSuccess('Signed in and encryption keys updated for your new password.');
      navigate('/workspace', { replace: true });
    } catch {
      const message =
        'Could not re-wrap keys. Check the previous password, or sign in and use Profile → Change password if you still know it.';
      setWrapError(message);
      toastError(message);
    } finally {
      setRewrapping(false);
    }
  }

  if (!token) {
    return (
      <Card title="Reset password">
        <p className="text-sm text-muted-foreground">
          Open the reset link from your email to set a new password.
        </p>
        <p className="mt-6 text-center text-sm">
          <Link to="/forgot-password" className="text-link hover:text-link-hover">
            Request a new link
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <Card title="Reset password">
      {done ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your login password is updated. Sign in with the new password you just chose.
          </p>
          {resetMeta.hasCryptoKeys ? (
            <>
              <Alert variant="info" title="Encryption keys">
                Your Vault keys are still wrapped with your <strong>previous</strong> account password.
                Enter that password once below, then we will sign you in and re-wrap your keys to match
                the new login password.
              </Alert>
              <FieldGroup
                id="previous-wrap-password"
                label="Previous account password"
                type="password"
                autoComplete="current-password"
                required
                value={previousWrapPassword}
                error={wrapError}
                onChange={(e) => {
                  setPreviousWrapPassword(e.target.value);
                  setWrapError('');
                }}
              />
              <Button
                type="button"
                fullWidth
                loading={rewrapping}
                disabled={submitting}
                onClick={handleRewrapAndSignIn}
              >
                Re-wrap keys and sign in
              </Button>
              <p className="text-center text-sm text-subtle-foreground">
                <Link to="/login" className="text-link hover:text-link-hover">
                  Skip for now (sign in only)
                </Link>
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              <Link to="/login" className="text-link hover:text-link-hover">
                Go to sign in
              </Link>
            </p>
          )}
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <FieldGroup
            id="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            error={passwordError}
            helperText={PASSWORD_HINT}
            helperVisible="focus-or-error"
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError('');
            }}
          />
          <Button type="submit" fullWidth disabled={submitting}>
            {submitting ? 'Saving…' : 'Update password'}
          </Button>
        </form>
      )}
      {!done ? (
        <p className="mt-6 text-center text-sm text-subtle-foreground">
          <Link to="/login" className="text-link hover:text-link-hover">
            Sign in
          </Link>
        </p>
      ) : null}
    </Card>
  );
}