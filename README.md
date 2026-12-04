# TELUS Facial Image Dataset

A personal project documenting the requirements and workflow for participating in a facial-image data collection initiative supporting machine-learning research and facial recognition model training.

## Project objective

Collect a diverse set of real-world facial photographs to help researchers evaluate and improve model accuracy and robustness across variations in pose, lighting, expression, accessories, surroundings, and appearance over time.

## Image categories

### 1. Current neutral-expression selfies
Recent, clear, front-facing photographs with a natural neutral expression. These images act as identity-reference samples.

### 2. Guided head-pose photographs
Current selfies captured while following assigned head directions or pose instructions. The collection introduces variation in facial orientation and viewing angle.

### 3. Historical photographs
Older facial photographs selected from the participant's personal photo collection. These samples represent natural changes in appearance over time.

## Participation workflow

1. Capture recent neutral-expression selfies.
2. Follow the project instructions to capture the requested head-pose photographs.
3. Select suitable older facial photographs from the personal gallery.
4. Review each image for clarity and compliance with the project quality requirements.
5. Submit the image set through the official project submission process.

This is a one-time image-submission task. The project instructions describe a target submission range of 20–30 images, with at least 20 valid images required. Approximately 30 images are recommended to allow for images that may not pass quality review.

The supplied project description also states a total reward of **$14 USD** for successful completion and says payment calculation is capped at **24 accepted images**. The 24-image payment cap is not the collection limit: participants may organize up to 30 images to allow for quality-control rejections. This repository is an independent local organizer and cannot determine official acceptance or issue payment. The task description estimates completion in up to 30 minutes.

## In-app capture and organization guidance

The local organizer displays category-specific reminders for neutral selfies, assigned head poses, and historical photographs. These are general usability prompts only; always follow the exact official task instructions. The app does not infer pose, detect faces, or verify image identity. Existing photos can be replaced in place; the replacement resets personal review so the new file must be inspected again.

Category counts and progress bars summarize the participant's locally organized collection. They are not required per-category quotas and do not indicate provider acceptance.

## Historical photo organization

Historical photos can be annotated with an approximate capture year and optional context notes. The organizer provides chronological sorting and keeps photos with unknown years visible. Do not infer or fabricate capture dates; use an approximate year only when reasonably known.

## Image quality considerations

Submissions are subject to automated and manual quality control. Images should provide useful facial information and represent natural variation, while remaining clear enough for review.

Consider the following aspects when reviewing images:

- **Face visibility:** The face should be clearly visible and identifiable in the photograph.
- **Pose:** Include the requested frontal and guided head directions.
- **Expression:** Include neutral-expression reference selfies where requested.
- **Lighting:** Include realistic lighting variation while avoiding images where the face is obscured.
- **Accessories:** Natural variation in accessories may be represented where allowed by the task instructions.
- **Environment:** Include variation in everyday surroundings where appropriate.
- **Time and appearance:** Historical photographs should genuinely represent earlier points in the participant's appearance.

Follow the official task instructions for any specific restrictions on image editing, filters, cropping, accessories, or acceptable photographs.

## Qualification and technical requirements

No specific educational background is required. Participants should:

- Be comfortable browsing the internet.
- Be able to communicate in English.
- Have a smartphone with one of the supported operating systems:
  - Android 4.2 or later.
  - iOS 14.0 or later.
- Have a reliable, high-speed internet connection for uploading photographs.

## Independent participation

The project describes participation as an independent activity rather than a standard employment role. It does not specify a mandatory legal notice period for discontinuing participation; reasonable notice is expected.

## Local data controls

The application displays browser-reported storage estimates when the browser exposes the Storage API. These values are approximate, may be unavailable, and do not guarantee that storage will remain available. Participants can explicitly delete all FaceSet participant records and photographs from the current browser's local database. This does not securely erase browser backups, operating-system caches, previously exported ZIP archives, or other copies. Use device-level controls for broader cleanup.

## Privacy and responsible handling of images

Facial photographs are sensitive personal and biometric-related data. Before participating or uploading photographs, review the official consent and privacy documentation. In particular, understand:

- The purposes for which submitted photographs will be used.
- Whether the images or derived biometric data may be shared with third parties.
- How long the images and derived data will be retained.
- Whether and how a participant can request deletion or withdraw consent.
- Applicable access, security, and data-processing practices.

Only submit photographs you have the right and permission to share. Do not upload another person's photographs without their permission. Do not commit private facial images, identity documents, consent forms, or other personal data to this public GitHub repository.

## Scope

This repository is for documenting the project overview, image categories, participation workflow, quality considerations, technical requirements, and privacy considerations. It is not an official TELUS submission portal and does not contain participant image data.

## Disclaimer

This repository is an independent project note based on the task description provided by the participant. It is not affiliated with, endorsed by, or maintained by TELUS. Refer to the official project instructions and consent documents for authoritative requirements.


## Local security model and limitations

- The app processes photographs in the browser and stores them in this browser profile's IndexedDB. It has no application API that receives or uploads image bytes.
- Local IndexedDB records are **not encrypted by this app**. Anyone with access to the same unlocked browser profile or device account may be able to access them. Use a trusted, secured device and browser profile.
- ZIP exports are unencrypted copies. Store, transfer and delete them with the same care as the original facial photographs.
- The organizer preserves the original image bytes. Embedded metadata (which may include capture time, device details or location, depending on the source file) may remain in the image and export.
- The app's delete controls remove records from its IndexedDB database; they do not guarantee forensic erasure from browser backups, operating-system storage, synced folders or exported archives.
- Browser storage quota estimates and persistence requests are advisory. The browser or operating system can still evict local data or deny writes; export a secure backup when needed.
- Response headers disable framing, MIME sniffing and unnecessary camera/microphone/geolocation permissions. These controls do not replace device security, official consent, or a professional privacy/security review.
