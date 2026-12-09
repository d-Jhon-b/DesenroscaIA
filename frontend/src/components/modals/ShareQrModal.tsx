import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2Off,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import type { Triage } from '../../types/models';
import { copyToClipboard } from '../../utils/clipboard';
import styles from './ShareQrModal.module.css';

interface ShareQrModalProps {
  triage: Triage;
  onToggleShare: (isPublic: boolean) => Promise<void>;
  onClose: () => void;
}

export function ShareQrModal({
  triage,
  onToggleShare,
  onClose,
}: ShareQrModalProps) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl =
    triage.isPublic && triage.shareToken
      ? `${window.location.origin}/share/${triage.shareToken}`
      : '';

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleToggle = async (nextPublic: boolean) => {
    setBusy(true);
    try {
      await onToggleShare(nextPublic);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2 id="share-qr-title" className={styles.title}>
            <QrCode size={20} className={styles.titleIcon} />
            <span>Compartilhar QR Code</span>
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        <p className={styles.description}>
          Gere um link público somente-leitura e QR Code para abrir esta triagem no
          celular ou compartilhar com colegas e clientes. Você pode revogar o acesso a
          qualquer momento.
        </p>

        {triage.isPublic && shareUrl ? (
          <>
            <div className={styles.qrBox}>
              <div className={styles.qrCanvas}>
                <QRCodeSVG value={shareUrl} size={196} level="M" includeMargin />
              </div>

              <div className={styles.urlRow}>
                <input
                  type="text"
                  className={styles.urlInput}
                  value={shareUrl}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label="Link público da triagem"
                />
                <button
                  type="button"
                  className={`${styles.secondaryBtn} ${styles.copyBtn}`}
                  onClick={handleCopy}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className={styles.footerActions}>
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className={`${styles.secondaryBtn} ${styles.footerBtn}`}
                aria-label="Abrir página pública"
                title="Abrir página pública"
              >
                <ExternalLink size={16} />
                <span>
                  Abrir<span className={styles.desktopLabel}> página pública</span>
                </span>
              </a>

              <button
                type="button"
                className={`${styles.dangerBtn} ${styles.footerBtn}`}
                disabled={busy}
                onClick={() => handleToggle(false)}
                aria-label="Revogar link"
                title="Revogar link"
              >
                <Link2Off size={16} />
                <span>
                  {busy ? (
                    'Revogando...'
                  ) : (
                    <>
                      Revogar<span className={styles.desktopLabel}> link</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className={styles.primaryBtn}
            disabled={busy}
            onClick={() => handleToggle(true)}
          >
            <Share2 size={16} />
            {busy ? 'Gerando link...' : 'Ativar link público e gerar QR Code'}
          </button>
        )}
      </div>
    </div>
  );
}
