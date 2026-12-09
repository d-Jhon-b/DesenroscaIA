import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Layers,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import styles from './LandingPage.module.css';

interface DemoScenario {
  id: 'trabalho' | 'evento';
  label: string;
  contextBadge: string;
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
    contextBadge: 'TRABALHO (Direto)',
    rawInput:
      'Cliente pediu ajuste no botão de checkout que quebra no mobile antes da demo de amanhã 10h. Revisar slides do seminário de sexta e organizar pastas do semestre quando sobrar tempo.',
    results: [
      {
        titulo: 'Corrigir botão de checkout quebrando no mobile',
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
          'Conferir tópicos principais e alinhar divisão de falas com o grupo.',
      },
      {
        titulo: 'Organizar pastas digitais do semestre',
        urgencia: 'Baixa',
        esforco: 'P',
        proximoPasso:
          'Criar pasta por disciplina e arquivar documentos antigos.',
      },
    ],
  },
  {
    id: 'evento',
    label: 'Evento & Ressalvas',
    contextBadge: 'EVENTO (Detalhado)',
    rawInput:
      'Sugestões de bolo da equipe: Ana (Bolo de cenoura com cobertura de chocolate meio amargo), Diego (Bolo de chocolate intenso com brigadeiro mole) e Camila (Bolo de limão com glacê).',
    caveat: 'Ressalva: Priorizar opções com chocolate para o café da tarde.',
    results: [
      {
        titulo: 'Bolo de chocolate intenso (tipo nega maluca)',
        urgencia: 'Alta',
        esforco: 'M',
        proximoPasso:
          'Separar farinha, chocolate em pó 50% e ingredientes do brigadeiro.',
        detalhes:
          'Formato: Retangular alto com cobertura de brigadeiro mole.\nPreparo: Assar a 180 °C por 35–40 min e cobrir ainda morno.',
      },
      {
        titulo: 'Bolo de cenoura com cobertura de chocolate',
        urgencia: 'Alta',
        esforco: 'M',
        proximoPasso:
          'Bater cenouras, ovos e óleo e derreter 200g de chocolate meio amargo.',
        detalhes:
          'Atende à ressalva de chocolate com sinergia de ingredientes no preparo.',
      },
    ],
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Contexto Adaptativo Inteligente',
    description:
      'Escolha Trabalho, Dia a Dia, Serviço, Evento ou deixe no Automático. A IA entrega cards diretos no trabalho e preserva receitas/escopos completos em eventos.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Priorização por Ressalvas & Sinergia',
    description:
      'Defina critérios adicionais (restrições, foco de custo ou preferência). Sem ressalvas ou prazos, a IA prioriza por convergência e sinergia entre opções.',
  },
  {
    icon: CalendarClock,
    title: 'Dashboard & Alertas de Prazo',
    description:
      'Datas mencionadas no texto viram prazos estruturados com alertas automáticos de demandas vencidas ou vencendo em 48h no seu painel.',
  },
  {
    icon: QrCode,
    title: 'Compartilhamento por QR Code & Markdown',
    description:
      'Gere link público somente-leitura com QR Code para abrir no celular, revogue o acesso a qualquer momento ou exporte em Markdown e JSON.',
  },
  {
    icon: Smartphone,
    title: 'PWA Instalável & Consulta Offline',
    description:
      'Instale direto no celular ou desktop com navegação mobile-first em Tab Bar e cache local para consultar suas triagens mesmo sem internet.',
  },
  {
    icon: ShieldCheck,
    title: 'Segurança, Google Auth & Circuit Breaker',
    description:
      'Login híbrido com Google (Firebase RS256) ou e-mail, proteção em 3 camadas anti-Prompt Injection, Rate Limiting e Circuit Breaker entre provedores de IA.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [activeScenarioId, setActiveScenarioId] = useState<
    'trabalho' | 'evento'
  >('trabalho');

  const scenario =
    DEMO_SCENARIOS.find((item) => item.id === activeScenarioId) ??
    DEMO_SCENARIOS[0];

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
              <Sparkles size={17} />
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
            {user ? (
              <Link to="/dashboard" className={styles.primaryBtn}>
                <LayoutDashboard size={15} />
                <span>Meu Dashboard</span>
              </Link>
            ) : (
              <>
                <Link to="/login" className={styles.ghostBtn}>
                  Entrar
                </Link>
                <Link to="/register" className={styles.primaryBtn}>
                  <span>Começar grátis</span>
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </header>
      </div>

      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.heroPill}>
              <Sparkles size={14} />
              Triagem Adaptativa com IA • PWA 100% Free Tier
            </span>

            <h1 className={styles.heroTitle}>
              Transforme textos soltos em{' '}
              <span className={styles.heroAccent}>
                prioridades claras e acionáveis
              </span>
            </h1>

            <p className={styles.heroSubtitle}>
              Cole mensagens bagunçadas, demandas de clientes, listas de estudos
              ou ideias de eventos. O DesenroscaIA organiza tudo por urgência,
              esforço, prazos, próximo passo concreto e detalhes adaptativos.
            </p>

            <div className={styles.heroActions}>
              {user ? (
                <Link
                  to="/dashboard"
                  className={`${styles.primaryBtn} ${styles.primaryBtnLg}`}
                >
                  <LayoutDashboard size={17} />
                  <span>Acessar meu Dashboard</span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className={`${styles.primaryBtn} ${styles.primaryBtnLg}`}
                  >
                    <span>Criar conta gratuita</span>
                    <ArrowRight size={17} />
                  </Link>
                  <Link
                    to="/login"
                    className={`${styles.ghostBtn} ${styles.ghostBtnLg}`}
                  >
                    Já tenho conta
                  </Link>
                </>
              )}
            </div>

            <div className={styles.heroHighlights}>
              <span className={styles.highlightItem}>
                <CheckCircle2 size={15} />
                Login com Google ou E-mail
              </span>
              <span className={styles.highlightItem}>
                <CheckCircle2 size={15} />
                Modo Demo offline integrado
              </span>
              <span className={styles.highlightItem}>
                <CheckCircle2 size={15} />
                QR Code + Exportação Markdown
              </span>
            </div>
          </div>

          <div className={styles.demoShell} aria-label="Demonstração interativa">
            <div className={styles.demoHeader}>
              <span className={styles.demoLabel}>
                <Sparkles size={14} />
                Antes → Depois
              </span>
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
                    onClick={() => setActiveScenarioId(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.demoInputCard}>
              <span className={styles.demoMiniTag}>
                Entrada colada • Contexto: {scenario.contextBadge}
              </span>
              <p className={styles.demoRawText}>{scenario.rawInput}</p>
              {scenario.caveat && (
                <p className={styles.demoCaveat}>{scenario.caveat}</p>
              )}
            </div>

            <div className={styles.demoArrow}>
              <ArrowDown size={15} />
              <span>Triagem gerada automaticamente pela IA</span>
            </div>

            <div className={styles.demoResults}>
              {scenario.results.map((item) => (
                <article key={item.titulo} className={styles.demoResultCard}>
                  <div className={styles.demoResultTop}>
                    <h3 className={styles.demoResultTitle}>{item.titulo}</h3>
                  </div>
                  <div className={styles.demoBadges}>
                    <span className={getUrgencyBadgeClass(item.urgencia)}>
                      Urgência: {item.urgencia}
                    </span>
                    <span className={styles.badgeNeutral}>
                      Esforço: {item.esforco}
                    </span>
                    {item.prazo && (
                      <span className={styles.badgeMedia}>
                        Prazo: {item.prazo}
                      </span>
                    )}
                  </div>
                  <p className={styles.demoNextStep}>
                    <strong>Próximo passo:</strong> {item.proximoPasso}
                  </p>
                  {item.detalhes && (
                    <p className={styles.demoDetails}>{item.detalhes}</p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Fluxo simples</span>
            <h2 className={styles.sectionTitle}>
              Do caos à ação em 3 passos
            </h2>
            <p className={styles.sectionSubtitle}>
              Feito para estudantes, devs, freelancers e equipes pequenas que
              precisam sair do bloco de notas para a execução imediata.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            <article className={styles.stepCard}>
              <span className={styles.stepNum}>1</span>
              <h3 className={styles.stepTitle}>Cole o texto e o contexto</h3>
              <p className={styles.stepDesc}>
                Jogue mensagens de WhatsApp, e-mails, receitas ou tarefas soltas
                (até 15.000 caracteres) e adicione ressalvas opcionais.
              </p>
            </article>

            <article className={styles.stepCard}>
              <span className={styles.stepNum}>2</span>
              <h3 className={styles.stepTitle}>IA prioriza com segurança</h3>
              <p className={styles.stepDesc}>
                Nosso motor com Gemini, Groq, Circuit Breaker e guardrails
                extrai prazos, urgência, esforço e o primeiro passo prático.
              </p>
            </article>

            <article className={styles.stepCard}>
              <span className={styles.stepNum}>3</span>
              <h3 className={styles.stepTitle}>Execute, compartilhe ou leve offline</h3>
              <p className={styles.stepDesc}>
                Edite cards inline, acompanhe alertas no Dashboard, gere QR Code
                somente-leitura ou exporte tudo em Markdown e JSON.
              </p>
            </article>
          </div>
        </section>

        <section id="recursos" className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Recursos & Engenharia</span>
            <h2 className={styles.sectionTitle}>
              Tudo o que você precisa para desenroscar o dia
            </h2>
            <p className={styles.sectionSubtitle}>
              Visual fluido em Liquid Glass combinado com arquitetura robusta,
              proteção contra Prompt Injection e experiência mobile-first.
            </p>
          </div>

          <div className={styles.featuresGrid}>
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className={styles.featureCard}>
                  <span className={styles.featureIcon}>
                    <Icon size={20} />
                  </span>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDesc}>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="comecar" className={styles.ctaBanner}>
          <h2 className={styles.ctaTitle}>
            Pronto para organizar suas próximas demandas?
          </h2>
          <p className={styles.ctaSubtitle}>
            Entre com sua conta Google em 1 clique ou crie sua conta com e-mail
            e teste inclusive no Modo Demo offline.
          </p>
          <Link
            to={user ? '/dashboard' : '/register'}
            className={styles.ctaBtnLight}
          >
            <span>
              {user ? 'Abrir meu Dashboard' : 'Começar gratuitamente agora'}
            </span>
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
