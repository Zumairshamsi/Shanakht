import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, FileSearch, ListChecks, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { HeroPreview } from '../components/HeroPreview';
import { SAMPLE_CASES } from '../data/sampleCases';

const STEPS = [
  {
    icon: UserRoundCheck,
    title: 'Add reference images',
    text: 'Keep a few authentic photos of the person in your reference set, so every check has a baseline to compare against',
  },
  {
    icon: FileSearch,
    title: 'Check the suspect file',
    text: 'Upload the image, video or voice note separately. It runs through visual, temporal or acoustic detectors',
  },
  {
    icon: ListChecks,
    title: 'Read the evidence',
    text: 'See flagged regions, moments on a timeline and every detector score behind the verdict',
  },
];

const MODALITIES = [
  {
    name: 'Images',
    formats: 'PNG, JPG, WEBP, AVIF',
    signals: 'Diffusion and GAN upsampling patterns, sensor noise, lighting and reflections, EXIF and C2PA credentials, match with references',
  },
  {
    name: 'Video',
    formats: 'MP4, WEBM, MOV',
    signals: 'Facial landmark flicker between frames, lip-sync offset, double-compression residuals',
  },
  {
    name: 'Audio',
    formats: 'WAV, MP3, M4A, OGG',
    signals: 'Neural vocoder phase artifacts, pitch and breathing cadence, room noise continuity',
  },
];

function scoreDot(score: number) {
  if (score >= 65) return 'bg-bad';
  if (score > 32) return 'bg-warn';
  return 'bg-ok';
}

export function HomePage() {
  const { hash } = useLocation();

  // Header links like /#cases scroll to the matching section
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <div>
      {/* Hero: engraved scene, headline on the calm paper to the left */}
      <section className="relative isolate overflow-hidden bg-paper">
        <img
          src="/images/hero-mirror.webp"
          alt="Engraving of a woman at a mirror whose reflection is subtly different from her"
          className="hero-scene hidden md:block absolute inset-0 -z-10 w-full h-full object-cover object-[70%_center]"
        />
        <div className="mx-auto max-w-[1216px] px-6 md:px-16 pt-32 pb-12 md:min-h-[780px] md:pt-24 md:pb-24 flex flex-col justify-center rise">
          <div className="max-w-[560px] flex flex-col items-start gap-6">
            <h1 className="font-display text-[52px] md:text-[84px] leading-[0.98] tracking-[-0.01em] text-accent-ink">
              Is it really them, or is it AI?
            </h1>
            <p className="max-w-[440px] text-[17px] md:text-[19px] leading-[1.5] text-fg-2">
              Compare a suspicious photo, video or voice note with your own reference images, and see the evidence behind every verdict
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/login?mode=register" className="btn btn-lg btn-primary">
                Create account
              </Link>
              <Link to="/how-it-works" className="btn btn-lg btn-secondary">
                See how it works
              </Link>
            </div>
          </div>
        </div>
        <img
          src="/images/hero-mirror.webp"
          alt=""
          className="md:hidden w-full aspect-[4/3] object-cover object-[72%_center] hero-scene"
        />
      </section>

      <section className="relative">
        <div className="mx-auto max-w-[1040px] px-4 md:px-8 md:-mt-12 h-[420px] md:h-[520px] overflow-hidden fade-bottom">
          <HeroPreview />
        </div>
      </section>

      {/* Flow */}
      <section className="mx-auto max-w-[1216px] px-6 md:px-16 pt-8 md:pt-12">
        <hr className="divider-fade max-w-[872px] mx-auto" />
        <div className="mt-20 md:mt-24 flex flex-col items-center text-center gap-4">
          <h2 className="font-display text-[40px] md:text-[56px] leading-[1.02] tracking-[-0.01em] max-w-[720px]">
            Your references stay apart from what you check
          </h2>
          <p className="text-[17px] md:text-[20px] text-fg-2 max-w-[560px]">
            Three steps from a file you doubt to a verdict you can explain
          </p>
        </div>
        <div className="mt-16 grid gap-12 md:grid-cols-3 max-w-[1000px] mx-auto">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col items-center text-center gap-3">
              <span className="w-10 h-10 rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--line)] flex items-center justify-center text-accent-ink">
                <Icon size={18} strokeWidth={1.5} />
              </span>
              <h3 className="mt-1 text-[17px] font-medium">{title}</h3>
              <p className="text-[15px] leading-[1.4] text-fg-2 max-w-[300px]">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Modalities */}
      <section id="inspects" className="scroll-mt-28 mx-auto max-w-[1000px] px-6 md:px-8 pt-24 md:pt-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-[36px] md:text-[44px] leading-[1.05]">
              What Shanakht inspects
            </h2>
            <p className="text-[15px] text-fg-2">Separate detectors for visual, temporal and acoustic media</p>
          </div>
          <Link to="/how-it-works" className="inline-flex items-center gap-1 text-[14px] text-fg-2 hover:text-fg transition-colors">
            Methodology
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <div className="panel overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[12px] text-fg-3 border-b border-line">
                <th className="font-normal h-10 px-5 w-32">Media</th>
                <th className="font-normal h-10 px-5 w-48 hidden sm:table-cell">Formats</th>
                <th className="font-normal h-10 px-5">Signals</th>
              </tr>
            </thead>
            <tbody>
              {MODALITIES.map((m) => (
                <tr key={m.name} className="border-b border-line last:border-0 align-top">
                  <td className="px-5 py-4 text-[15px] font-medium">{m.name}</td>
                  <td className="px-5 py-4 font-mono text-[12px] text-fg-3 hidden sm:table-cell">{m.formats}</td>
                  <td className="px-5 py-4 text-[14px] leading-[1.5] text-fg-2">{m.signals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Known cases */}
      <section id="cases" className="scroll-mt-28 mx-auto max-w-[1000px] px-6 md:px-8 pt-24 md:pt-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-[36px] md:text-[44px] leading-[1.05]">
              Try it on a known case
            </h2>
            <p className="text-[15px] text-fg-2">Sign in to open each one as a full report</p>
          </div>
          <Link to="/login" className="inline-flex items-center gap-1 text-[14px] text-fg-2 hover:text-fg transition-colors">
            Sign in
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
        </div>
        <ul className="panel divide-y divide-line overflow-hidden">
          {SAMPLE_CASES.slice(0, 4).map((item) => (
            <li key={item.id}>
              <Link
                to={`/app/${item.id}`}
                className="group flex items-center gap-4 px-5 h-16 hover:bg-fg/[0.03] transition-colors"
              >
                <span className="w-12 font-mono text-[12px] text-fg-3 capitalize shrink-0">{item.modality}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] text-fg truncate">{item.title}</span>
                  <span className="block text-[13px] text-fg-3 truncate">{item.keyArtifact}</span>
                </span>
                <span className="flex items-center gap-2 font-mono text-[13px] tabular-nums text-fg-2 shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${scoreDot(item.syntheticProbability)}`} />
                  {item.syntheticProbability}% AI
                </span>
                <ArrowRight size={16} strokeWidth={1.5} className="text-fg-3 group-hover:text-fg transition-colors shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Privacy */}
      <section id="privacy" className="scroll-mt-28 mx-auto max-w-[1000px] px-6 md:px-8 py-24 md:py-32">
        <div className="flex flex-col items-center text-center gap-4">
          <span className="w-10 h-10 rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--line)] flex items-center justify-center text-accent-ink">
            <ShieldCheck size={18} strokeWidth={1.5} />
          </span>
          <h2 className="font-display text-[36px] md:text-[44px] leading-[1.05]">
            Nothing leaves your browser
          </h2>
          <p className="text-[15px] leading-[1.5] text-fg-2 max-w-[520px]">
            Files are hashed and inspected on your device. Reports and reference images stay in this browser's local storage, and you can clear them at any time.
          </p>
        </div>
      </section>
    </div>
  );
}
