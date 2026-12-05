# TELUS Facial Image Dataset

A personal project documenting the scope, image requirements, capture workflow, quality considerations, and privacy safeguards for a facial-image data collection initiative. The collection described here supports machine-learning research and facial-recognition model training.

> This repository is an independent project note. It is not an official TELUS portal or submission system. Follow the current instructions and consent materials supplied by the project organizer whenever they differ from this documentation.

## Project objective

Collect a diverse set of genuine facial photographs that represent people across different capture conditions and points in time. The dataset is intended to help research teams evaluate and improve model accuracy and robustness across real-world variation, including:

- Facial orientation and head pose.
- Lighting conditions and image quality.
- Natural facial expressions.
- Accessories and appearance differences.
- Indoor, outdoor, and other everyday surroundings.
- Changes in a participant's appearance over time.

The collection combines recent neutral-expression selfies, guided head-pose photographs, and older facial photographs from the participant's own photo collection.

## Image categories

### 1. Current neutral-expression selfies

Recent, clear, front-facing photographs with a natural neutral expression. These provide consistent frontal identity-reference samples.

Capture considerations:
- Face the camera directly, unless the official instructions specify otherwise.
- Keep the face visible and reasonably in focus.
- Use a natural, relaxed, neutral expression.
- Avoid obstructing the face with hands, objects, or heavy shadows.
- Follow the organizer's rules for lighting, accessories, filters, and image editing.

### 2. Current guided head-pose photographs

Current selfies captured while following the specific head-direction or pose instructions assigned by the project.

Capture considerations:
- Read the direction for each requested pose before taking the photograph.
- Turn the head as instructed rather than substituting an arbitrary angle.
- Keep the face visible and the image sufficiently clear for review.
- Capture each requested direction as a separate image when required.
- Follow any official guidance about camera distance, framing, expression, and background.

The purpose of these photographs is to introduce variation in facial orientation and viewing angle.

### 3. Historical facial photographs

Older facial photographs selected from the participant's personal photo gallery. These samples represent genuine changes in appearance over time.

Selection considerations:
- Choose authentic older photographs of the participant.
- Prefer images where the face is visible and reviewable.
- Include different years or periods when suitable photographs are available.
- Do not fabricate, alter, or guess capture dates.
- Use an approximate year only when it is reasonably known.
- Submit only photographs the participant has the right and permission to share.

## Submission scope and workflow

This is described as a one-time image-submission assignment rather than an ongoing image collection activity.

The supplied task instructions specify:
- **Target submission range:** approximately 20–30 images.
- **Minimum validity requirement:** at least 20 images must pass quality review.
- **Practical submission recommendation:** prepare around 30 images so that some may be rejected during quality review while the valid-image requirement can still be met.
- **Quality review:** submissions are subject to both automated and manual quality checks.
- **Estimated task duration:** the supplied description estimates that the capture and submission process should take no more than about 30 minutes; actual time may vary depending on photo selection, capture conditions, and upload speed.

Suggested workflow:

1. Read the current official project instructions and consent/privacy information.
2. Capture the requested recent neutral-expression selfies.
3. Capture the assigned head-pose photographs, following each direction precisely.
4. Select suitable historical photographs from the participant's own gallery.
5. Review the complete set for clarity, relevance, authenticity, and compliance.
6. Confirm the set contains enough images to account for possible quality-control rejections.
7. Upload the images through the official project submission process.
8. Retain any submission confirmation or status information provided by the official platform.

The counts above describe the overall submission guidance. They do not establish a required quota for each image category. Use the official task instructions for category-specific counts and exact capture directions.

## Image quality and review checklist

All submitted images may be evaluated through automated and manual quality control. Review each photograph before submission.

- **Face visibility:** The participant's face should be sufficiently visible for review.
- **Focus and clarity:** Avoid excessive blur, motion blur, or very low-resolution images.
- **Framing:** Keep the face within the image and avoid accidental cut-offs.
- **Pose compliance:** Make sure guided head-pose images match the requested direction.
- **Expression:** Include the requested neutral-expression reference images.
- **Lighting:** Preserve realistic lighting variation, but avoid conditions that obscure important facial features.
- **Authenticity:** Use genuine photographs; do not create synthetic or misleading substitutes.
- **Accessories:** Include accessory variation only where permitted by the official instructions.
- **Environment:** Natural variation in everyday surroundings may be useful where allowed.
- **Historical relevance:** Older images should genuinely represent the participant's earlier appearance.
- **Instruction compliance:** Follow the official rules for filters, retouching, cropping, duplicates, file formats, and other restrictions.

This checklist is general guidance, not a guarantee that an image will be accepted. The project organizer's current quality criteria take precedence.

## Qualification and technical requirements

The supplied role description does not require a specific educational background or specialist technical skill.

Participants are expected to:
- Be comfortable browsing the internet.
- Be able to communicate in English.
- Have access to a smartphone meeting the stated minimum operating-system requirements:
  - Android 4.2 or later.
  - iOS 14.0 or later.
- Have a reliable, high-speed internet connection for uploading photographs.

The task is intended to be completed using a supported smartphone and an internet connection.

## Participation arrangement

The supplied description characterizes participation as an independent activity rather than a standard employment role. It states that there is no fixed legal notice period for discontinuing participation, while reasonable notice is expected. Refer to the actual participant agreement and applicable terms for authoritative details.

## Privacy, consent, and responsible image handling

Facial photographs are sensitive personal and biometric-related data. Before taking or submitting photographs, review the official consent and privacy documentation and understand:

- The purposes for which submitted photographs will be used.
- Whether photographs or derived biometric data may be shared with third parties.
- How long photographs and derived data will be retained.
- Whether and how participants can request deletion or withdraw consent.
- Applicable access controls, security measures, and data-processing practices.
- The geographic locations and parties involved in processing, where disclosed.

Only submit photographs you have the right and permission to share. Do not upload another person's photographs without their permission. Do not commit private facial images, identity documents, consent forms, or other personal data to this public GitHub repository.

## Local organizer behavior

The companion local organizer provides category-specific reminders for neutral selfies, guided head poses, and historical photographs. These are general usability prompts only; they do not replace the official task instructions.

The organizer can:
- Organize photographs by the three project categories.
- Display locally tracked category counts and collection progress.
- Allow an existing image to be replaced; replacing it resets the local review state for that image.
- Store optional approximate capture years and context notes for historical photographs.
- Sort historical photographs chronologically while keeping images with unknown dates visible.
- Display browser-reported storage estimates where the browser supports the Storage API.
- Allow the participant to delete participant records and photographs from the current browser's local database.

The organizer does not infer head pose, detect or verify identity, or determine official acceptance. Local counts and progress indicators are organizational aids, not provider acceptance results or required category quotas.

## Local data controls, security, and limitations

- The application processes photographs in the browser and stores them in the current browser profile's IndexedDB. The application has no backend API that receives or uploads image bytes.
- IndexedDB records are **not encrypted by this application**. Anyone with access to the same unlocked browser profile or device account may be able to access them. Use a trusted, secured device and browser profile.
- ZIP exports are unencrypted copies. Store, transfer, and delete them with the same care as the original facial photographs.
- The organizer preserves original image bytes. Embedded metadata may include capture time, device details, or location, depending on the source file.
- The app's delete controls remove records from its IndexedDB database. They do not guarantee forensic erasure from browser backups, operating-system storage, synced folders, or exported archives.
- Browser storage quota estimates and persistence requests are advisory. The browser or operating system can still evict local data or deny writes. Keep any necessary backup in a secure location.
- Response headers disable framing, MIME sniffing, and unnecessary camera, microphone, and geolocation permissions. These controls do not replace device security, official consent, or a professional privacy/security review.

## Repository scope

This repository documents:
- Project objective and intended dataset use.
- The three facial-image categories.
- Submission scope and participant workflow.
- General image quality and review considerations.
- Qualification and smartphone/internet requirements.
- Privacy, consent, and responsible image handling.
- Local organizer behavior, storage, and limitations.

It is not an official TELUS submission portal, does not submit images to the project organizer, and should not contain participant facial images or other personal data.

## Disclaimer

This documentation is based on the project description supplied for reference and is maintained independently. It is not affiliated with, endorsed by, or maintained by TELUS. Project instructions, acceptance criteria, consent terms, and privacy notices provided through the official platform are authoritative and may change.

## Development

Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Run the quality checks before opening a pull request:

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

The GitHub Actions workflow runs the same checks for pull requests and pushes to `main`. Browser tests cover Chromium, Firefox, WebKit, and the configured mobile device profiles.

The image-quality indicators are advisory brightness and sharpness heuristics only. They do not detect faces, validate identity or pose, or predict acceptance by the project organizer.
