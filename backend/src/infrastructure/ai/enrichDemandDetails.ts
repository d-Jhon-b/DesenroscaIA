import type { AiDemandResult } from '../../application/ports/IAiTriageProvider';

interface SourceBlock {
  rawBlock: string;
  formattedDetails: string;
  headerTokens: Set<string>;
  allTokens: Set<string>;
  expectedLabels: string[];
}

const ENTRY_START_REGEX =
  /^(?:nome|autor|participante|funcion[aá]rio|receita|op[cç][aã]o|item|servi[cç]o)\s*:/i;

const SECTION_LABEL_REGEX =
  /^(nome|autor|participante|respons[aá]vel|ingredientes?|cobertura|recheio|calda|complementos?|formato|modo de preparo|preparo|instru[cç][oõ]es|sugest[aã]o para servir|sugest[aã]o de servir|servir|escopo|requisitos?|materiais?|etapas?|observa[cç][oõ]es?|caracter[ií]sticas?)\s*:\s*(.*)$/i;

const RICH_CUE_REGEX =
  /(?:modo de preparo|ingredientes?|formato\s*:|sugest[aã]o para servir|requisitos?\s*:|escopo\s*:|etapas?\s*:|materiais?\s*:|caracter[ií]sticas?\s*:|asse a|liquidificador|x[ií]cara|colher de)/i;

const STOP_WORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'com',
  'para',
  'por',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'um',
  'uma',
  'uns',
  'umas',
  'que',
  'como',
  'mais',
  'tipo',
  'sobre',
  'ate',
  'nome',
]);

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function tokenize(value: string): Set<string> {
  const words = normalizeText(value)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

function normalizeLabelName(rawLabel: string): string {
  const clean = normalizeText(rawLabel).trim();
  if (clean === 'nome' || clean === 'autor' || clean === 'participante') {
    return 'Responsável';
  }
  if (clean.startsWith('responsavel')) return 'Responsável';
  if (clean.startsWith('ingrediente')) return 'Ingredientes';
  if (clean === 'cobertura') return 'Cobertura';
  if (clean === 'recheio') return 'Recheio';
  if (clean === 'calda') return 'Calda';
  if (clean.startsWith('complemento')) return 'Complementos';
  if (clean === 'formato') return 'Formato';
  if (clean.includes('preparo')) return 'Modo de preparo';
  if (clean.startsWith('instruc')) return 'Instruções';
  if (clean.includes('servir')) return 'Sugestão para servir';
  if (clean === 'escopo') return 'Escopo';
  if (clean.startsWith('requisito')) return 'Requisitos';
  if (clean.startsWith('materiai')) return 'Materiais';
  if (clean.startsWith('etapa')) return 'Etapas';
  if (clean.startsWith('observac')) return 'Observações';
  if (clean.startsWith('caracterist')) return 'Características';
  return rawLabel.trim();
}

function splitRawIntoBlocks(rawText: string): string[] {
  const lines = rawText.split(/\r?\n/);
  const entryIndices: number[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    if (ENTRY_START_REGEX.test(lines[i].trim())) {
      entryIndices.push(i);
    }
  }

  if (entryIndices.length >= 2) {
    const blocks: string[] = [];
    for (let idx = 0; idx < entryIndices.length; idx += 1) {
      const start = entryIndices[idx];
      const end =
        idx + 1 < entryIndices.length ? entryIndices[idx + 1] : lines.length;
      const chunk = lines.slice(start, end).join('\n').trim();
      if (chunk) blocks.push(chunk);
    }
    return blocks;
  }

  return rawText
    .split(/\r?\n\s*\r?\n(?=\S)/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

function formatSourceBlock(rawBlock: string): {
  formattedDetails: string;
  headerText: string;
  expectedLabels: string[];
} {
  const nonEmptyLines = rawBlock
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const outputLines: string[] = [];
  const expectedLabels: string[] = [];
  const headerLines: string[] = [];
  const unlabeledBodyLines: string[] = [];
  let seenTitleLine = false;
  let seenStructuredSection = false;

  for (let i = 0; i < nonEmptyLines.length; i += 1) {
    const line = nonEmptyLines[i];
    const labelMatch = line.match(SECTION_LABEL_REGEX);

    if (labelMatch) {
      const label = normalizeLabelName(labelMatch[1]);
      let value = labelMatch[2].trim();

      if (!value && i + 1 < nonEmptyLines.length) {
        const nextLine = nonEmptyLines[i + 1];
        if (!SECTION_LABEL_REGEX.test(nextLine)) {
          value = nextLine;
          i += 1;
        }
      }

      if (label === 'Responsável') {
        if (value) {
          headerLines.push(value);
          outputLines.push(`${label}: ${value}`);
          expectedLabels.push(label);
        }
        continue;
      }

      if (!seenStructuredSection && unlabeledBodyLines.length > 0) {
        flushUnlabeledLines(unlabeledBodyLines, outputLines, expectedLabels);
        unlabeledBodyLines.length = 0;
      }
      seenStructuredSection = true;

      if (value) {
        outputLines.push(`${label}: ${value}`);
        expectedLabels.push(label);
      }
      continue;
    }

    if (!seenTitleLine) {
      seenTitleLine = true;
      headerLines.push(line);
      continue;
    }

    if (!seenStructuredSection) {
      unlabeledBodyLines.push(line);
    } else if (outputLines.length > 0) {
      outputLines[outputLines.length - 1] =
        `${outputLines[outputLines.length - 1]} ${line}`;
    } else {
      outputLines.push(line);
    }
  }

  if (unlabeledBodyLines.length > 0) {
    flushUnlabeledLines(unlabeledBodyLines, outputLines, expectedLabels);
  }

  return {
    formattedDetails: outputLines.join('\n').trim(),
    headerText: headerLines.join(' '),
    expectedLabels,
  };
}

function flushUnlabeledLines(
  lines: string[],
  outputLines: string[],
  expectedLabels: string[]
): void {
  const looksLikeRecipe = lines.some((l) =>
    /(?:x[ií]cara|colher|ovos|farinha|a[cç][uú]car|fermento|leite|chocolate|manteiga|\bg\b|\bml\b)/i.test(
      l
    )
  );

  if (looksLikeRecipe) {
    outputLines.push(`Ingredientes: ${lines[0]}`);
    expectedLabels.push('Ingredientes');
    if (lines.length > 1) {
      outputLines.push(`Cobertura / Complementos: ${lines.slice(1).join(' | ')}`);
      expectedLabels.push('Cobertura');
    }
    return;
  }

  outputLines.push(`Detalhes: ${lines.join(' ')}`);
}

function extractRichSourceBlocks(rawText: string): SourceBlock[] {
  const rawBlocks = splitRawIntoBlocks(rawText);
  const result: SourceBlock[] = [];

  for (const rawBlock of rawBlocks) {
    const lineCount = rawBlock
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0).length;

    if (rawBlock.length < 130 || (lineCount < 3 && !RICH_CUE_REGEX.test(rawBlock))) {
      continue;
    }

    if (!RICH_CUE_REGEX.test(rawBlock)) {
      continue;
    }

    const { formattedDetails, headerText, expectedLabels } =
      formatSourceBlock(rawBlock);
    if (formattedDetails.length < 80) continue;

    result.push({
      rawBlock,
      formattedDetails,
      headerTokens: tokenize(headerText),
      allTokens: tokenize(rawBlock),
      expectedLabels,
    });
  }

  return result;
}

function scoreMatch(demand: AiDemandResult, block: SourceBlock): number {
  const titleTokens = tokenize(demand.titulo);
  const descTokens = tokenize(demand.descricaoOriginal);
  let score = 0;

  for (const token of titleTokens) {
    if (block.headerTokens.has(token)) score += 4;
    else if (block.allTokens.has(token)) score += 1.5;
  }

  for (const token of descTokens) {
    if (block.headerTokens.has(token)) score += 2;
    else if (block.allTokens.has(token)) score += 0.5;
  }

  return score;
}

function isDetailsOverSummarized(
  currentDetails: string | null,
  block: SourceBlock
): boolean {
  if (!currentDetails || currentDetails.trim().length === 0) {
    return true;
  }

  const normalizedDetails = normalizeText(currentDetails);
  if (currentDetails.trim().length < block.formattedDetails.length * 0.65) {
    return true;
  }

  const criticalLabels = ['Modo de preparo', 'Formato', 'Ingredientes', 'Sugestão para servir'];
  const missingCritical = block.expectedLabels.filter(
    (label) =>
      criticalLabels.includes(label) &&
      !normalizedDetails.includes(normalizeText(label))
  );

  return missingCritical.length >= 2;
}

export function enrichDemandsWithSourceDetails(
  rawText: string,
  demandas: AiDemandResult[]
): AiDemandResult[] {
  const sourceBlocks = extractRichSourceBlocks(rawText);
  if (sourceBlocks.length === 0) {
    return demandas;
  }

  return demandas.map((demand) => {
    let bestBlock: SourceBlock | null = null;
    let bestScore = 0;

    for (const block of sourceBlocks) {
      const score = scoreMatch(demand, block);
      if (score > bestScore) {
        bestScore = score;
        bestBlock = block;
      }
    }

    if (!bestBlock || bestScore < 4) {
      return demand;
    }

    if (!isDetailsOverSummarized(demand.detalhes, bestBlock)) {
      return demand;
    }

    return {
      ...demand,
      detalhes: bestBlock.formattedDetails,
    };
  });
}
