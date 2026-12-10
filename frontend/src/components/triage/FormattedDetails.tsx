import styles from './FormattedDetails.module.css';

interface ParsedDetailLine {
  label: string | null;
  content: string;
}

const LABELED_LINE_REGEX = /^([^:.!?]{2,42}):\s*(.+)$/;

function parseDetailLines(text: string): ParsedDetailLine[] {
  const rawLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const parsed: ParsedDetailLine[] = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];

    if (line.endsWith(':') && line.length <= 42 && i + 1 < rawLines.length) {
      const nextLine = rawLines[i + 1];
      if (!nextLine.endsWith(':')) {
        parsed.push({
          label: line.slice(0, -1).trim(),
          content: nextLine,
        });
        i += 1;
        continue;
      }
    }

    const match = line.match(LABELED_LINE_REGEX);
    if (match) {
      parsed.push({
        label: match[1].trim(),
        content: match[2].trim(),
      });
    } else {
      parsed.push({
        label: null,
        content: line,
      });
    }
  }

  return parsed;
}

interface FormattedDetailsProps {
  text: string;
  compact?: boolean;
}

export function FormattedDetails({
  text,
  compact = false,
}: FormattedDetailsProps) {
  const sections = parseDetailLines(text);

  return (
    <div
      className={`${styles.container} ${compact ? styles.compact : ''}`}
    >
      {sections.map((section, idx) => (
        <div key={`${section.label ?? 'line'}-${idx}`} className={styles.row}>
          {section.label && (
            <strong className={styles.label}>{section.label}:</strong>
          )}{' '}
          <span className={styles.content}>{section.content}</span>
        </div>
      ))}
    </div>
  );
}
