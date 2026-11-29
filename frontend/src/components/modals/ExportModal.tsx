import { useState } from 'react';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import type { Triage } from '../../types/models';
import styles from './ExportModal.module.css';

interface ExportModalProps {
  triage: Triage;
  markdown: string;
  filename: string;
  onClose: () => void;
}

export function ExportModal({
  triage,
  markdown,
  filename,
  onClose,
}: ExportModalProps) {
  const [format, setFormat] = useState<'markdown' | 'json'>('markdown');
  const [copied, setCopied] = useState(false);

  const jsonContent = JSON.stringify(
    {
      title: triage.title,
      aiProvider: triage.aiProvider,
      createdAt: triage.createdAt,
      demandas: triage.demands,
    },
    null,
    2
  );

  const activeContent = format === 'markdown' ? markdown : jsonContent;
  const activeFilename =
    format === 'markdown' ? filename : filename.replace(/\.md$/, '.json');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const mime = format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8';
    const blob = new Blob([activeContent], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFilename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            <FileText size={20} />
            Exportar Triagem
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

        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tabBtn} ${format === 'markdown' ? styles.tabActive : ''}`}
            onClick={() => setFormat('markdown')}
          >
            Markdown (.md)
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${format === 'json' ? styles.tabActive : ''}`}
            onClick={() => setFormat('json')}
          >
            JSON (.json)
          </button>
        </div>

        <pre className={styles.preview}>{activeContent}</pre>

        <div className={styles.footer}>
          <button type="button" className={styles.secondaryBtn} onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
          <button type="button" className={styles.primaryBtn} onClick={handleDownload}>
            <Download size={16} />
            Baixar {activeFilename}
          </button>
        </div>
      </div>
    </div>
  );
}
