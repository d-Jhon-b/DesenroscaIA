import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  LayoutDashboard,
  Play,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { ThemeToggleButton } from '../components/layout/ThemeToggleButton';
import { useAuth } from '../hooks/useAuth';
import styles from './LandingPage.module.css';

interface DemoScenario {
  id: 'trabalho' | 'evento';
  label: string;
  contextLabel: string;
  rawInput: string;
  caveat?: string;
  results: Array<{
    titulo: string;
    urgencia: 'Alta' | 'Média' | 'Baixa';
    esforco: 'P' | 'M' | 'G';
    prazo?: string;
    proximoPasso: string;
    detalhes?: string;
  }>;
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'trabalho',
    label: 'Trabalho & Prazos',
    contextLabel: 'TRABALHO',
    rawInput:
      'Cliente pediu ajuste no botão de checkout que quebra no mobile antes da demo de amanhã 10h. Revisar slides do seminário de sexta e organizar pastas do semestre quando sobrar tempo.',
    results: [
      {
        titulo: 'Corrigir botão de checkout no mobile',
        urgencia: 'Alta',
        esforco: 'P',
        prazo: 'Amanhã',
        proximoPasso:
          'Inspecionar layout responsivo do checkout em 375px e validar clique.',
      },
      {
        titulo: 'Revisar slides do seminário da equipe',
        urgencia: 'Média',
        esforco: 'M',
        prazo: 'Sexta-feira',
        proximoPasso:
          'Alinhar tópicos finais e divisão de falas com o grupo.',
      },
    ],
  },
  {
    id: 'evento',
    label: 'Evento & Ressalvas',
    contextLabel: 'EVENTO',
    rawInput:
      'Sugestões de bolo da equipe: Ana (Bolo de cenoura com cobertura de chocolate meio amargo), Diego (Bolo de chocolate intenso com brigadeiro mole) e Camila (Bolo de limão com glacê).',
    caveat: 'Ressalva: Priorizar opções com chocolate.',
    results: [
      {
        titulo: 'Bolo de chocolate intenso (nega maluca)',
        urgencia: 'Alta',
        esforco: 'M',
        proximoPasso:
          'Separar chocolate em pó 50% e ingredientes do brigadeiro mole.',
        detalhes:
          'Formato: Retangular alto com cobertura cremosa.\nPreparo: Assar a 180 °C por 35–40 min e cobrir ainda morno.',
      },
      {
        titulo: 'Bolo de cenoura com cobertura de chocolate',
        urgencia: 'Alta',
        esforco: 'M',
        proximoPasso:
          'Bater cenouras, ovos e óleo e derreter 200g de chocolate meio amargo.',
        detalhes:
          'Atende à ressalva com sinergia de ingredientes de chocolate no preparo.',
      },
    ],
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Contexto Adaptativo',
    description:
      'Cards enxutos para Trabalho e Dia a Dia; receitas e escopos preservados em Evento e Serviço.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Ressalvas & Sinergia',
    description:
      'Priorize pelos seus critérios ou deixe a IA agrupar opções por semelhança estrutural.',
  },
  {
    icon: CalendarClock,
    title: 'Alertas de Prazo',
    description:
      'Datas extraídas automaticamente para acompanhar demandas vencidas ou próximas no painel.',
  },
  {
    icon: QrCode,
    title: 'QR Code & Markdown',
    description:
      'Compartilhe links públicos somente-leitura com revogação imediata ou exporte em .md e .json.',
  },
  {
    icon: Smartphone,
    title: 'PWA & Modo Offline',
    description:
      'Instale no celular com navegação em Tab Bar flutuante e consulte triagens sem internet.',
  },
  {
    icon: ShieldCheck,
    title: 'Segurança & Resiliência',
    description:
      'Login Google (Firebase), Circuit Breaker entre provedores de IA e proteção anti-Prompt Injection.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);
  const [activeScenarioId, setActiveScenarioId] = useState<
    'trabalho' | 'evento'
  >('trabalho');
  const [expandedDetailTitle, setExpandedDetailTitle] = useState<string | null>(
    null
  );

  const scenario =
    DEMO_SCENARIOS.find((item) => item.id === activeScenarioId) ??
    DEMO_SCENARIOS[0];

  const handleSelectScenario = (id: 'trabalho' | 'evento') => {
    setActiveScenarioId(id);
    setExpandedDetailTitle(null);
  };

  const getUrgencyBadgeClass = (urgencia: 'Alta' | 'Média' | 'Baixa') => {
    if (urgencia === 'Alta') return styles.badgeAlta;
    if (urgencia === 'Média') return styles.badgeMedia;
    return styles.badgeBaixa;
  };

  return (
    <div className={styles.page}>
      <div className={styles.navbarWrap}>
        <header className={styles.navbar}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandBadge}>
              <Sparkles size={16} />
            </span>
            <span>DesenroscaIA</span>
          </Link>

          <nav className={styles.navLinks} aria-label="Seções da página inicial">
            <a href="#como-funciona" className={styles.navAnchor}>
              Como funciona
            </a>
            <a href="#recursos" className={styles.navAnchor}>
              Recursos
            </a>
            <a href="#comecar" className={styles.navAnchor}>
              Começar
            </a>
          </nav>

          <div className={styles.navActions}>
            <ThemeToggleButton />
            {user ? (
              <Link
                to="/dashboard"
                className={`${styles.primaryBtn} ${styles.dashboardNavBtn}`}
                aria-label="Dashboard"
                title="Dashboard"
              >
                <span className={styles.pulseIconWrap}>
                  <LayoutDashboard size={16} />
                  <span className={styles.pulseDot} aria-hidden="true" />
                </span>
                <span className={styles.navBtnLabel}>Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`${styles.ghostBtn} ${styles.loginNavBtn}`}
                >
                  Entrar
                </Link>
                <Link
                  to="/register"
                  className={`${styles.primaryBtn} ${styles.startNavBtn}`}
                  aria-label="Começar"
                  title="Começar"
                >
                  <span className={styles.navBtnLabel}>Começar</span>
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </header>
      </div>

      <main className={styles.main}>
        <section className={styles.hero}>
          <span className={styles.heroPill}>
            <Sparkles size={13} />
            Triagem Adaptativa com IA • PWA 100% Free Tier
          </span>

          <h1 className={styles.heroTitle}>
            Menos ruído.{' '}
            <span className={styles.heroAccent}>
              Mais clareza no que fazer agora.
            </span>
          </h1>

          <p className={styles.heroSubtitle}>
            Cole mensagens soltas, demandas ou ideias. O DesenroscaIA organiza
            tudo por urgência, prazos, esforço e próximo passo concreto.
          </p>

          <div className={styles.heroActions}>
            <Link
              to={user ? '/dashboard' : '/register'}
              className={`${styles.primaryBtn} ${styles.primaryBtnLg}`}
            >
              {user ? (
                <>
                  <LayoutDashboard size={17} />
                  <span>Dashboard</span>
                </>
              ) : (
                <>
                  <span>Começar</span>
                  <ArrowRight size={17} />
                </>
              )}
            </Link>

            <button
              type="button"
              className={`${styles.demoTriggerBtn} ${
                demoOpen ? styles.demoTriggerBtnActive : ''
              }`}
              onClick={() => setDemoOpen((prev) => !prev)}
              aria-expanded={demoOpen}
              aria-controls="liquid-glass-demo"
            >
              <Play size={15} />
              <span>{demoOpen ? 'Fechar demo' : 'Demo'}</span>
            </button>
          </div>

          <div className={styles.heroMeta}>
            <span className={styles.heroMetaItem}>
              <CheckCircle2 size={14} />
              Google ou E-mail
            </span>
            <span className={styles.heroMetaItem}>
              <CheckCircle2 size={14} />
              Modo Demo offline
            </span>
            <span className={styles.heroMetaItem}>
              <CheckCircle2 size={14} />
              QR Code & Markdown
            </span>
          </div>
        </section>

        <section
          id="liquid-glass-demo"
          className={`${styles.demoCollapse} ${
            demoOpen ? styles.demoCollapseOpen : ''
          }`}
          aria-hidden={!demoOpen}
        >
          <div className={styles.demoCollapseInner}>
            <div className={styles.demoBox}>
              <div className={styles.demoTopBar}>
                <div className={styles.demoTabs} role="tablist">
                  {DEMO_SCENARIOS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={activeScenarioId === item.id}
                      className={`${styles.demoTab} ${
                        activeScenarioId === item.id ? styles.demoTabActive : ''
                      }`}
                      onClick={() => handleSelectScenario(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={styles.demoCloseBtn}
                  onClick={() => setDemoOpen(false)}
                  aria-label="Recolher demonstração"
                >
                  <X size={16} />
                </button>
              </div>

              <div className={styles.demoPromptPreview}>
                <span className={styles.demoPromptLabel}>
                  Texto colado • Contexto: {scenario.contextLabel}
                </span>
                <p className={styles.demoPromptText}>{scenario.rawInput}</p>
                {scenario.caveat && (
                  <span className={styles.demoCaveatChip}>
                    {scenario.caveat}
                  </span>
                )}
              </div>

              {demoOpen && (
                <div key={scenario.id} className={styles.demoCardsGrid}>
                  {scenario.results.map((item, idx) => {
                    const isDetailOpen = expandedDetailTitle === item.titulo;
                    return (
                      <article
                        key={item.titulo}
                        className={styles.demoCard}
                        style={{ animationDelay: `${90 + idx * 100}ms` }}
                      >
                        <h3 className={styles.demoCardTitle}>{item.titulo}</h3>

                        <div className={styles.demoBadges}>
                          <span className={getUrgencyBadgeClass(item.urgencia)}>
                            {item.urgencia}
                          </span>
                          <span className={styles.badgeNeutral}>
                            Esforço {item.esforco}
                          </span>
                          {item.prazo && (
                            <span className={styles.badgeMedia}>
                              {item.prazo}
                            </span>
                          )}
                        </div>

                        <p className={styles.demoNextStep}>
                          <strong>Próximo passo:</strong> {item.proximoPasso}
                        </p>

                        {item.detalhes && (
                          <>
                            <button
                              type="button"
                              className={styles.demoDetailsToggle}
                              onClick={() =>
                                setExpandedDetailTitle(
                                  isDetailOpen ? null : item.titulo
                                )
                              }
                            >
                              {isDetailOpen ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                              <span>
                                {isDetailOpen
                                  ? 'Ocultar detalhes'
                                  : 'Ver detalhes'}
                              </span>
                            </button>
                            {isDetailOpen && (
                              <p className={styles.demoDetailsBody}>
                                {item.detalhes}
                              </p>
                            )}
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className={`${styles.section} ${styles.ambientRegion} ${
            demoOpen ? styles.ambientDimmed : ''
          }`}
        >
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Como funciona</span>
            <h2 className={styles.sectionTitle}>Do caos à ação em 3 passos</h2>
            <p className={styles.sectionSubtitle}>
              Simples o bastante para o dia a dia, estruturado para equipes e
              projetos.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            <article className={styles.stepCard}>
              <span className={styles.stepNum}>1</span>
              <h3 className={styles.stepTitle}>Cole o texto livre</h3>
              <p className={styles.stepDesc}>
                Insira mensagens, demandas ou listas e adicione ressalvas
                opcionais.
              </p>
            </article>

            <article className={styles.stepCard}>
              <span className={styles.stepNum}>2</span>
              <h3 className={styles.stepTitle}>IA organiza e prioriza</h3>
              <p className={styles.stepDesc}>
                Prazos, urgência, esforço e próximo passo gerados em segundos.
              </p>
            </article>

            <article className={styles.stepCard}>
              <span className={styles.stepNum}>3</span>
              <h3 className={styles.stepTitle}>Execute e compartilhe</h3>
              <p className={styles.stepDesc}>
                Edite cards, gere QR Code público ou leve sua triagem offline.
              </p>
            </article>
          </div>
        </section>

        <section
          id="recursos"
          className={`${styles.section} ${styles.ambientRegion} ${
            demoOpen ? styles.ambientDimmed : ''
          }`}
        >
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Recursos</span>
            <h2 className={styles.sectionTitle}>
              Essencial no visual, robusto na engenharia
            </h2>
          </div>

          <div className={styles.featuresGrid}>
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className={styles.featureCard}>
                  <span className={styles.featureIcon}>
                    <Icon size={19} />
                  </span>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDesc}>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="comecar"
          className={`${styles.ctaBanner} ${styles.ambientRegion} ${
            demoOpen ? styles.ambientDimmed : ''
          }`}
        >
          <h2 className={styles.ctaTitle}>
            Pronto para desenroscar sua semana?
          </h2>
          <p className={styles.ctaSubtitle}>
            Entre com Google em um clique ou teste imediatamente com o Modo Demo
            offline.
          </p>
          <Link
            to={user ? '/dashboard' : '/register'}
            className={styles.ctaBtnLight}
          >
            <span>{user ? 'Dashboard' : 'Começar'}</span>
            <ArrowRight size={17} />
          </Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>DesenroscaIA — Triagem e Priorização Adaptativa com IA</span>
          <div className={styles.footerLinks}>
            <Link to="/login">Entrar</Link>
            <Link to="/register">Criar conta</Link>
            {user && <Link to="/dashboard">Dashboard</Link>}
          </div>
        </div>
      </footer>
    </div>
  );
}
