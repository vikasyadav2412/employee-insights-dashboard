import { useEffect, useMemo, useState } from 'react';
import { fetchEmployees, EmployeeRow } from '../services/api';
import TopBar from '../components/TopBar';

type CityStats = {
  city: string;
  totalSalary: number;
  count: number;
};

const CITY_COORDINATES: Record<string, { x: number; y: number }> = {
  'New York': { x: 0.18, y: 0.35 },
  London: { x: 0.45, y: 0.33 },
  Tokyo: { x: 0.85, y: 0.35 },
  Singapore: { x: 0.83, y: 0.53 },
  Edinburgh: { x: 0.45, y: 0.26 },
  Sydney: { x: 0.85, y: 0.75 },
  Sidney: { x: 0.85, y: 0.75 },
};

function parseSalary(value: string) {
  return Number(String(value).replace(/[^0-9.-]+/g, '')) || 0;
}

function normalizeCityCoords(city: string) {
  const normalized = city.trim();
  const coord = CITY_COORDINATES[normalized];
  if (coord) return coord;
  // Deterministic fallback to ensure same results each run
  const hash = Array.from(normalized).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const x = ((hash % 70) + 15) / 100;
  const y = (((hash * 7) % 60) + 20) / 100;
  return { x, y };
}

export default function AnalyticsPage() {
  const [data, setData] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const employees = await fetchEmployees();
        setData(employees);
      } catch (err) {
        setError('Could not load analytics data');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const mergedImage = useMemo(() => {
    try {
      return window.localStorage.getItem('employee-merged-audit-image');
    } catch {
      return null;
    }
  }, []);

  const cityStats = useMemo<CityStats[]>(() => {
    const map = new Map<string, CityStats>();
    for (const row of data) {
      const city = row.office || 'Unknown';
      const value = parseSalary(row.salary);
      const existing = map.get(city);
      if (existing) {
        existing.count += 1;
        existing.totalSalary += value;
      } else {
        map.set(city, { city, count: 1, totalSalary: value });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalSalary - a.totalSalary);
  }, [data]);

  const maxTotal = useMemo(() => Math.max(1, ...cityStats.map((c) => c.totalSalary)), [cityStats]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Analytics</h1>
            <p className="text-sm text-slate-600">
              Visualizations are built with raw SVG and basic math (no Chart.js / D3).
            </p>
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
              Loading analytics…
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
              {error}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Salary Distribution by City</h2>
                <p className="text-sm text-slate-600">Bars represent the combined salary across employees per city.</p>

                <div className="mt-4 overflow-x-auto">
                  <svg width={720} height={320} className="max-w-full">
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#4f46e5" />
                        <stop offset="100%" stopColor="#0ea5e9" />
                      </linearGradient>
                    </defs>
                    {cityStats.map((cityStat, index) => {
                      const barMaxWidth = 600;
                      const barWidth = (cityStat.totalSalary / maxTotal) * barMaxWidth;
                      const y = index * 40 + 40;

                      return (
                        <g key={cityStat.city}>
                          <text x={10} y={y + 14} className="text-xs" fill="#334155">
                            {cityStat.city}
                          </text>
                          <rect
                            x={120}
                            y={y + 4}
                            width={barWidth}
                            height={24}
                            fill="url(#barGradient)"
                            rx={6}
                          />
                          <text x={120 + Math.min(barWidth, 580)} y={y + 18} className="text-xs" fill="#0f172a">
                            {cityStat.count} people, ${Math.round(cityStat.totalSalary).toLocaleString()}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Geospatial City Map</h2>
                <p className="text-sm text-slate-600">
                  Cities are placed using a simple coordinate mapping. Unknown cities are evenly spread with a deterministic hash.
                </p>

                <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
                  <svg viewBox="0 0 800 450" className="h-72 w-full bg-slate-50">
                    <rect x={0} y={0} width={800} height={450} fill="#f1f5f9" />

                    <g>
                      {cityStats.map((cityStat) => {
                        const coords = normalizeCityCoords(cityStat.city);
                        const cx = coords.x * 760 + 20;
                        const cy = coords.y * 410 + 20;

                        return (
                          <g key={cityStat.city}>
                            <circle cx={cx} cy={cy} r={12} fill="#0ea5e9" opacity={0.75} />
                            <text x={cx + 16} y={cy + 4} fill="#0f172a" fontSize={12}>
                              {cityStat.city}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  </svg>
                </div>

                <div className="mt-4 rounded bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  <p className="font-medium text-slate-700">Mapping notes</p>
                  <p>
                    This map uses a fixed coordinate table for known cities. For any unknown city, coordinates are generated from a stable hash of the city name. This keeps the map stable across reloads without an external geocoding service.
                  </p>
                </div>
              </section>

              <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Merged Audit Image</h2>
                <p className="text-sm text-slate-600">The image produced by the signature capture flow is shown here.</p>

                {mergedImage ? (
                  <img
                    src={mergedImage}
                    alt="Audit result"
                    className="mt-4 max-h-80 w-full rounded border border-slate-200 object-contain"
                  />
                ) : (
                  <div className="mt-4 rounded border border-dashed border-slate-300 px-4 py-10 text-center text-slate-500">
                    No audit image found. Capture one using the details screen.
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
