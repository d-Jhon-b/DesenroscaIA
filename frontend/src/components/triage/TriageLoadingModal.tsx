import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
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
}

export function TriageLoadingModal({
  open,
  contextLabel = 'Automático',
}: TriageLoadingModalProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [animMode, setAnimMode] = useState<'full' | 'spin'>('full');

  const activeFrames = animMode === 'spin' ? SPIN_CYCLE : DANCE_CYCLE;

  useEffect(() => {
    if (!open) {
      setFrameIndex(0);
      setStepIndex(0);
      setElapsedSeconds(0);
      return;
    }

    const frameTimer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % activeFrames.length);
    }, 240);

    const stepTimer = window.setInterval(() => {
      setStepIndex((prev) =>
        prev < LOADING_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 2400);

    const clockTimer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(frameTimer);
      window.clearInterval(stepTimer);
      window.clearInterval(clockTimer);
    };
  }, [open, activeFrames.length]);

  if (!open) {
    return null;
  }

  const currentSprite = activeFrames[frameIndex % activeFrames.length];
  const progressPercent = Math.min(94, 18 + stepIndex * 19);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label="Processando triagem com Inteligência Artificial"
    >
      <div className={styles.card}>
        <span className={styles.badge}>
          <Sparkles size={13} />
          Contexto: {contextLabel}
        </span>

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
