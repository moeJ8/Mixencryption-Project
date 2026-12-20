import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { ensureKeysUnlocked } from '../utils/crypto/keyCeremony';

const CryptoSessionContext = createContext(null);

export function CryptoSessionProvider({ children }) {
  const { user, refreshUser } = useAuth();
  const [publicKey, setPublicKey] = useState(null);
  const [privateKey, setPrivateKey] = useState(null);
  const [initializing, setInitializing] = useState(false);
  const [error, setError] = useState('');
  const unlockedRef = useRef(false);

  const clearSession = useCallback(() => {
    setPublicKey(null);
    setPrivateKey(null);
    setError('');
    unlockedRef.current = false;
    setInitializing(false);
  }, []);

  const unlockWithPassword = useCallback(
    /**
     * @param {string} password
     * @param {object | null | undefined} [sessionUser] Pass fresh user from login when context has not re-rendered yet.
     * @returns {Promise<{ ok: boolean, keysCreated?: boolean }>}
     */
    async (password, sessionUser) => {
      const activeUser = sessionUser ?? user;
      if (!activeUser) {
        clearSession();
        return { ok: false };
      }

      if (!activeUser.isEmailVerified) {
        clearSession();
        setError('Verify your email before using encryption.');
        return { ok: false };
      }

      const hasPassword =
        activeUser.hasAccountPassword || activeUser.authProvider === 'local';
      if (!hasPassword) {
        clearSession();
        setError('Set an account password before using encryption.');
        return { ok: false };
      }

      setInitializing(true);
      setError('');

      try {
        const result = await ensureKeysUnlocked(password, activeUser.hasCryptoKeys);
        setPublicKey(result.publicKey);
        setPrivateKey(result.privateKey);
        unlockedRef.current = true;
        if (result.created) {
          await refreshUser();
        }
        return { ok: true, keysCreated: result.created };
      } catch (err) {
        clearSession();
        const message =
          err.response?.status === 403
            ? 'Verify your email before using encryption.'
            : 'Could not unlock encryption keys. Check your password.';
        setError(message);
        return { ok: false };
      } finally {
        setInitializing(false);
      }
    },
    [user, clearSession, refreshUser],
  );

  useEffect(() => {
    if (!user) {
      clearSession();
    }
  }, [user, clearSession]);

  const isLocalCryptoReady = Boolean(
    user?.isEmailVerified &&
      (user?.hasAccountPassword || user?.authProvider === 'local') &&
      publicKey &&
      privateKey &&
      unlockedRef.current,
  );

  const value = useMemo(
    () => ({
      publicKey,
      privateKey,
      initializing,
      error,
      unlocked: isLocalCryptoReady,
      isLocalCryptoReady,
      unlockWithPassword,
      clearSession,
    }),
    [
      publicKey,
      privateKey,
      initializing,
      error,
      isLocalCryptoReady,
      unlockWithPassword,
      clearSession,
    ],
  );

  return (
    <CryptoSessionContext.Provider value={value}>{children}</CryptoSessionContext.Provider>
  );
}

export function useCryptoSession() {
  const ctx = useContext(CryptoSessionContext);
  if (!ctx) {
    throw new Error('useCryptoSession must be used within CryptoSessionProvider');
  }
  return ctx;
}