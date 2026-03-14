import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getEmployeeById, EmployeeRow } from '../services/api';
import TopBar from '../components/TopBar';

export default function DetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<EmployeeRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [mergedDataUrl, setMergedDataUrl] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Load the employee record for this detail page.
  useEffect(() => {
    (async () => {
      if (!id) return;
      setLoading(true);
      const result = await getEmployeeById(id);
      if (!result) {
        setError('Employee not found');
      }
      setEmployee(result ?? null);
      setLoading(false);
    })();
  }, [id]);

  // Start camera stream
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    let stream: MediaStream | null = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoEl!.srcObject = stream;
        await videoEl!.play();
      } catch (err) {
        console.error('Camera unavailable', err);
      }
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const capturePhoto = async () => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    setCapturedDataUrl(dataUrl);
    setMergedDataUrl(null);
  };

  const clearSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const mergePhotoAndSignature = () => {
    const photoCanvas = captureCanvasRef.current;
    const signatureCanvas = signatureCanvasRef.current;
    if (!photoCanvas || !signatureCanvas) return;

    const merged = document.createElement('canvas');
    merged.width = photoCanvas.width;
    merged.height = photoCanvas.height;
    const ctx = merged.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(photoCanvas, 0, 0);
    ctx.drawImage(signatureCanvas, 0, 0);

    const mergedUrl = merged.toDataURL('image/png');
    setMergedDataUrl(mergedUrl);
    try {
      window.localStorage.setItem('employee-merged-audit-image', mergedUrl);
    } catch {
      // ignore quota errors
    }
  };

  const startDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, y);

    setIsDrawing(true);
  };

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) ctx.closePath();
    setIsDrawing(false);
  };

  const downloadMerged = () => {
    if (!mergedDataUrl) return;
    const link = document.createElement('a');
    link.href = mergedDataUrl;
    link.download = `audit-${id ?? 'unknown'}.png`;
    link.click();
  };

  const signatureInstructions = useMemo(
    () => 'Sign using your mouse or touch (press + drag) on the overlay.',
    []
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold text-slate-900">Identity Verification</h1>
            <p className="text-sm text-slate-600">
              Capture a photo, sign over it, and generate a merged audit image.
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            {loading ? (
              <div className="py-20 text-center text-slate-500">Loading employee record…</div>
            ) : error ? (
              <div className="py-20 text-center text-red-600">{error}</div>
            ) : !employee ? (
              <div className="py-20 text-center text-slate-500">Employee not found.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-sm text-slate-500">Name</div>
                  <div className="text-lg font-semibold text-slate-900">{employee.name}</div>

                  <div className="text-sm text-slate-500">Role</div>
                  <div className="text-base text-slate-800">{employee.position}</div>

                  <div className="text-sm text-slate-500">Office</div>
                  <div className="text-base text-slate-800">{employee.office}</div>

                  <div className="flex flex-wrap gap-2 pt-4">
                    <button
                      onClick={() => navigate('/list')}
                      className="rounded bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                    >
                      Back to list
                    </button>
                    <button
                      onClick={() => navigate('/analytics')}
                      className="rounded bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                    >
                      View analytics
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-slate-800">Camera</h2>
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="rounded bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        Capture
                      </button>
                    </div>

                    <div className="relative overflow-hidden rounded border border-slate-200 bg-black">
                      <video
                        ref={videoRef}
                        className="h-56 w-full object-cover"
                        playsInline
                        muted
                      />
                      <div className="pointer-events-none absolute inset-0 border border-dashed border-white/30" />
                    </div>
                  </div>

                  {capturedDataUrl ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-800">Signature</h2>
                        <button
                          type="button"
                          onClick={clearSignature}
                          className="rounded bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          Clear
                        </button>
                      </div>

                      <div className="relative">
                        <img
                          src={capturedDataUrl}
                          alt="Captured"
                          className="h-56 w-full object-cover"
                        />
                        <canvas
                          ref={signatureCanvasRef}
                          width={640}
                          height={480}
                          onPointerDown={startDrawing}
                          onPointerMove={draw}
                          onPointerUp={stopDrawing}
                          onPointerLeave={stopDrawing}
                          className="absolute inset-0 h-full w-full cursor-crosshair"
                        />
                      </div>

                      <p className="text-xs text-slate-500">{signatureInstructions}</p>

                      <button
                        type="button"
                        onClick={mergePhotoAndSignature}
                        className="w-full rounded bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                      >
                        Merge Photo + Signature
                      </button>
                    </div>
                  ) : null}

                  {mergedDataUrl ? (
                    <div className="space-y-2">
                      <h2 className="text-sm font-semibold text-slate-800">Merged Audit Image</h2>
                      <img
                        src={mergedDataUrl}
                        alt="Merged audit"
                        className="h-56 w-full rounded border border-slate-200 object-cover"
                      />
                      <button
                        type="button"
                        onClick={downloadMerged}
                        className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                      >
                        Download Image
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
