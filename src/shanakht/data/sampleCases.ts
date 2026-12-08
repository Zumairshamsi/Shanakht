import { SampleCase } from '../types/forensics';

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Sample media drawn as cobalt line engravings on paper, to match the product's illustration style
const INK = '#2946d6';
const HATCH = `
    <pattern id="h1" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="5" stroke="${INK}" stroke-width="1.1"/></pattern>
    <pattern id="h2" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><line x1="0" y1="0" x2="0" y2="3" stroke="${INK}" stroke-width="1.2"/></pattern>
    <pattern id="h3" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(80)"><line x1="0" y1="0" x2="0" y2="8" stroke="${INK}" stroke-width="0.6"/></pattern>`;

const PORTRAIT_AI_SVG = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
  <defs>${HATCH}</defs>
  <rect width="640" height="420" fill="#e6eaf4"/>
  <rect width="640" height="420" fill="url(#h3)" opacity="0.5"/>
  <path d="M190 420 C195 335, 245 305, 320 305 C395 305, 445 335, 450 420 Z" fill="url(#h1)" stroke="${INK}" stroke-width="2"/>
  <ellipse cx="320" cy="195" rx="76" ry="96" fill="#f4f6fb" stroke="${INK}" stroke-width="2"/>
  <path d="M262 250 C280 285, 360 285, 378 250" fill="none" stroke="${INK}" stroke-width="1.2" opacity="0.6"/>
  <path d="M244 175 C244 95, 396 95, 396 175 C382 128, 258 128, 244 175 Z" fill="url(#h2)" stroke="${INK}" stroke-width="2"/>
  <ellipse cx="290" cy="185" rx="12" ry="7" fill="none" stroke="${INK}" stroke-width="1.6"/>
  <ellipse cx="350" cy="185" rx="12" ry="7" fill="none" stroke="${INK}" stroke-width="1.6"/>
  <circle cx="290" cy="185" r="5" fill="${INK}"/>
  <circle cx="350" cy="185" r="5" fill="${INK}"/>
  <circle cx="292" cy="183" r="1.8" fill="#ffffff"/>
  <circle cx="352" cy="186" r="1.2" fill="#ffffff"/>
  <path d="M320 195 L314 222 L324 224" fill="none" stroke="${INK}" stroke-width="1.4"/>
  <path d="M296 240 Q320 252 344 240" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>
`);

const STREET_REAL_SVG = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
  <defs>${HATCH}</defs>
  <rect width="640" height="420" fill="#e6eaf4"/>
  <rect width="640" height="300" fill="url(#h3)" opacity="0.35"/>
  <circle cx="520" cy="64" r="24" fill="#f4f6fb" stroke="${INK}" stroke-width="1.5"/>
  <rect x="40" y="110" width="110" height="190" fill="url(#h1)" stroke="${INK}" stroke-width="1.5"/>
  <rect x="170" y="75" width="130" height="225" fill="url(#h2)" stroke="${INK}" stroke-width="1.5"/>
  <rect x="330" y="130" width="95" height="170" fill="url(#h1)" stroke="${INK}" stroke-width="1.5"/>
  <rect x="455" y="95" width="145" height="205" fill="url(#h2)" stroke="${INK}" stroke-width="1.5"/>
  <g fill="#f4f6fb" stroke="${INK}">
    <rect x="62" y="140" width="22" height="30"/><rect x="104" y="140" width="22" height="30"/>
    <rect x="196" y="110" width="26" height="34"/><rect x="246" y="110" width="26" height="34"/>
    <rect x="480" y="130" width="28" height="36"/><rect x="540" y="130" width="28" height="36"/>
  </g>
  <line x1="0" y1="300" x2="640" y2="300" stroke="${INK}" stroke-width="2"/>
  <line x1="0" y1="350" x2="640" y2="350" stroke="${INK}" stroke-dasharray="18 14" stroke-width="2"/>
</svg>
`);

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'case-portrait-ai',
    title: 'Executive profile portrait (diffusion)',
    subtitle: 'Identity impersonation risk',
    scenarioTag: 'Synthetic portrait',
    modality: 'image',
    verdict: 'synthetic',
    syntheticProbability: 91,
    thumbnailType: 'portrait-ai',
    description:
      'High-resolution headshot used in a fraudulent executive LinkedIn profile. Exhibits latent diffusion upsampling periodicity and asymmetric corneal catchlights.',
    keyArtifact: '2D-FFT upsampling grid & asymmetric eye reflections',
    report: {
      id: 'sample_case-portrait-ai',
      caseId: 'case-portrait-ai',
      isSample: true,
      title: 'executive_headshot_v4.png',
      modality: 'image',
      verdict: 'synthetic',
      syntheticProbability: 91,
      confidenceInterval: '±2.8%',
      referenceCountUsed: 0,
      summary:
        'High likelihood of AI generation (91% synthetic probability). Strong diffusion decoder frequency artifacts, asymmetric corneal reflections, and missing camera provenance.',
      recommendation:
        'Do not trust this profile image as proof of identity. Request live video verification or secondary identity confirmation.',
      analyzedAt: '2025-02-18T14:22:00.000Z',
      processingTimeMs: 1420,
      mediaUrl: PORTRAIT_AI_SVG,
      anomalyRegions: [
        {
          id: 'reg-eye',
          label: 'Periorbital catchlight asymmetry',
          xPercent: 39,
          yPercent: 36,
          widthPercent: 22,
          heightPercent: 14,
          severity: 'high',
          description: 'Left and right corneal reflections indicate conflicting virtual light sources.',
        },
        {
          id: 'reg-hair',
          label: 'Hairline blending boundary',
          xPercent: 34,
          yPercent: 21,
          widthPercent: 32,
          heightPercent: 14,
          severity: 'medium',
          description: 'Over-smoothed high-frequency hair strands merge unnaturally into background bokeh.',
        },
      ],
      signals: [
        {
          id: 's1',
          category: 'Frequency spectrum',
          title: 'Diffusion upsampling grid',
          status: 'flagged',
          score: 94,
          metricLabel: 'Spectral peak ratio: 0.89',
          technicalDetail: 'Strong periodic energy peaks in 2D-FFT radial bands matching latent diffusion decoders.',
          plainExplanation: 'Microscopic pixel patterns show mathematical repetition typical of AI image generators.',
        },
        {
          id: 's2',
          category: 'Geometry & lighting',
          title: 'Corneal specular coherence',
          status: 'flagged',
          score: 88,
          metricLabel: 'Catchlight vector Δ: 27°',
          technicalDetail: 'Specular highlights in left and right irises fail to converge on a single physical light source.',
          plainExplanation: 'The reflections in both eyes do not match the same lighting environment.',
        },
        {
          id: 's3',
          category: 'Provenance',
          title: 'EXIF & C2PA content credentials',
          status: 'flagged',
          score: 85,
          metricLabel: 'EXIF stripped',
          technicalDetail: 'No camera hardware tags, lens profile, or C2PA cryptographic signature present.',
          plainExplanation: 'No verified camera metadata was found in this image.',
        },
      ],
      metadata: {
        fileName: 'executive_headshot_v4.png',
        fileSizeBytes: 2481920,
        mimeType: 'image/png',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        width: 1024,
        height: 1024,
        c2paStatus: 'missing',
        exifSummary: 'Camera make/model absent; PNG tEXt chunk stripped.',
      },
    },
  },
  {
    id: 'case-street-real',
    title: 'City street photojournalism (DSLR)',
    subtitle: 'Authentic human capture',
    scenarioTag: 'Verified photo',
    modality: 'image',
    verdict: 'authentic',
    syntheticProbability: 9,
    thumbnailType: 'street-real',
    description:
      'Unedited street photograph captured on a full-frame mirrorless camera. Natural photon shot-noise, consistent optical depth of field, and intact EXIF headers.',
    keyArtifact: 'Consistent PRNU sensor noise & natural MTF roll-off',
    report: {
      id: 'sample_case-street-real',
      caseId: 'case-street-real',
      isSample: true,
      title: 'downtown_morning_raw_export.jpg',
      modality: 'image',
      verdict: 'authentic',
      syntheticProbability: 9,
      confidenceInterval: '±2.1%',
      referenceCountUsed: 0,
      summary:
        'High confidence of authentic human photography (91% authenticity score). Sensor noise distribution, optical geometry, and EXIF provenance are consistent with physical capture.',
      recommendation:
        'No synthetic manipulation indicators detected. Safe to treat as consistent with genuine camera capture.',
      analyzedAt: '2025-02-18T11:05:00.000Z',
      processingTimeMs: 1180,
      mediaUrl: STREET_REAL_SVG,
      anomalyRegions: [],
      signals: [
        {
          id: 's1',
          category: 'Sensor forensics',
          title: 'PRNU sensor noise uniformity',
          status: 'passed',
          score: 8,
          metricLabel: 'Noise variance Δ: 0.04',
          technicalDetail: 'Uniform CMOS photon shot-noise distribution across highlights and shadows.',
          plainExplanation: 'Natural camera grain is consistent across every part of the photo.',
        },
        {
          id: 's2',
          category: 'Frequency spectrum',
          title: 'Optical MTF decay',
          status: 'passed',
          score: 11,
          metricLabel: 'Spectral peak ratio: 0.14',
          technicalDetail: 'Smooth high-frequency roll-off without GAN or diffusion checkerboard periodicity.',
          plainExplanation: 'Fine details match a real glass camera lens.',
        },
        {
          id: 's3',
          category: 'Provenance',
          title: 'EXIF & C2PA content credentials',
          status: 'passed',
          score: 7,
          metricLabel: 'C2PA verified',
          technicalDetail: 'Intact camera hardware metadata and valid cryptographic capture manifest.',
          plainExplanation: 'Verified camera metadata and content credentials are intact.',
        },
      ],
      metadata: {
        fileName: 'downtown_morning_raw_export.jpg',
        fileSizeBytes: 4120540,
        mimeType: 'image/jpeg',
        sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        width: 4032,
        height: 3024,
        c2paStatus: 'verified',
        exifSummary: '35mm f/2.8, ISO 200, 1/500s — consistent quantization tables.',
      },
    },
  },
  {
    id: 'case-video-lipsync',
    title: 'Press briefing lip-sync deepfake',
    subtitle: 'Misinformation & disinformation',
    scenarioTag: 'Lip-sync manipulation',
    modality: 'video',
    verdict: 'synthetic',
    syntheticProbability: 87,
    thumbnailType: 'video-lipsync',
    description:
      '14-second news clip where the speaker’s lower face was re-animated to deliver fabricated remarks. Temporal jawline flicker and phoneme-viseme lag detected.',
    keyArtifact: 'Jawline landmark jitter & 72ms lip-sync offset',
    report: {
      id: 'sample_case-video-lipsync',
      caseId: 'case-video-lipsync',
      isSample: true,
      title: 'press_briefing_clip_edited.mp4',
      modality: 'video',
      verdict: 'synthetic',
      syntheticProbability: 87,
      confidenceInterval: '±3.6%',
      referenceCountUsed: 0,
      summary:
        'High likelihood of facial re-enactment / lip-sync manipulation (87% synthetic probability). Significant temporal texture drift around the mouth and jaw between 3.2s and 10.4s.',
      recommendation:
        'Do not amplify or share this clip. Cross-check with the official broadcast archive.',
      analyzedAt: '2025-02-17T19:40:00.000Z',
      processingTimeMs: 2140,
      timelineCurve: [22, 26, 38, 74, 89, 92, 85, 88, 91, 79, 84, 90, 93, 88, 76, 45, 31, 28, 34, 62, 78, 82, 71, 40],
      timelineMarkers: [
        {
          id: 'vm-1',
          timeSeconds: 3.2,
          endSeconds: 5.8,
          label: 'Jawline mask blending drift',
          severity: 'high',
          anomalyScore: 92,
          description: 'Sub-pixel warping along the lower chin boundary during rapid head turn.',
        },
        {
          id: 'vm-2',
          timeSeconds: 8.4,
          endSeconds: 10.2,
          label: 'Phoneme-viseme lip-sync lag',
          severity: 'high',
          anomalyScore: 93,
          description: 'Bilabial consonant closure lags behind audio speech onset by 72ms.',
        },
      ],
      signals: [
        {
          id: 'vs1',
          category: 'Temporal coherence',
          title: 'Inter-frame facial landmark drift',
          status: 'flagged',
          score: 91,
          metricLabel: 'Flicker index: 0.74',
          technicalDetail: 'High-frequency texture swimming in lower-face ROI across P-frames.',
          plainExplanation: 'The mouth and chin area subtly shimmers between frames compared to the rest of the face.',
        },
        {
          id: 'vs2',
          category: 'Audio-visual sync',
          title: 'Lip-sync alignment',
          status: 'flagged',
          score: 86,
          metricLabel: 'Sync offset: 72ms',
          technicalDetail: 'Mouth aperture kinematics desynchronize from plosive audio energy peaks.',
          plainExplanation: 'Lip movements fall noticeably behind the spoken words in multiple segments.',
        },
        {
          id: 'vs3',
          category: 'Codec forensics',
          title: 'ROI re-encoding residuals',
          status: 'warning',
          score: 68,
          metricLabel: 'Double GOP detected',
          technicalDetail: 'Lower-face macroblocks exhibit secondary quantization artifacts.',
          plainExplanation: 'The mouth region appears to have been re-encoded separately from the original video.',
        },
      ],
      metadata: {
        fileName: 'press_briefing_clip_edited.mp4',
        fileSizeBytes: 6840320,
        mimeType: 'video/mp4',
        sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        width: 1280,
        height: 720,
        durationSeconds: 14.0,
        c2paStatus: 'stripped',
        exifSummary: 'Lavf58.76.100 re-muxed container; original broadcast metadata absent.',
      },
    },
  },
  {
    id: 'case-video-real',
    title: 'Field interview (unedited handheld)',
    subtitle: 'Authentic video recording',
    scenarioTag: 'Authentic video',
    modality: 'video',
    verdict: 'authentic',
    syntheticProbability: 14,
    thumbnailType: 'video-real',
    description:
      '18-second outdoor handheld interview. Optical flow, natural blink cadence, and ambient audio-visual sync remain coherent throughout.',
    keyArtifact: 'Coherent optical flow & natural blink dynamics',
    report: {
      id: 'sample_case-video-real',
      caseId: 'case-video-real',
      isSample: true,
      title: 'field_interview_cam_a.mp4',
      modality: 'video',
      verdict: 'authentic',
      syntheticProbability: 14,
      confidenceInterval: '±2.5%',
      referenceCountUsed: 0,
      summary:
        'Video appears authentic (86% authenticity score). Facial landmarks, natural blinking, and audio-visual alignment are consistent across all frames.',
      recommendation: 'No deepfake indicators observed.',
      analyzedAt: '2025-02-16T09:15:00.000Z',
      processingTimeMs: 1890,
      timelineCurve: [12, 15, 14, 18, 11, 13, 16, 14, 12, 10, 15, 17, 14, 13, 12, 16, 15, 11, 13, 14, 12, 15, 13, 14],
      timelineMarkers: [],
      signals: [
        {
          id: 'vs1',
          category: 'Temporal coherence',
          title: 'Inter-frame facial landmark drift',
          status: 'passed',
          score: 13,
          metricLabel: 'Flicker index: 0.11',
          technicalDetail: 'Smooth optical flow tracking across all facial landmarks.',
          plainExplanation: 'Facial features move naturally with zero synthetic shimmering.',
        },
        {
          id: 'vs2',
          category: 'Audio-visual sync',
          title: 'Lip-sync alignment',
          status: 'passed',
          score: 12,
          metricLabel: 'Sync offset: 8ms',
          technicalDetail: 'Viseme transitions match acoustic speech peaks within normal camera tolerance.',
          plainExplanation: 'Speech and lip movements are tightly synchronized.',
        },
      ],
      metadata: {
        fileName: 'field_interview_cam_a.mp4',
        fileSizeBytes: 12490800,
        mimeType: 'video/mp4',
        sha256: 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
        width: 1920,
        height: 1080,
        durationSeconds: 18.0,
        c2paStatus: 'verified',
        exifSummary: 'Camera hardware encoder signature intact.',
      },
    },
  },
  {
    id: 'case-audio-clone',
    title: 'Urgent wire-transfer voice memo',
    subtitle: 'Social engineering & voice cloning',
    scenarioTag: 'Cloned voice',
    modality: 'audio',
    verdict: 'synthetic',
    syntheticProbability: 94,
    thumbnailType: 'audio-clone',
    description:
      '11-second voice message impersonating a company director requesting an urgent transfer. Neural vocoder phase smoothing and unnatural silence gating detected.',
    keyArtifact: 'Neural vocoder harmonic artifacts & zero-noise silence gates',
    report: {
      id: 'sample_case-audio-clone',
      caseId: 'case-audio-clone',
      isSample: true,
      title: 'urgent_wire_voicemail.wav',
      modality: 'audio',
      verdict: 'synthetic',
      syntheticProbability: 94,
      confidenceInterval: '±2.2%',
      referenceCountUsed: 0,
      summary:
        'High likelihood of AI voice cloning (94% synthetic probability). Detected neural vocoder phase artifacts above 6.5 kHz and unnatural digital silence between phrases.',
      recommendation:
        'Treat as potential voice-cloning fraud. Never authorize financial transfers based solely on voice recordings; verify via callback on a known trusted number.',
      analyzedAt: '2025-02-18T16:50:00.000Z',
      processingTimeMs: 980,
      waveformPeaks: [
        0.18, 0.42, 0.78, 0.85, 0.64, 0.71, 0.52, 0.12, 0.08, 0.08, 0.65, 0.91, 0.88, 0.74, 0.58, 0.82, 0.69, 0.34,
        0.08, 0.08, 0.55, 0.86, 0.94, 0.79, 0.62, 0.49, 0.73, 0.81, 0.44, 0.12, 0.08, 0.61, 0.88, 0.76, 0.54, 0.38,
        0.69, 0.92, 0.84, 0.61, 0.45, 0.15, 0.08, 0.58, 0.79, 0.87, 0.63, 0.48, 0.77, 0.85, 0.56, 0.28, 0.08, 0.08,
        0.66, 0.89, 0.74, 0.52, 0.41, 0.68, 0.75, 0.49, 0.22, 0.08, 0.54, 0.78, 0.63, 0.42, 0.31, 0.18, 0.11, 0.08,
      ],
      timelineCurve: [45, 62, 88, 94, 91, 86, 78, 92, 95, 93, 89, 84, 91, 96, 94, 88, 92, 95, 90, 86, 93, 94, 89, 76],
      timelineMarkers: [
        {
          id: 'am-1',
          timeSeconds: 2.4,
          endSeconds: 4.1,
          label: 'Neural vocoder phase comb',
          severity: 'high',
          anomalyScore: 95,
          description: 'Periodic harmonic phase smoothing in upper frequency band (6.5–11 kHz).',
        },
        {
          id: 'am-2',
          timeSeconds: 6.8,
          endSeconds: 7.9,
          label: 'Zero-energy digital silence',
          severity: 'high',
          anomalyScore: 93,
          description: 'Complete absence of natural inhalation or room noise floor between clauses.',
        },
      ],
      signals: [
        {
          id: 'as1',
          category: 'Acoustic forensics',
          title: 'Neural vocoder phase artifacts',
          status: 'flagged',
          score: 96,
          metricLabel: 'Phase coherence: 0.91',
          technicalDetail: 'Synthetic phase reconstruction smoothing above 6.5 kHz.',
          plainExplanation: 'High-frequency vocal harmonics show patterns typical of AI voice synthesis.',
        },
        {
          id: 'as2',
          category: 'Prosody & breathing',
          title: 'Pitch contour & breath cadence',
          status: 'flagged',
          score: 92,
          metricLabel: 'F0 micro-tremor: low',
          technicalDetail: 'Overly uniform pitch transitions and missing natural inhalation breaths.',
          plainExplanation: 'The voice lacks natural breathing pauses and subtle vocal cord tremor.',
        },
      ],
      metadata: {
        fileName: 'urgent_wire_voicemail.wav',
        fileSizeBytes: 972800,
        mimeType: 'audio/wav',
        sha256: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
        durationSeconds: 11.0,
        sampleRate: 44100,
        channels: 1,
        c2paStatus: 'missing',
        exifSummary: 'Generated PCM WAV container; no recording device metadata.',
      },
    },
  },
  {
    id: 'case-audio-real',
    title: 'Podcast studio mic recording',
    subtitle: 'Authentic human speech',
    scenarioTag: 'Authentic audio',
    modality: 'audio',
    verdict: 'authentic',
    syntheticProbability: 11,
    thumbnailType: 'audio-real',
    description:
      '16-second studio microphone recording with natural room tone, organic breathing pauses, and natural glottal pulse harmonics.',
    keyArtifact: 'Organic F0 pitch inflection & consistent room noise floor',
    report: {
      id: 'sample_case-audio-real',
      caseId: 'case-audio-real',
      isSample: true,
      title: 'podcast_host_intro_48khz.wav',
      modality: 'audio',
      verdict: 'authentic',
      syntheticProbability: 11,
      confidenceInterval: '±2.0%',
      referenceCountUsed: 0,
      summary:
        'Audio exhibits strong indicators of authentic human speech (89% authenticity score). Natural breathing cadence, glottal harmonics, and room acoustics are intact.',
      recommendation: 'No voice-cloning indicators detected.',
      analyzedAt: '2025-02-15T13:10:00.000Z',
      processingTimeMs: 840,
      waveformPeaks: [
        0.22, 0.35, 0.61, 0.72, 0.49, 0.38, 0.55, 0.81, 0.67, 0.44, 0.25, 0.19, 0.48, 0.76, 0.84, 0.69, 0.52, 0.36,
        0.29, 0.63, 0.79, 0.88, 0.71, 0.48, 0.33, 0.21, 0.51, 0.74, 0.66, 0.43, 0.28, 0.18, 0.46, 0.69, 0.82, 0.73,
        0.58, 0.39, 0.24, 0.55, 0.77, 0.85, 0.64, 0.47, 0.31, 0.19, 0.42, 0.68, 0.79, 0.61, 0.45, 0.29, 0.22, 0.49,
        0.71, 0.83, 0.68, 0.51, 0.34, 0.24, 0.44, 0.66, 0.75, 0.59, 0.41, 0.27, 0.18, 0.36, 0.52, 0.39, 0.25, 0.17,
      ],
      timelineCurve: [11, 13, 10, 14, 12, 9, 11, 15, 12, 10, 11, 13, 12, 9, 10, 14, 12, 11, 10, 13, 11, 12, 10, 11],
      timelineMarkers: [],
      signals: [
        {
          id: 'as1',
          category: 'Acoustic forensics',
          title: 'Natural glottal harmonics',
          status: 'passed',
          score: 10,
          metricLabel: 'Phase coherence: 0.24',
          technicalDetail: 'Organic glottal pulse jitter and natural high-frequency overtone decay.',
          plainExplanation: 'Vocal resonance and overtones match natural human speech.',
        },
        {
          id: 'as2',
          category: 'Environment',
          title: 'Room impulse & noise floor',
          status: 'passed',
          score: 12,
          metricLabel: 'SNR floor: 32 dB',
          technicalDetail: 'Continuous studio room ambience present across speech and breathing pauses.',
          plainExplanation: 'Consistent background acoustics confirm a real microphone recording.',
        },
      ],
      metadata: {
        fileName: 'podcast_host_intro_48khz.wav',
        fileSizeBytes: 1536000,
        mimeType: 'audio/wav',
        sha256: '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b',
        durationSeconds: 16.0,
        sampleRate: 48000,
        channels: 2,
        c2paStatus: 'verified',
        exifSummary: '48kHz 24-bit broadcast WAV header intact.',
      },
    },
  },
];

export function getSampleCaseById(id: string): SampleCase | undefined {
  return SAMPLE_CASES.find((c) => c.id === id);
}
