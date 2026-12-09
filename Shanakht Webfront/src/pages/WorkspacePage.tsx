import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Plus, X } from 'lucide-react';
import { Dropzone } from '../components/Dropzone';
import { ForensicReportView } from '../components/ForensicReportView';
import { ScanPipeline } from '../components/ScanPipeline';
import { Viewfinder } from '../components/Viewfinder';
import { useAuth } from '../context/AuthContext';
import { SAMPLE_CASES, getSampleCaseById } from '../data/sampleCases';
import { analyzeUploadedFile, ScanProgressUpdate } from '../services/forensicAnalyzer';
import { getHistoryEntryById, saveReportToHistory } from '../services/historyStorage';
import { ForensicReport } from '../types/forensics';

const MAX_REFERENCES = 8;

function scoreDot(score: number) {
  if (score >= 65) return 'bg-bad';
  if (score > 32) return 'bg-warn';
  return 'bg-ok';
}

export function WorkspacePage() {
  const { caseId } = useParams<{ caseId?: string }>();
  const navigate = useNavigate();
  const {
    referenceImages,
    addReferenceImages,
    removeReferenceImage,
    isConfigured,
  } = useAuth();

  const refInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  const [report, setReport] = useState<ForensicReport | null>(null);
  const [scanningFile, setScanningFile] = useState<string | null>(null);
  const [progress, setProgress] = useState<ScanProgressUpdate>({ stepIndex: 0, percent: 0, label: '', logLine: '' });
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refError, setRefError] = useState<string | null>(null);
  const [addingRefs, setAddingRefs] = useState(false);

  const cleanupObjectUrl = () => {
    if (activeObjectUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  };

  useEffect(() => () => cleanupObjectUrl(), []);

  const runSuspectAnalysis = useCallback(
    async (file: File) => {
      cleanupObjectUrl();
      setError(null);
      setReport(null);
      setScanningFile(file.name);
      setLogs([
        `Queued ${file.name}`,
        referenceImages.length > 0
          ? `Comparing with ${referenceImages.length} reference image${referenceImages.length > 1 ? 's' : ''}`
          : 'No reference images enrolled',
      ]);
      setProgress({ stepIndex: 0, percent: 8, label: '', logLine: '' });

      try {
        const result = await analyzeUploadedFile(
          file,
          (update) => {
            setProgress(update);
            setLogs((prev) => (prev[prev.length - 1] === update.logLine ? prev : [...prev, update.logLine]));
          },
          referenceImages.length
        );
        if (result.mediaUrl?.startsWith('blob:')) activeObjectUrlRef.current = result.mediaUrl;
        saveReportToHistory(result);
        setReport(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'This file could not be analyzed');
      } finally {
        setScanningFile(null);
      }
    },
    [referenceImages.length]
  );

  const handleSuspectSelected = useCallback(
    (file: File) => {
      if (file.type.startsWith('image/')) {
        if (!isConfigured) {
          setError(
            'This demo build keeps references in your browser, so live image identity checks need Supabase. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, analyze audio, or open a sample case below.'
          );
          return;
        }
        if (referenceImages.length === 0) {
          setError('Add at least one reference photo before checking an image.');
          return;
        }
      }
      void runSuspectAnalysis(file);
    },
    [isConfigured, referenceImages.length, runSuspectAnalysis]
  );

  useEffect(() => {
    if (!caseId) return;
    cleanupObjectUrl();
    setScanningFile(null);
    const sample = getSampleCaseById(caseId);
    if (sample) {
      setError(null);
      setReport(sample.report);
      saveReportToHistory(sample.report);
      return;
    }
    const entry = getHistoryEntryById(caseId);
    if (entry) {
      setError(null);
      setReport(entry.report);
      return;
    }
    setError('This report is no longer in your history');
  }, [caseId]);

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setAddingRefs(true);
    setRefError(null);
    try {
      await addReferenceImages(files);
    } catch (err) {
      setRefError(err instanceof Error ? err.message : 'Could not upload the reference images.');
    } finally {
      setAddingRefs(false);
      e.target.value = '';
    }
  };

  const handleReset = () => {
    cleanupObjectUrl();
    setReport(null);
    setError(null);
    setScanningFile(null);
    if (caseId) navigate('/app');
  };

  const refCount = referenceImages.length;

  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-8 py-8 flex flex-col gap-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[36px] leading-[1.05]">Verify content</h1>
          <p className="text-[14px] text-fg-2">Add reference images, then check a suspect file against them</p>
        </div>
      </header>

      {!report && !scanningFile && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
          {/* References */}
          <section className="panel" aria-labelledby="refs-title">
            <div className="h-14 px-5 flex items-center justify-between border-b border-line">
              <h2 id="refs-title" className="text-[15px] font-medium">
                References
              </h2>
              <span className="font-mono text-[12px] text-fg-3 tabular-nums">
                {refCount} of {MAX_REFERENCES}
              </span>
            </div>

            <div className="p-5 flex flex-col gap-5">
              <p className="text-[14px] leading-[1.5] text-fg-2">
                Authentic photos of the person you want to verify.{' '}
                {isConfigured
                  ? 'They are enrolled in your private account and used as the identity baseline.'
                  : 'Demo mode stores them in this browser only; live image checks need Supabase.'}
              </p>

              <input
                ref={refInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => void handleReferenceUpload(e)}
              />

              {refError && (
                <p role="alert" className="flex items-center gap-2 text-[13px] text-bad">
                  <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
                  {refError}
                </p>
              )}

              {refCount === 0 ? (
                <div className="rounded-xl border border-dashed border-line-strong px-6 py-10 flex flex-col items-center text-center gap-4">
                  <Viewfinder size={10} inset={-4}>
                    <div className="w-14 h-14 rounded-lg bg-fg/[0.05]" />
                  </Viewfinder>
                  <div className="flex flex-col gap-1">
                    <p className="text-[15px] font-medium">No references yet</p>
                    <p className="text-[13px] text-fg-2 max-w-[280px]">
                      {isConfigured
                        ? 'Required for image checks. Add clear, recent, front-facing photos (JPEG, PNG or WebP, up to 8 MB each).'
                        : 'Add photos to preview the flow. Live image identity checks need Supabase; audio checks and sample cases work now.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" onClick={() => refInputRef.current?.click()} className="btn btn-sm btn-secondary" disabled={addingRefs}>
                      <Plus size={16} strokeWidth={1.5} />
                      Add images
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="grid grid-cols-3 gap-x-4 gap-y-6 pt-2">
                  {referenceImages.map((ref) => (
                    <li key={ref.id} className="group flex flex-col gap-2 min-w-0">
                      <Viewfinder size={10} inset={-4}>
                        <div className="relative aspect-square rounded-lg overflow-hidden bg-canvas">
                          <img src={ref.dataUrl} alt={ref.name} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => void removeReferenceImage(ref.id)}
                            aria-label={`Remove ${ref.name}`}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-canvas/85 text-fg-2 hover:text-fg flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                          >
                            <X size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      </Viewfinder>
                      <div className="min-w-0">
                        <p className="text-[12px] text-fg truncate">{ref.name}</p>
                        <p className="font-mono text-[11px] text-fg-3 tabular-nums">
                          {ref.width && ref.height ? `${ref.width} × ${ref.height}` : 'Stored in vault'}
                        </p>
                      </div>
                    </li>
                  ))}
                  {refCount < MAX_REFERENCES && (
                    <li className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => refInputRef.current?.click()}
                        disabled={addingRefs}
                        className="aspect-square rounded-lg border border-dashed border-line-strong text-fg-3 hover:text-fg hover:bg-fg/[0.03] flex items-center justify-center transition-colors cursor-pointer"
                        aria-label="Add reference images"
                      >
                        <Plus size={18} strokeWidth={1.5} />
                      </button>
                      <p className="text-[12px] text-fg-3">{addingRefs ? 'Adding' : 'Add more'}</p>
                    </li>
                  )}
                </ul>
              )}
            </div>
          </section>

          {/* Suspect content */}
          <section className="panel" aria-labelledby="suspect-title">
            <div className="h-14 px-5 flex items-center justify-between border-b border-line">
              <h2 id="suspect-title" className="text-[15px] font-medium">
                Suspect content
              </h2>
              <span className="text-[13px] text-fg-3">
                {refCount > 0
                  ? `Compared with ${refCount} reference${refCount > 1 ? 's' : ''}`
                  : isConfigured
                    ? 'Add references for image checks'
                    : 'Audio checks and sample cases'}
              </span>
            </div>

            <div className="p-5 flex flex-col gap-6">
              <Dropzone onFileSelected={handleSuspectSelected} />

              {error && (
                <p role="alert" className="flex items-center gap-2 text-[13px] text-bad">
                  <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-2">
                <p className="text-[13px] text-fg-2">Or open a known case</p>
                <ul className="rounded-xl border border-line divide-y divide-line overflow-hidden">
                  {SAMPLE_CASES.slice(0, 4).map((sample) => (
                    <li key={sample.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/${sample.id}`)}
                        className="group w-full h-12 px-4 flex items-center gap-4 text-left hover:bg-fg/[0.03] transition-colors cursor-pointer"
                      >
                        <span className="w-12 font-mono text-[12px] text-fg-3 capitalize shrink-0">{sample.modality}</span>
                        <span className="flex-1 min-w-0 text-[14px] text-fg truncate">{sample.title}</span>
                        <span className="flex items-center gap-2 font-mono text-[12px] text-fg-2 tabular-nums shrink-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${scoreDot(sample.syntheticProbability)}`} />
                          {sample.syntheticProbability}%
                        </span>
                        <ArrowRight size={16} strokeWidth={1.5} className="text-fg-3 group-hover:text-fg transition-colors shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      )}

      {scanningFile && <ScanPipeline fileName={scanningFile} progress={progress} logs={logs} />}

      {report && !scanningFile && <ForensicReportView report={report} onReset={handleReset} />}
    </div>
  );
}
