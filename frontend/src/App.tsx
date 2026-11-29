import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Sparkles, ListChecks, QrCode, ShieldCheck } from 'lucide-react';
import styles from './App.module.css';

function HomePlaceholder() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.header}>
          <span className={styles.badge}>
            <Sparkles size={16} />
            DesenroscaIA • Setup Base Pronto
          </span>
        </div>

        <h1 className={styles.title}>Triagem e Priorização de Demandas com IA</h1>
        <p className={styles.subtitle}>
          Ambiente frontend inicializado com React, Vite, TypeScript, React Router, Vite PWA
          Plugin, QRCode.react, Lucide React e CSS Modules.
        </p>

        <div className={styles.grid}>
          <div className={styles.feature}>
            <ShieldCheck size={20} />
            <div>
              <h3>Conta Privada (JWT)</h3>
              <p>Histórico salvo por usuário no PostgreSQL via Drizzle ORM.</p>
            </div>
          </div>
          <div className={styles.feature}>
            <ListChecks size={20} />
            <div>
              <h3>Triagem Inteligente</h3>
              <p>Urgência, esforço, categoria e próximo passo concreto com Gemini/Groq.</p>
            </div>
          </div>
          <div className={styles.feature}>
            <QrCode size={20} />
            <div>
              <h3>QR Code & PWA</h3>
              <p>Compartilhamento público somente-leitura e consulta offline.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePlaceholder />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
