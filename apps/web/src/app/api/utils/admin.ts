import sql from '@/app/api/utils/sql';

export async function isAdminRequest(request: Request): Promise<boolean> {
  return request.headers.get('x-admin-token') === process.env.ADMIN_TOKEN;
}

export async function auditLog(action: string, detail: string) {
  try {
    await sql(`INSERT INTO audit_log (action, detail) VALUES ($1,$2)`, [action, detail]);
  } catch (error) {
    console.error(error);
  }
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/"/g, ''));
  return lines.slice(1).map((line) => {
    const cells: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        cells.push(cur);
        cur = '';
      } else cur += ch;
    }
    cells.push(cur);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => (row[h] = (cells[i] || '').trim()));
    return row;
  });
}
