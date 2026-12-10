import { useEffect, useState } from 'react';
import { Minimize2, Sparkles } from 'lucide-react';
import spin1 from '../../assets/paimon/paimon-spin-1.png';
import spin2 from '../../assets/paimon/paimon-spin-2.png';
import spin3 from '../../assets/paimon/paimon-spin-3.png';
import spin4 from '../../assets/paimon/paimon-spin-4.png';
import pose1 from '../../assets/paimon/paimon-pose-1.png';
import pose2 from '../../assets/paimon/paimon-pose-2.png';
import pose3 from '../../assets/paimon/paimon-pose-3.png';
import pose4 from '../../assets/paimon/paimon-pose-4.png';
import styles from './TriageLoadingModal.module.css';

const SPIN_CYCLE = [spin1, spin2, spin3, spin4];
const DANCE_CYCLE = [pose1, pose2, pose3, pose4, spin1, spin2, spin3, spin4];

const LOADING_STEPS = [
  'Lendo suas anotações e identificando cada demanda...',
  'Verificando ressalvas, prazos e contexto selecionado...',
  'Calculando urgência, esforço e o melhor próximo passo...',
  'Estruturando os cards e detalhes adaptativos com IA...',
  'Quase pronto! Organizando sua lista priorizada...',
];

interface TriageLoadingModalProps {
  open: boolean;
  contextLabel?: string;
  ticketId?: string;
  startedAt?: number;
  onMinimize?: () => void;
}

export function TriageLoadingModal({
  open,
  contextLabel = 'Automático',
  ticketId,
  startedAt,
  onMinimize,
}: TriageLoadingModalProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [animMode, setAnimMode] = useState<'full' | 'spin'>('full');

  const activeFrames = animMode === 'spin' ? SPIN_CYCLE : DANCE_CYCLE;

  useEffect(() => {
    if (!open) {
      setFrameIndex(0);
      return;
    }

    const computeElapsed = () =>
      startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0;

    setElapsedSeconds(computeElapsed());

    const frameTimer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % activeFrames.length);
    }, 240);

    const clockTimer = window.setInterval(() => {
      setElapsedSeconds((prev) => (startedAt ? computeElapsed() : prev + 1));
    }, 1000);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onMinimize) {
        onMinimize();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearInterval(frameTimer);
      window.clearInterval(clockTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, activeFrames.length, startedAt, onMinimize]);

  if (!open) {
    return null;
  }

  const currentSprite = activeFrames[frameIndex % activeFrames.length];
  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor(elapsedSeconds / 2.4)
  );
  const progressPercent = Math.min(94, 18 + stepIndex * 19);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label="Processando triagem com Inteligência Artificial"
      onClick={(event) => {
        if (event.target === event.currentTarget && onMinimize) {
          onMinimize();
        }
      }}
    >
      <div className={styles.card}>
        <div className={styles.topBadges}>
          <span className={styles.badge}>
            <Sparkles size={13} />
            {ticketId ? `${ticketId} • ` : ''}Contexto: {contextLabel}
          </span>
        </div>

        <div className={styles.stage}>
          <div className={styles.aura} />
          <div className={styles.sparkleRing} />
          <div className={styles.spriteWrapper}>
            <img
              src={currentSprite}
              alt="Assistente animada processando a triagem"
              className={styles.sprite}
              draggable={false}
            />
          </div>
        </div>
        <div className={styles.shadow} />

        <h2 className={styles.title}>Desenroscando suas demandas...</h2>
        <p className={styles.stepText}>{LOADING_STEPS[stepIndex]}</p>

        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {onMinimize && (
          <button
            type="button"
            className={styles.minimizeBtn}
            onClick={onMinimize}
          >
            <Minimize2 size={15} />
            <span>Continuar navegando em segundo plano</span>
          </button>
        )}

        <div className={styles.footerMeta}>
          <span>Tempo: {elapsedSeconds}s</span>
          <button
            type="button"
            className={styles.animToggle}
            onClick={() =>
              setAnimMode((prev) => (prev === 'full' ? 'spin' : 'full'))
            }
          >
            {animMode === 'full' ? 'Modo: Voo & Giro' : 'Modo: Giro 360°'}
          </button>
        </div>
      </div>
    </div>
  );
}
