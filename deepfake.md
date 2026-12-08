# HUMAN OR AI? — Complete Hackathon Development Plan

## AI-Powered Digital Media Authenticity & Fraud Investigation Platform

**Tagline:** Don't just detect AI. Investigate what you can trust.

---

# 1. Project Overview

## 1.1 Problem Statement

With the increasing availability of generative AI tools, it has become easier to create synthetic images, clone voices, manipulate photographs, and produce convincing fake digital evidence.

These technologies can be misused in everyday situations, including:

- Voice cloning and impersonation of family members.
- Fake payment confirmations and transaction screenshots.
- AI-generated or manipulated photographs.
- Fraudulent audio messages requesting money or sensitive information.
- Fake evidence used to mislead individuals.
- Social engineering attacks that exploit urgency, fear, and trust.

Existing deepfake detection tools generally focus on determining whether media is AI-generated or manipulated. However, detecting synthetic media alone does not establish whether a message is fraudulent or whether its claims are trustworthy.

## 1.2 Proposed Solution

Human or AI? is an AI-powered web platform that investigates digital media and identifies potential authenticity and fraud-related risks.

Users can upload images, screenshots, audio recordings, and voice messages. The platform analyzes the submitted content using AI detection models, digital forensics techniques, OCR, speech transcription, and contextual analysis.

Instead of simply returning a REAL or FAKE result, the platform provides an explainable investigation report containing:

- Media authenticity indicators.
- AI-generated or manipulated media indicators.
- Metadata and forensic findings.
- Suspicious language and social engineering indicators.
- Contextual risk analysis.
- Evidence supporting each finding.
- Recommended verification steps.

**The platform is an investigation assistant, not a definitive authenticity verifier.** Its findings are indicators that help users decide what to verify independently.

---

# 2. Project Scope

The platform will support two media types only.

## 2.1 Image Analysis

Users can upload:

- Photographs.
- AI-generated images.
- Manipulated images.
- Screenshots.
- Payment confirmations.
- Receipts and digital documents.

The image analysis engine will perform:

1. AI-generated image detection.
2. Image manipulation analysis.
3. Metadata extraction.
4. Error Level Analysis (ELA) visualization.
5. OCR and text extraction.
6. Screenshot and document consistency checks.
7. Evidence-based risk assessment.

## 2.2 Audio Analysis

Users can upload:

- Voice notes.
- Audio recordings.
- Short voice messages.
- Suspected cloned voices.

The audio analysis engine will perform:

1. Synthetic voice detection.
2. Audio classification.
3. Speech-to-text transcription.
4. Social engineering language detection.
5. Urgency and manipulation analysis.
6. Evidence-based risk assessment.

## 2.3 Explicitly Out of Scope

The following features will not be implemented in the hackathon MVP:

- Video analysis.
- Real-time call monitoring.
- Browser extensions.
- User authentication.
- User accounts.
- Permanent file storage.
- Live identity verification.
- Face recognition against real-world identities.
- Training a deepfake detection model from scratch.

---

# 3. Core Features

## Feature 1 — AI-Generated and Manipulated Image Detection

**Purpose:** Identify whether an uploaded image contains indicators associated with AI generation or manipulation.

### Implementation

- Integrate pretrained image detection models.
- Test multiple candidate models.
- Compare model outputs using the same test samples.
- Select the most suitable model based on observed performance.
- Return the model's predicted label and score.

### Candidate Models

Test the following Hugging Face models:

- `prithivMLmods/Deep-Fake-Detector-v2-Model`
- `dima806/deepfake_vs_real_image_detection`
- `umm-maybe/AI-image-detector`
- `Organika/sdxl-detector`

These are candidates, not guaranteed compatible or equally suitable models. Check their model cards, supported inputs, labels, availability, and inference API compatibility before implementation.

### Important Distinction

The platform must distinguish between:

- **AI-generated image:** An image created substantially using generative AI.
- **Manipulated image:** An existing image that has been edited or altered.
- **Deepfake:** Synthetic or manipulated media that impersonates or depicts a real person in a misleading way.

A model that detects AI-generated images does not automatically detect every type of deepfake.

---

## Feature 2 — Image Forensics and Metadata Analysis

**Purpose:** Provide additional technical evidence about an uploaded image.

### A. Metadata Extraction

Use `exifr` to extract available image metadata.

Information to inspect:

- Camera make and model.
- Image creation date, if available.
- Software used to process the image.
- Image dimensions.
- File format.
- GPS metadata, if present.

### Possible Findings

- Metadata is missing.
- Editing software information is present.
- Image metadata is inconsistent.
- Image contains unusual metadata.

**Important:** Missing EXIF metadata does not prove an image is fake. Social media platforms frequently remove metadata. Editing software information also does not prove malicious manipulation.

### B. Error Level Analysis (ELA)

Use client-side Canvas processing or an appropriate image-processing library to create an ELA visualization.

ELA can help visualize differences in compression patterns.

Display:

- Original image.
- ELA visualization.
- Explanation of what the visualization may indicate.

ELA must be treated as a supporting forensic visualization, not a standalone deepfake detector. Compression, resizing, and recompression can produce misleading patterns.

### C. OCR and Text Extraction

Use OCR to extract visible text from screenshots and documents.

Potential use cases:

- Payment screenshots.
- Receipts.
- Transaction confirmations.
- Digital documents.

Compare extracted text with other available evidence where possible.

---

## Feature 3 — Synthetic Voice Detection

**Purpose:** Identify audio characteristics associated with synthetic or cloned speech.

### Implementation

- Integrate a pretrained audio deepfake detection model.
- Test the model with genuine and synthetic audio.
- Return its predicted class and score.
- Display a clear explanation of the model's output.

### Candidate Model

`MelodyMachine/Deepfake-audio-detection-V2`

Check the model card, accepted audio formats, inference availability, and output labels before integration.

### Audio Processing

Use:

- Python audio-processing libraries where required.
- Librosa for audio features and spectrograms.
- FFmpeg or an equivalent utility for format conversion, if required.
- A speech-to-text model for transcription.

### Audio Findings

The system may identify:

- Possible synthetic speech indicators.
- Unusual audio classification results.
- Missing or unavailable audio information.
- Suspicious language in the transcript.

A spectrogram is a visualization tool. It is not itself proof that a voice is AI-generated.

---

## Feature 4 — Speech Transcription and Social Engineering Analysis

**Purpose:** Identify suspicious requests within an audio message, even when the voice sounds genuine.

This is an important differentiator because a genuine voice can still be used in a social engineering attack.

### Step 1: Speech-to-Text

Convert the uploaded audio into text using a speech recognition model such as Whisper.

### Step 2: Contextual Analysis

Analyze the transcript for common social engineering indicators.

Examples:

- Urgent requests for money.
- Requests for OTPs or passwords.
- Requests to share banking information.
- Pressure to act immediately.
- Threats or intimidation.
- Requests to keep a transaction secret.
- Attempts to prevent independent verification.
- Claims of being a family member, bank employee, or authority figure.

### Step 3: Structured Output

Return:

- Extracted transcript.
- Detected suspicious phrases.
- Identified social engineering patterns.
- Explanation of the findings.
- Suggested verification steps.

### Example

Input transcript:

"Please transfer the money immediately. I cannot explain right now. Do not call me. Just send it to this account."

Possible findings:

- Urgency and pressure.
- Financial request.
- Discouragement of independent verification.

The system should explain why these indicators are suspicious without automatically declaring the speaker fraudulent.

---

## Feature 5 — Contextual Risk Assessment

**Purpose:** Evaluate the content in the context of the situation in which the user received it.

Allow the user to optionally provide context before analysis.

Example:

"I received this voice message from someone claiming to be my brother. He is asking me to transfer money urgently."

The system analyzes:

1. Media detection results.
2. Forensic findings.
3. Extracted text or transcript.
4. User-provided context.
5. Social engineering indicators.

The platform then produces a contextual assessment.

### Example Risk Levels

- LOW — No significant suspicious indicators detected.
- MEDIUM — Some suspicious indicators require verification.
- HIGH — Multiple significant suspicious indicators detected.
- UNCERTAIN — Insufficient evidence or conflicting results.

These levels are heuristic investigation categories, not statistically calibrated fraud probabilities.

---

## Feature 6 — Explainable Investigation Report

Every successful analysis should produce a structured report.

The report should contain:

### A. Overall Assessment

- Risk level.
- Media type.
- Analysis status.
- Summary of findings.

### B. Model Results

- Model name.
- Predicted label.
- Raw model score.
- Model limitations.

### C. Forensic Evidence

- Metadata findings.
- ELA visualization, for images.
- OCR output, where applicable.
- Audio findings, where applicable.

### D. Contextual Findings

- Suspicious phrases.
- Social engineering indicators.
- Explanation of detected patterns.

### E. Recommended Actions

Examples:

- Verify the sender through a previously saved phone number.
- Do not transfer money until the request is independently confirmed.
- Never share an OTP or password.
- Contact the relevant organization through its official channel.
- Request confirmation through a separate communication channel.

### F. Limitations

Clearly explain what the system could not verify.

---

# 4. Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| Frontend | Next.js | Web application |
| Styling | Tailwind CSS | UI design |
| UI Components | shadcn/ui | Interface components |
| Backend | Next.js API Routes | API and analysis orchestration |
| Image AI | Hugging Face Inference API | Image classification |
| Audio AI | Hugging Face Inference API | Synthetic voice detection |
| Speech Recognition | Whisper or available equivalent | Audio transcription |
| Image Metadata | exifr | EXIF extraction |
| Image Processing | Canvas API | ELA visualization |
| OCR | Tesseract.js or suitable OCR model | Text extraction |
| Audio Processing | Librosa | Audio analysis |
| Audio Conversion | FFmpeg, if required | Audio format conversion |
| Charts | Recharts | Result visualization |
| Deployment | Vercel | Hosting |

Use free-tier services where possible. Verify current rate limits, model availability, file-size restrictions, and API access before depending on them.

---

# 5. System Architecture

## 5.1 High-Level Workflow

User
↓
Web Application
↓
Media Upload and Validation
↓
Media Type Identification
↓
Image or Audio Analysis Pipeline
↓
AI Detection Models
↓
Forensic Analysis
↓
OCR / Speech Transcription
↓
Contextual Social Engineering Analysis
↓
Risk Assessment Engine
↓
Explainable Investigation Report
↓
Results Dashboard

## 5.2 Image Pipeline

Image Upload
↓
File Validation
↓
Image AI Detection
↓
Metadata Extraction
↓
ELA Visualization
↓
OCR (if applicable)
↓
Evidence Aggregation
↓
Risk Assessment
↓
Investigation Report

## 5.3 Audio Pipeline

Audio Upload
↓
File Validation
↓
Audio Preprocessing
↓
Synthetic Voice Detection
↓
Speech-to-Text
↓
Social Engineering Analysis
↓
Evidence Aggregation
↓
Risk Assessment
↓
Investigation Report

---

# 6. Shared API Contract

**Endpoint:** `POST /api/analyze`

**Content-Type:** `multipart/form-data`

### Request Fields

| Field | Type | Required |
|---|---|---|
| file | File | Yes |
| type | String: image/audio | Yes |
| context | String | No |

### Example Response

```json
{
  "type": "audio",
  "status": "SUCCESS",
  "verdict": "NEEDS_VERIFICATION",
  "riskLevel": "HIGH",
  "modelScore": {
    "name": "audio-detection-model",
    "label": "POSSIBLY_SYNTHETIC",
    "score": 0.87
  },
  "transcription": {
    "text": "Please send the money immediately...",
    "status": "SUCCESS"
  },
  "contextAnalysis": {
    "flags": [
      "Urgent financial request",
      "Pressure to act immediately",
      "Discouragement of verification"
    ]
  },
  "evidence": [
    {
      "category": "AUDIO",
      "finding": "Synthetic speech indicators detected",
      "severity": "HIGH",
      "source": "Audio classifier"
    },
    {
      "category": "CONTEXT",
      "finding": "Urgent financial request",
      "severity": "MEDIUM",
      "source": "Transcript analysis"
    }
  ],
  "recommendations": [
    "Verify the speaker through a known phone number",
    "Do not transfer money until independently confirmed"
  ],
  "limitations": [
    "The speaker's real-world identity has not been verified"
  ],
  "latencyMs": 2400
}
```

The values above are illustrative, not actual model results.

### Image-Specific Fields

For image uploads, include:

- Image classification result.
- EXIF metadata.
- ELA visualization reference or data.
- OCR text, if applicable.
- Image-specific forensic findings.

### API Rules

1. Keep the response structure consistent.
2. Return `null` for unavailable optional evidence.
3. Do not fabricate missing findings.
4. Distinguish model scores from calibrated probabilities.
5. Handle unsupported file types.
6. Handle model timeouts and API rate limits.
7. Never expose Hugging Face API tokens to the browser.
8. Validate uploads and enforce file-size limits.
9. Delete temporary uploaded files after analysis.
10. Avoid permanently storing sensitive user media.

### Error Response

```json
{
  "status": "ERROR",
  "code": "RATE_LIMIT",
  "error": "The analysis service is temporarily unavailable."
}
```

Possible error codes:

- `BAD_INPUT`
- `UNSUPPORTED_FILE`
- `FILE_TOO_LARGE`
- `RATE_LIMIT`
- `MODEL_TIMEOUT`
- `MODEL_UNAVAILABLE`
- `PROCESSING_ERROR`

---

# 7. Team Distribution

Four members, four independent workstreams.

| Member | Role | Responsibilities |
|---|---|---|
| Member A | AI Detection and Backend | Image/audio models, API integration, backend, response handling |
| Member B | Digital Forensics | EXIF, ELA, OCR integration support, evidence extraction, scoring logic |
| Member C | Audio and Context Analysis | Audio preprocessing, transcription, social engineering analysis, testing |
| Zumair | Frontend and UI/UX | Web interface, upload experience, dashboard, report design, responsive layout |

## Member A — AI Detection and Backend

Responsibilities:

- Set up Next.js project.
- Configure environment variables.
- Integrate candidate image detection models.
- Integrate audio detection model.
- Compare candidate models.
- Build `/api/analyze`.
- Handle timeouts and retries.
- Implement input validation.
- Integrate analysis modules.
- Deploy backend.

Deliverable:

A working API that accepts image/audio uploads and returns structured analysis results.

## Member B — Digital Forensics

Responsibilities:

- Implement EXIF extraction.
- Implement ELA visualization.
- Develop image evidence extraction.
- Integrate OCR.
- Identify metadata inconsistencies.
- Develop evidence formatting.
- Document the limitations of each forensic signal.
- Test forensic analysis on known samples.

Deliverable:

An image forensic analysis module that returns structured findings.

## Member C — Audio and Context Analysis

Responsibilities:

- Integrate audio preprocessing.
- Integrate synthetic voice detection.
- Implement speech transcription.
- Develop social engineering indicator detection.
- Identify urgency and suspicious requests.
- Build context-analysis output.
- Test audio classification and transcription.

Deliverable:

An audio investigation module that returns structured findings.

## Zumair — Frontend and UI/UX

Responsibilities:

- Design application layout.
- Build upload interface.
- Add image/audio selection.
- Add optional context input.
- Build loading states.
- Build result dashboard.
- Display model scores and evidence.
- Display recommendations.
- Handle error states.
- Make the platform responsive.
- Prepare demo visuals.

Deliverable:

A complete web interface connected to the shared API.

---

# 8. Four-Hour Hackathon Timeline

Total duration: 240 minutes.

| Phase | Time | Duration | Main Objective |
|---|---|---:|---|
| P0 | 0:00–0:20 | 20 min | Setup and API contract |
| P1 | 0:20–1:10 | 50 min | Detection engine |
| P2 | 1:10–2:00 | 50 min | Forensics and contextual analysis |
| P3 | 2:00–2:45 | 45 min | API and frontend integration |
| P4 | 2:45–3:30 | 45 min | Testing and UI polish |
| P5 | 3:30–4:00 | 30 min | Final demo and submission |

## P0 — Setup and Contract (0:00–0:20)

All members:

- Create GitHub repository.
- Set up Next.js.
- Configure Tailwind and dependencies.
- Establish environment variables.
- Create frontend and backend skeleton.
- Freeze API response contract.
- Prepare initial test samples.

**Checkpoint:** All team members can run the project locally.

## P1 — Detection Engine (0:20–1:10)

Member A:

- Test candidate image models.
- Select the best working candidate.
- Integrate image inference.
- Test audio model availability.
- Integrate audio inference.

Member B:

- Start metadata extraction.
- Prepare ELA implementation.
- Prepare image evidence structure.

Member C:

- Prepare audio preprocessing.
- Test transcription service.
- Prepare social engineering indicators.

Zumair:

- Build actual upload interface.
- Create result dashboard structure.
- Build responsive page layout.

**Checkpoint:** At least one image model works through the API. Audio model integration is tested or has a documented fallback.

## P2 — Forensics and Contextual Analysis (1:10–2:00)

Member A:

- Improve model response handling.
- Add error handling.
- Integrate available detection modules.

Member B:

- Complete EXIF extraction.
- Complete ELA visualization.
- Integrate OCR.
- Return structured forensic evidence.

Member C:

- Complete transcription integration.
- Develop contextual analysis.
- Identify suspicious phrases and patterns.

Zumair:

- Connect frontend to the API.
- Build evidence cards.
- Display results and recommendations.

**Checkpoint:** Image and audio analysis modules return structured responses.

## P3 — Integration (2:00–2:45)

All members:

- Connect modules to the API.
- Connect frontend to the backend.
- Test image uploads.
- Test audio uploads.
- Check response consistency.
- Fix integration issues.

**Checkpoint:** A user can upload an image or audio file and receive a report.

## P4 — Testing and Polish (2:45–3:30)

Member A:

- Test backend.
- Test error handling.
- Test model timeouts.
- Verify API responses.

Member B:

- Test metadata and ELA.
- Test OCR.
- Verify evidence descriptions.

Member C:

- Test audio detection.
- Test transcription.
- Test contextual flags.
- Verify false positives and false negatives.

Zumair:

- Test UI states.
- Test upload errors.
- Test responsive layout.
- Polish results dashboard.

**Checkpoint:** All critical test cases pass.

## P5 — Final Demo and Submission (3:30–4:00)

All members:

- Test deployed application.
- Prepare sample inputs.
- Verify API availability.
- Cache or prepare sample results where appropriate.
- Record backup demo.
- Prepare README.
- Rehearse presentation.

---

# 9. Complete Testing Plan

Testing is not optional. A model returning a score does not mean the product works correctly.

The team must test the individual models, analysis modules, API, frontend, and final integrated workflow.

## 9.1 Test Dataset Preparation

Prepare a controlled test collection before integrating the models.

### Image Test Samples

Minimum recommended collection:

| Category | Suggested Quantity |
|---|---:|
| Genuine photographs | 10 |
| AI-generated images | 10 |
| Manipulated photographs | 5 |
| Genuine screenshots | 5 |
| Edited or synthetic screenshots | 5 |

Total: 35 image samples.

Include different:

- Image resolutions.
- File formats.
- Lighting conditions.
- Compression levels.
- Image sources.

For the payment screenshot demonstration, create fictional sample transactions. Do not use real financial credentials or personal banking information.

### Audio Test Samples

Minimum recommended collection:

| Category | Suggested Quantity |
|---|---:|
| Genuine human speech | 10 |
| Synthetic speech | 10 |
| Genuine speech with suspicious requests | 5 |
| Genuine speech with ordinary conversation | 5 |

Total: 30 audio samples.

Include:

- Different speakers.
- Different speaking speeds.
- Background noise.
- Different recording qualities.
- Different audio formats, where supported.

Use authorized datasets or recordings with consent.

### Important Dataset Rule

Keep the sample labels documented separately from the files.

Example:

| Sample ID | Expected Category |
|---|---|
| IMG001 | Genuine |
| IMG002 | AI-generated |
| IMG003 | Manipulated |
| AUD001 | Genuine |
| AUD002 | Synthetic |
| AUD003 | Genuine, suspicious request |

Do not use the same samples for model selection and final performance evaluation without accounting for that overlap. If possible, maintain a separate holdout test set.

---

## 9.2 Image Model Testing

Test each candidate model against the same collection of known samples.

### Test Cases

| Test ID | Input | Expected Test |
|---|---|---|
| IMG-T01 | Genuine photograph | Check classification |
| IMG-T02 | AI-generated image | Check classification |
| IMG-T03 | Manipulated photograph | Check whether the model detects this type |
| IMG-T04 | Compressed genuine image | Check robustness |
| IMG-T05 | Resized image | Check robustness |
| IMG-T06 | PNG image | Check file compatibility |
| IMG-T07 | JPEG image | Check file compatibility |
| IMG-T08 | Very small image | Check error handling |
| IMG-T09 | Corrupted image | Reject or return processing error |
| IMG-T10 | Unsupported file | Return unsupported-file error |

### Model Evaluation Metrics

Calculate:

**Accuracy**

Number of correct predictions divided by total predictions.

**Precision**

Of the samples classified as positive, how many were actually positive?

**Recall**

Of the actual positive samples, how many were detected?

**F1 Score**

The harmonic mean of precision and recall.

Also inspect the confusion matrix.

Pay particular attention to false positives: genuine photographs incorrectly classified as synthetic.

### Model Comparison Table

| Model | Accuracy | Precision | Recall | F1 | Latency |
|---|---:|---:|---:|---:|---:|
| Model 1 | To test | To test | To test | To test | To test |
| Model 2 | To test | To test | To test | To test | To test |
| Model 3 | To test | To test | To test | To test | To test |

Do not invent performance numbers. Record actual results from your test collection.

**Acceptance Criteria:**

- At least one model works through the selected inference service.
- Predictions are parsed correctly.
- The model's labels are mapped correctly.
- Model scores are returned in a consistent format.
- Model limitations are documented.

---

## 9.3 Image Forensics Testing

### Metadata Testing

| Test ID | Input | Expected Behaviour |
|---|---|---|
| META-T01 | Image with EXIF | Extract available metadata |
| META-T02 | Image without EXIF | Return missing metadata |
| META-T03 | Image with camera information | Extract camera fields |
| META-T04 | Image with software metadata | Identify software field |
| META-T05 | Image with GPS metadata | Identify GPS field |
| META-T06 | Corrupted metadata | Handle extraction error |

**Acceptance Criteria:**

- Metadata is extracted correctly where available.
- Missing metadata does not automatically produce a fake verdict.
- Metadata findings are clearly explained.

### ELA Testing

| Test ID | Input | Expected Behaviour |
|---|---|---|
| ELA-T01 | JPEG image | Generate ELA visualization |
| ELA-T02 | Edited JPEG image | Display compression differences |
| ELA-T03 | PNG image | Handle format limitations appropriately |
| ELA-T04 | Large image | Avoid UI failure |
| ELA-T05 | Invalid image | Return a controlled error |

**Acceptance Criteria:**

- ELA visualization is generated.
- Original and ELA images can be displayed.
- Users are told that ELA is not definitive proof of manipulation.

### OCR Testing

| Test ID | Input | Expected Behaviour |
|---|---|---|
| OCR-T01 | Clear text screenshot | Extract visible text |
| OCR-T02 | Blurry screenshot | Return available text or low-quality result |
| OCR-T03 | Screenshot without text | Return empty extraction |
| OCR-T04 | Receipt image | Extract available receipt text |
| OCR-T05 | Different font sizes | Check extraction robustness |

**Acceptance Criteria:**

- Extracted text is returned in a structured field.
- Empty results are handled correctly.
- OCR uncertainty is not presented as confirmed evidence of fraud.

---

## 9.4 Audio Model Testing

### Test Cases

| Test ID | Input | Expected Test |
|---|---|---|
| AUD-T01 | Genuine human speech | Check classification |
| AUD-T02 | Synthetic voice | Check classification |
| AUD-T03 | Noisy genuine speech | Check robustness |
| AUD-T04 | Compressed audio | Check robustness |
| AUD-T05 | Short audio clip | Check minimum duration handling |
| AUD-T06 | Unsupported audio format | Return controlled error |
| AUD-T07 | Corrupted audio | Reject or return processing error |
| AUD-T08 | Silent audio | Handle empty speech |
| AUD-T09 | Background noise | Check classification behaviour |
| AUD-T10 | Different speaker | Check generalization |

### Metrics

Evaluate:

- Accuracy.
- Precision.
- Recall.
- F1 Score.
- False positive rate.
- False negative rate.
- Processing latency.

**Acceptance Criteria:**

- The audio model accepts supported inputs.
- Its output labels are correctly interpreted.
- Unsupported files produce controlled errors.
- Model scores are not presented as guaranteed probabilities.

---

## 9.5 Speech-to-Text Testing

| Test ID | Input | Expected Behaviour |
|---|---|---|
| STT-T01 | Clear English speech | Correct transcription |
| STT-T02 | Speech with background noise | Return available transcription |
| STT-T03 | Short voice note | Process correctly |
| STT-T04 | Long voice note | Respect duration limits |
| STT-T05 | Silent audio | Return empty transcript |
| STT-T06 | Unsupported language | Return suitable status |
| STT-T07 | Corrupted recording | Return processing error |

Evaluate the transcript manually against the known text.

Where possible, calculate Word Error Rate (WER).

**Acceptance Criteria:**

- Transcription is returned.
- Empty and failed transcriptions are handled.
- The system does not invent missing speech.
- The transcript can be passed to contextual analysis.

---

## 9.6 Social Engineering Analysis Testing

This module should be tested independently from the deepfake detection model.

The goal is to identify suspicious communication patterns, not to determine whether a speaker is genuine.

### Test Scenarios

| Test ID | Example Message | Expected Indicator |
|---|---|---|
| SE-T01 | "Send the money immediately." | Urgency and financial request |
| SE-T02 | "Tell me your OTP so I can verify your account." | Credential/OTP request |
| SE-T03 | "Do not tell anyone about this." | Secrecy pressure |
| SE-T04 | "Your account will be blocked unless you act now." | Threat and urgency |
| SE-T05 | "Please call me when you are free." | Ordinary communication |
| SE-T06 | "I need help with something tomorrow." | No automatic high-risk classification |
| SE-T07 | "I am your bank employee." | Identity claim requiring verification |
| SE-T08 | "Do not call my usual number." | Discouragement of verification |

### Contextual Test Cases

Test the same message in different situations.

Example:

Message: "I need money urgently."

Context A: A friend requests help with a medical emergency.

Context B: An unknown person claims to be a family member and requests an immediate transfer.

The platform should recognize that context changes the investigation, but should not assume that every urgent request is fraudulent.

### Acceptance Criteria

- Suspicious phrases are identified.
- The system explains why a phrase was flagged.
- Ordinary conversation is not automatically treated as malicious.
- Context is considered separately from media authenticity.
- Findings are returned in a structured format.

---

## 9.7 Risk Assessment Testing

Test the final aggregation logic.

### Example Scenarios

| Scenario | Expected Assessment |
|---|---|
| Genuine image with normal metadata | No significant indicators |
| AI-generated image with supporting model evidence | Needs verification |
| Image without EXIF only | No automatic high-risk classification |
| Genuine voice with normal conversation | No significant indicators |
| Synthetic voice indicators and urgent money request | High risk / needs verification |
| Genuine voice with an OTP request | Social engineering warning |
| Conflicting model and forensic results | Uncertain |

### Important Rules

1. Missing metadata must not automatically increase risk substantially.
2. ELA anomalies must not automatically establish manipulation.
3. A synthetic voice score must not establish the speaker's identity.
4. A genuine voice score must not mean the message is safe.
5. Contextual warnings must be distinguishable from media detection results.
6. Conflicting evidence should result in an uncertain assessment.

**Acceptance Criteria:**

- All evidence is displayed separately.
- The risk category follows documented rules.
- The explanation matches the actual findings.
- The system does not claim certainty where evidence is insufficient.

---

## 9.8 API Testing

Test the shared endpoint using Postman, curl, or the frontend test harness.

| Test ID | Test | Expected Response |
|---|---|---|
| API-T01 | Valid image upload | Successful image analysis |
| API-T02 | Valid audio upload | Successful audio analysis |
| API-T03 | Missing file | BAD_INPUT |
| API-T04 | Missing media type | BAD_INPUT |
| API-T05 | Unsupported media type | UNSUPPORTED_FILE |
| API-T06 | Oversized file | FILE_TOO_LARGE |
| API-T07 | Corrupted image | PROCESSING_ERROR |
| API-T08 | Corrupted audio | PROCESSING_ERROR |
| API-T09 | Model timeout | MODEL_TIMEOUT |
| API-T10 | Inference rate limit | RATE_LIMIT |
| API-T11 | Model unavailable | MODEL_UNAVAILABLE |
| API-T12 | Optional context missing | Analysis continues |
| API-T13 | Empty context | Analysis continues |
| API-T14 | Long context | Input limit enforced |

### API Acceptance Criteria

- Correct HTTP status codes.
- Consistent JSON response structure.
- Proper error messages.
- No leaked API tokens.
- No unexpected server crashes.
- No permanent storage of uploaded media.

---

## 9.9 Frontend Testing

| Test ID | Test | Expected Behaviour |
|---|---|---|
| UI-T01 | Open homepage | Page loads |
| UI-T02 | Select image | Image upload works |
| UI-T03 | Select audio | Audio upload works |
| UI-T04 | Preview image | Preview appears |
| UI-T05 | Add context | Context is submitted |
| UI-T06 | Submit valid file | Loading state appears |
| UI-T07 | Analysis succeeds | Results dashboard appears |
| UI-T08 | Analysis fails | Error message appears |
| UI-T09 | Unsupported file | User sees validation message |
| UI-T10 | Large file | User sees size restriction |
| UI-T11 | Mobile screen | Layout remains usable |
| UI-T12 | No metadata available | UI handles missing values |
| UI-T13 | No transcript available | UI handles unavailable transcription |
| UI-T14 | Conflicting evidence | Uncertain assessment is displayed |

### UI Acceptance Criteria

- No broken components.
- Loading state is visible.
- Errors are understandable.
- Images and audio can be uploaded.
- Evidence cards display correctly.
- Dashboard is responsive.
- Unavailable findings are not displayed as confirmed facts.

---

## 9.10 End-to-End Testing

Test complete user journeys, not just individual functions.

### Scenario 1 — AI-Generated Image

1. Open platform.
2. Upload known AI-generated image.
3. Run analysis.
4. Inspect model output.
5. Inspect metadata and ELA.
6. Review report.
7. Confirm that the platform explains its findings.

Expected result: Image analysis completes and displays the available evidence.

### Scenario 2 — Genuine Image

1. Upload a known genuine photograph.
2. Run analysis.
3. Inspect model output.
4. Review metadata.
5. Check risk assessment.

Expected result: The platform does not automatically classify it as fake because of missing metadata or compression.

### Scenario 3 — Synthetic Voice with Financial Request

1. Upload a synthetic voice recording.
2. Run audio analysis.
3. Generate transcript.
4. Detect social engineering indicators.
5. Generate contextual report.

Expected result: The report separates synthetic speech indicators from suspicious communication patterns.

### Scenario 4 — Genuine Voice with Suspicious Request

1. Upload a genuine human voice recording containing an OTP request.
2. Run audio analysis.
3. Generate transcript.
4. Detect the OTP request.

Expected result: The platform can warn about suspicious content even when the voice is classified as likely human.

### Scenario 5 — Invalid Upload

1. Upload an unsupported file.
2. Submit analysis.

Expected result: The platform displays a clear error instead of crashing.

### Scenario 6 — Model Unavailable

1. Simulate or encounter an inference service failure.
2. Submit a valid file.

Expected result: The platform displays an appropriate service error and does not invent an analysis result.

---

# 10. Testing Documentation

Maintain one shared testing sheet.

Suggested columns:

| Field | Description |
|---|---|
| Test ID | Unique test identifier |
| Module | Image / Audio / API / UI |
| Test Input | File or scenario used |
| Expected Result | Correct behaviour |
| Actual Result | Observed behaviour |
| Status | PASS / FAIL / BLOCKED |
| Notes | Error or additional observations |
| Tester | Team member responsible |

### Bug Severity

- **Critical:** Application crashes, API unavailable, or data exposure.
- **High:** Core image/audio analysis does not work.
- **Medium:** Incorrect evidence, transcription, or risk output.
- **Low:** Minor UI or styling issue.

Prioritize critical and high-severity bugs before polishing the interface.

---

# 11. Final Definition of Done

The project is considered ready for submission when:

### Core Functionality

- [ ] Image upload works.
- [ ] Audio upload works.
- [ ] Image detection model works.
- [ ] Audio detection model works, or its limitation is clearly documented.
- [ ] EXIF extraction works.
- [ ] ELA visualization works for supported images.
- [ ] OCR works for supported screenshots.
- [ ] Audio transcription works.
- [ ] Contextual analysis returns structured findings.
- [ ] Investigation report is generated.

### Backend

- [ ] API contract is stable.
- [ ] Error handling works.
- [ ] File validation works.
- [ ] API tokens are protected.
- [ ] Temporary media is not permanently stored.

### Frontend

- [ ] Upload interface works.
- [ ] Results dashboard works.
- [ ] Evidence is displayed.
- [ ] Recommendations are displayed.
- [ ] Loading and error states work.
- [ ] Responsive design works.

### Testing

- [ ] Image model comparison completed.
- [ ] Audio model testing completed.
- [ ] Image forensic tests completed.
- [ ] OCR tests completed.
- [ ] Transcription tests completed.
- [ ] Social engineering tests completed.
- [ ] API tests completed.
- [ ] UI tests completed.
- [ ] End-to-end scenarios completed.
- [ ] Critical bugs resolved.

### Submission

- [ ] Live deployment works.
- [ ] README completed.
- [ ] Test results documented.
- [ ] Sample inputs prepared.
- [ ] Backup demo recorded.
- [ ] Presentation rehearsed.

---

# 12. Demo Plan

The presentation should demonstrate a real-world problem rather than simply show the technical interface.

## Demo 1 — Synthetic Voice Impersonation

**Story:**

A person receives a voice message supposedly from a family member requesting urgent financial assistance.

Demonstration:

1. Upload the voice recording.
2. Show synthetic voice analysis.
3. Display transcription.
4. Show urgency and financial request indicators.
5. Display the investigation report.
6. Show recommended verification steps.

## Demo 2 — Fake Payment Screenshot

**Story:**

A person receives a screenshot claiming that a payment has been completed.

Demonstration:

1. Upload the screenshot.
2. Run image classification.
3. Extract visible text using OCR.
4. Inspect available metadata.
5. Display ELA visualization.
6. Explain any detected inconsistencies.
7. Display the investigation report.

Use fictional transaction data and clearly label any deliberately manipulated sample.

## Demo 3 — Genuine Voice, Suspicious Message

**Story:**

A message contains a suspicious OTP request, but the voice itself is likely human.

Demonstration:

1. Upload the recording.
2. Show the voice classification result.
3. Display transcript.
4. Identify the OTP request.
5. Explain why the message still requires caution.

**This third scenario is especially important:** It proves that the product is not merely a deepfake classifier.

---

# 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Hugging Face rate limits | Prepare sample results and test inference early |
| Model cold starts | Warm up services before the demo |
| Model unavailable | Have a tested alternative or clearly disable that feature |
| Model misclassification | Show uncertainty and evidence separately |
| False positives | Test genuine samples and inspect confusion matrices |
| Missing EXIF | Do not treat missing metadata as proof of manipulation |
| ELA misleading results | Present ELA as supporting visualization |
| Poor audio quality | Add preprocessing and controlled error handling |
| Transcription errors | Display transcript as potentially imperfect |
| API integration problems | Freeze contract and integrate early |
| Frontend delays | Build UI from the beginning |
| Deployment issues | Deploy skeleton early |
| Internet failure | Prepare a recorded demo and clearly labelled sample results |

---

# 14. Future Enhancements

These features are outside the four-hour MVP but can be added later:

- Browser extension for checking online media.
- More advanced multimodal evidence correlation.
- Additional languages for speech transcription and social engineering detection.
- Local model execution for improved privacy.
- Secure report export.
- User-controlled investigation history.
- More advanced document authenticity checks.
- Additional deepfake detection models.
- Integration with trusted verification channels.

---

# 15. Final Project Positioning

**Project Name:** Human or AI?

**Category:** Artificial Intelligence + Cybersecurity

**Product:** Web-based digital media authenticity and fraud investigation platform.

**Core Technologies:** Deepfake detection, computer vision, audio classification, digital forensics, OCR, speech recognition, and contextual NLP.

**Target Audience:** General public.

**Core Value Proposition:**

Human or AI? helps people investigate suspicious digital media by combining AI detection, digital forensics, and contextual social engineering analysis.

Instead of simply telling users whether something is real or fake, it explains what was detected, why it matters, and what they should verify before trusting the content.

**Final Tagline:**

"Don't just detect AI. Investigate what you can trust."