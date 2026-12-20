import Card from '../common/Card';
import { Link } from 'react-router-dom';

const STEPS = [
  { label: 'Compression', detail: 'Optional raw DEFLATE in the browser (ladder toggle)' },
  { label: 'Bulk AEAD', detail: 'AES-GCM or ChaCha20-Poly1305' },
  { label: 'RSA-OAEP', detail: 'Wrap session key at encrypt, unwrap at decrypt' },
];

/** @param {{ mode?: 'ladder' | 'vault' }} props */
export default function HybridBenchmarkAboutCard({ mode = 'ladder' }) {
  const vaultMode = mode === 'vault';

  return (
    <Card title="What this measures" className="h-full">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {vaultMode ? (
          <>
            Your real Vault plaintext after one decrypt, then repeated{' '}
            <span className="font-medium text-foreground">encrypt + decrypt</span> round-trips in the
            browser. Envelope pipeline and size match each file. Vault rows are not modified.
          </>
        ) : (
          <>
            Standard payload sizes on{' '}
            <span className="font-medium text-foreground">random bytes</span>. Same hybrid path as
            Workspace and Vault. Nothing is uploaded or saved to your Vault.
          </>
        )}
      </p>
      <ol className="mt-4 space-y-3">
        {STEPS.map((step, index) => (
          <li
            key={step.label}
            className="flex gap-3 rounded-lg border border-border bg-surface px-3 py-2.5"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-card font-mono text-xs text-subtle-foreground">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{step.label}</p>
              <p className="text-xs text-muted-foreground">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-subtle-foreground">
        {vaultMode
          ? 'Ladder mode uses fixed sizes for comparable report tables. For cipher-only tests, use '
          : 'Fixed sizes keep results comparable for reports. For cipher-only tests, use '}
        <Link to="/lab" className="text-accent underline-offset-2 hover:underline">
          Crypto lab
        </Link>
        .
      </p>
    </Card>
  );
}