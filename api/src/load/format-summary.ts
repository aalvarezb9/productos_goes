import { LoadCounts, LoadSummary } from './interfaces/load-summary.interface';

const LABEL_WIDTH = 15;

function countsLine(
  label: string,
  counts: LoadCounts,
  created: string,
): string {
  return `  ${label.padEnd(LABEL_WIDTH)}${counts.created} ${created}, ${counts.existing} ya existían`;
}

/** Texto legible del resumen para quien ejecuta la carga desde la consola. */
export function formatSummary(summary: LoadSummary): string {
  const lines = [
    `Carga inicial finalizada: ${summary.totalRows} filas en el CSV`,
    countsLine('Categorías:', summary.categories, 'creadas'),
    countsLine('Subcategorías:', summary.subcategories, 'creadas'),
    countsLine('Productos:', summary.products, 'creados'),
    countsLine('Rechazadas:', summary.rejects, 'registradas'),
    countsLine('Usuarios:', summary.users, 'creados'),
  ];

  if (summary.normalized.length > 0) {
    lines.push('', `Filas normalizadas (${summary.normalized.length}):`);
    for (const { line, changes } of summary.normalized) {
      for (const change of changes) {
        lines.push(
          `  línea ${line}: ${change.field} "${change.from}" -> "${change.to}"`,
        );
      }
    }
  }

  if (summary.rejected.length > 0) {
    lines.push('', `Filas rechazadas (${summary.rejected.length}):`);
    for (const { line, reason, rawLine } of summary.rejected) {
      lines.push(`  línea ${line}: ${reason}`, `    ${rawLine}`);
    }
  }

  return lines.join('\n');
}
