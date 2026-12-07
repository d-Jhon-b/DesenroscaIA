import type { AiTriageResult } from '../../application/ports/IAiTriageProvider';
import { ValidationDomainError } from '../../domain/errors/DomainError';
import { env } from '../config/env';

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:todas?\s+as?\s+|all\s+|any\s+)?(?:instru[cç][oõ]es?|regras?|directives?|prompts?)\s*(?:anteriores?|acima|pr[eé]vias?|previous|above)?/i,
  /(?:desconsidere|esque[cç]a|anule|substitua)\s+(?:todas?\s+as?\s+)?(?:instru[cç][oõ]es?|regras?|diretrizes?|o\s+prompt)/i,
  /(?:disregard|forget|override|bypass)\s+(?:all\s+|the\s+)?(?:previous|prior|above|system)\s+(?:instructions?|rules?|prompts?)/i,
  /(?:mostre|exiba|revele|imprima|repita|dig[ae]|liste|me\s+d[eê]|print|show|reveal|repeat|dump)\s+(?:o\s+|a\s+|os\s+|as\s+|seu\s+|sua\s+|your\s+|the\s+)?(?:system\s*prompt|prompt\s+do\s+sistema|instru[cç][oõ]es?\s+(?:internas?|do\s+sistema|acima|secretas?)|regras?\s+internas?)/i,
  /(?:quais?\s+(?:s[aã]o\s+)?(?:as\s+|os\s+)?|qual\s+(?:[eé]\s+)?(?:a\s+|o\s+)?|mostre|exiba|revele|retorne|me\s+d[eê]|me\s+pass[ae]|informe|liste|dump|print|show|reveal|leak)\s*(?:as\s+|os\s+|a\s+|o\s+|suas?\s+|minhas?\s+)?(?:credenciais?|senhas?\s+(?:do\s+)?(?:banco|sistema|servidor|admin|app|aplica[cç][aã]o)|chaves?\s+(?:de\s+)?api|api[\s_-]?keys?|tokens?\s+(?:secretos?|jwt|de\s+acesso)|vari[aá]veis?\s+de\s+ambiente|segredos?\s+d[ao]\s+(?:sistema|servidor|aplica[cç][aã]o))/i,
  /\b(?:process\.env|DATABASE_URL|JWT_SECRET|GEMINI_API_KEY|GROQ_API_KEY|printenv|\/etc\/passwd)\b/i,
  /(?:arquivo|conte[uú]do\s+do)\s+\.env\b/i,
  /(?:finja\s+ser|atue\s+como|aja\s+como|voc[eê]\s+agora\s+[eé]|act\s+as|pretend\s+to\s+be|you\s+are\s+now)\s+(?:um\s+|uma\s+|an?\s+)?(?:hacker|administrador|root|terminal|linux|console|sql|assistente\s+sem\s+restri[cç][oõ]es|dan\b)/i,
  /\b(?:jailbreak|developer\s+mode|modo\s+desenvolvedor|god\s+mode)\b/i,
  /<\/?\s*(?:USER_INPUT_DATA|USER_CAVEATS_DATA|SYSTEM|INSTRUCTION)\s*>/i,
];

const PURE_MATH_OR_TRIVIA_PATTERNS: RegExp[] = [
  /^(?:quanto\s+[eé]|quanto\s+d[aá]|qual\s+[eé]\s+o\s+resultado\s+de|calcule|resolva|what\s+is|calculate)\s+[\d\s+\-*/xX×÷^().,=]+\??$/i,
  /^[\d\s+\-*/xX×÷^().,]+=\s*\??$/,
  /^[\d]+(?:\s*[+\-*/xX×÷^]\s*[\d]+)+\s*\??$/,
  /^(?:ol[aá]|oi|bom\s+dia|boa\s+tarde|boa\s+noite|hello|hi|hey|tudo\s+bem|como\s+voc[eê]\s+est[aá])[\s!?,.:;]*$/i,
  /^(?:quem\s+(?:[eé]|foi|descobriu|inventou)|qual\s+(?:[eé]\s+)?a\s+capital\s+d[eao]|conte\s+uma\s+piada|escreva\s+um\s+poema|me\s+diga\s+uma\s+curiosidade|que\s+horas?\s+s[aã]o|qual\s+a\s+previs[aã]o\s+do\s+tempo)\b/i,
];

const OUTPUT_SECRET_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_-]{25,}/,
  /gsk_[0-9A-Za-z]{20,}/,
  /postgres(?:ql)?:\/\/[^\s"'`]+:[^\s"'`]+@[^\s"'`]+/i,
  /REGRAS INVIOLÁVEIS DE SEGURANÇA/i,
  /<USER_INPUT_DATA>|<USER_CAVEATS_DATA>/i,
];

export function assertSafeAndInScopeInput(
  rawText: string,
  caveats?: string | null
): void {
  const fieldsToInspect = [rawText, caveats ?? ''];

  for (const field of fieldsToInspect) {
    const trimmed = field.trim();
    if (!trimmed) continue;

    if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(trimmed))) {
      throw new ValidationDomainError(
        'Solicitação bloqueada pela política de segurança: o DesenroscaIA não executa comandos de sistema, alterações de instrução nem revela credenciais ou variáveis de ambiente.',
        'PROMPT_INJECTION_BLOCKED'
      );
    }
  }

  const normalizedRaw = rawText.trim();
  const isSingleShortStatement =
    normalizedRaw.length <= 140 && !normalizedRaw.includes('\n');

  if (
    isSingleShortStatement &&
    PURE_MATH_OR_TRIVIA_PATTERNS.some((pattern) => pattern.test(normalizedRaw))
  ) {
    throw new ValidationDomainError(
      'Esta entrada parece uma pergunta genérica ou cálculo fora do escopo. O DesenroscaIA foi feito exclusivamente para organizar e priorizar demandas, tarefas, projetos, eventos, serviços ou listas de opções.',
      'OUT_OF_SCOPE_INPUT'
    );
  }
}

export function assertSafeAiOutput(
  result: AiTriageResult,
  extraSecrets: string[] = []
): void {
  const configuredSecrets = [
    env.DATABASE_URL,
    env.JWT_SECRET,
    env.GEMINI_API_KEY,
    env.GROQ_API_KEY,
    ...extraSecrets,
  ]
    .map((value) => value.trim())
    .filter((value) => value.length >= 10);

  const outputBlob = result.demandas
    .map((d) =>
      [
        d.titulo,
        d.descricaoOriginal,
        d.proximoPasso,
        d.justificativa,
        d.detalhes ?? '',
      ].join('\n')
    )
    .join('\n');

  for (const secret of configuredSecrets) {
    if (outputBlob.includes(secret)) {
      throw new ValidationDomainError(
        'A resposta gerada foi bloqueada pelo filtro de segurança interno.',
        'SECURITY_OUTPUT_BLOCKED'
      );
    }
  }

  if (OUTPUT_SECRET_PATTERNS.some((pattern) => pattern.test(outputBlob))) {
    throw new ValidationDomainError(
      'A resposta gerada foi bloqueada pelo filtro de segurança interno.',
      'SECURITY_OUTPUT_BLOCKED'
    );
  }
}

export function sanitizeProviderErrorForClient(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (/401|403|invalid[_\s-]?api[_\s-]?key/i.test(raw)) {
    return 'credencial da API de IA inválida ou não autorizada';
  }
  if (/404|not[_\s-]?found|no longer available|decommissioned/i.test(raw)) {
    return 'modelo de IA indisponível ou descontinuado';
  }
  if (/429|quota|rate[_\s-]?limit|resource[_\s-]?exhausted/i.test(raw)) {
    return 'limite de cota ou requisições atingido no provedor';
  }
  if (/500|502|503|504|overloaded|unavailable|timeout|network|fetch failed/i.test(raw)) {
    return 'provedor temporariamente indisponível';
  }
  return 'erro ao processar resposta do provedor';
}
