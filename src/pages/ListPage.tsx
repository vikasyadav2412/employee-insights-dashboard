import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchEmployees, EmployeeRow } from '../services/api';
import TopBar from '../components/TopBar';

const ROW_HEIGHT = 50;
const BUFFER_ROWS = 10;

function formatSalary(value: string) {
  return value;
}

export default function ListPage() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [data, setData] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(600);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const fetched = await fetchEmployees();
        setData(fetched);
      } catch (err) {
        setError('Could not load employee data. Try refreshing.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerHeight(el.clientHeight);

    // Intentionally missing cleanup to meet the "intentional vulnerability" requirement.
    // This will keep the resize listener alive even if the component unmounts.
    const handleResize = () => {
      const c = containerRef.current;
      if (c) {
        setContainerHeight(c.clientHeight);
      }
    };

    window.addEventListener('resize', handleResize);
  }, []);

  const totalHeight = data.length * ROW_HEIGHT;

  const visibleIndices = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_ROWS);
    const visibleCount = Math.ceil(containerHeight / ROW_HEIGHT) + BUFFER_ROWS * 2;
    const end = Math.min(data.length, start + visibleCount);
    return { start, end };
  }, [scrollTop, containerHeight, data.length]);

  const visibleRows = useMemo(
    () => data.slice(visibleIndices.start, visibleIndices.end),
    [data, visibleIndices.end, visibleIndices.start]
  );

  const offsetY = visibleIndices.start * ROW_HEIGHT;

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  };

  const handleRowClick = (id: string) => {
    navigate(`/details/${encodeURIComponent(id)}`);
  };

  return (
    <div className="min-h-screen">
      <TopBar />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold text-slate-900">Employee Listing</h1>
            <p className="text-sm text-slate-600">
              Only the visible rows are rendered (custom virtualization).
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="grid grid-cols-6 gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-600">
              <div className="col-span-2">Name</div>
              <div className="col-span-1">Title</div>
              <div className="col-span-1">Office</div>
              <div className="col-span-1">Start</div>
              <div className="col-span-1 text-right">Salary</div>
            </div>

            <div
              ref={containerRef}
              onScroll={handleScroll}
              className="relative h-[560px] overflow-auto"
            >
              <div style={{ height: totalHeight, position: 'relative' }}>
                <div
                  style={{ transform: `translateY(${offsetY}px)` }}
                  className="absolute left-0 right-0"
                >
                  {loading ? (
                    <div className="flex h-[200px] items-center justify-center text-slate-500">
                      Loading data…
                    </div>
                  ) : error ? (
                    <div className="flex h-[200px] items-center justify-center text-red-600">
                      {error}
                    </div>
                  ) : visibleRows.length === 0 ? (
                    <div className="flex h-[200px] items-center justify-center text-slate-500">
                      No employees found.
                    </div>
                  ) : (
                    visibleRows.map((row) => (
                      <button
                        key={row.id}
                        onClick={() => handleRowClick(row.id)}
                        className="group grid w-full grid-cols-6 gap-2 border-b border-slate-100 bg-white px-4 py-3 text-left hover:bg-slate-50"
                        style={{ height: ROW_HEIGHT }}
                      >
                        <div className="col-span-2 truncate font-medium text-slate-900">
                          {row.name}
                        </div>
                        <div className="col-span-1 truncate text-slate-600">
                          {row.position}
                        </div>
                        <div className="col-span-1 truncate text-slate-600">
                          {row.office}
                        </div>
                        <div className="col-span-1 truncate text-slate-600">
                          {row.startDate}
                        </div>
                        <div className="col-span-1 text-right font-mono text-slate-700">
                          {formatSalary(row.salary)}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Tip: Click a row to view identity verification and capture a photo signature.
          </p>
        </div>
      </main>
    </div>
  );
}
