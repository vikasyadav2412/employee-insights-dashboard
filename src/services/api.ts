export type EmployeeRow = {
  id: string;
  name: string;
  position: string;
  office: string;
  ext: string;
  startDate: string;
  salary: string;
};

const API_ENDPOINT = 'https://backend.jotish.in/backend_dev/gettabledata.php';
const CACHE_KEY = 'employee-data-cache-v1';

function parseResponse(raw: any): EmployeeRow[] {
  const rows: unknown[] = raw?.TABLE_DATA?.data ?? [];
  if (!Array.isArray(rows)) return [];

  return rows
    .filter(Array.isArray)
    .map((row): EmployeeRow => {
      const [name, position, office, ext, startDate, salary] = row as unknown[];
      return {
        id: String(ext ?? ''),
        name: String(name ?? ''),
        position: String(position ?? ''),
        office: String(office ?? ''),
        ext: String(ext ?? ''),
        startDate: String(startDate ?? ''),
        salary: String(salary ?? ''),
      };
    });
}

export async function fetchEmployees(forceRefresh = false): Promise<EmployeeRow[]> {
  if (!forceRefresh) {
    try {
      const cached = window.localStorage.getItem(CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as EmployeeRow[];
      }
    } catch {
      // ignore cache errors
    }
  }

  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username: 'test', password: '123456' }),
  });

  const raw = await response.json();
  const parsed = parseResponse(raw);

  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage quota issues
  }

  return parsed;
}

export async function getEmployeeById(id: string): Promise<EmployeeRow | undefined> {
  const all = await fetchEmployees();
  return all.find((row) => row.id === id);
}
