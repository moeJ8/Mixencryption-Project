import Button from '../common/Button';
import Modal from '../common/Modal';
import {
  MAX_VAULT_PLAINTEXT_BYTES,
  WORKSPACE_FORMAT_GROUPS,
} from '../../constants/vaultFiles';
import { formatVaultByteSize } from '../../utils/vaultFile';

/**
 * @param {{ open: boolean, onClose: () => void }} props
 */
export default function WorkspaceAllowedFormatsModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Allowed file formats"
      description={`Each file can be up to ${formatVaultByteSize(MAX_VAULT_PLAINTEXT_BYTES)} before encryption.`}
      maxWidthClass="max-w-lg"
      labelledById="workspace-formats-title"
      scrollAriaLabel="Allowed formats"
      footer={
        <div className="modal-footer-actions">
          <Button type="button" variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {WORKSPACE_FORMAT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="text-sm font-semibold text-foreground">{group.title}</h3>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
              {group.formats.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="text-xs text-subtle-foreground">
          File names must be unique in your Vault. Encryption runs in the browser; the server stores only
          ciphertext envelopes.
        </p>
      </div>
    </Modal>
  );
}