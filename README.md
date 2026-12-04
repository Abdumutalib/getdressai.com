# Дунё тили AI

Local multilingual learning platform. The catalog includes 783 lessons across 13 languages. Sign in to preserve per-language progress and review due dates. Conversation lessons include translations, model-based writing exercises, and local device speech synthesis where a matching voice is installed. Each language closes with a grammar lesson, a reading and free-writing lesson, and a cumulative assessment. Signed-in learners can save one private writing draft per writing lesson. The foundation assessment covers the included material only and does not certify a CEFR level. Advanced proficiency courses, speech evaluation and browser/device QA are pending. Course records use language IDs and per-language writing direction, and lesson IDs are stable for progress tracking. Existing Arabic lessons and database records are preserved. Node.js 24 or newer. The application uses native ES modules, HTTP and SQLite without npm dependencies.

## Run

```sh
npm run build
npm test
npm start
```

Open http://127.0.0.1:4173. The learner account is at /dashboard, the admin at /admin, and the recording studio at /studio. Register with email and a password of at least 12 characters. To grant admin access from the trusted server shell, run `node server.mjs --promote user@example.com`. Registration always creates a learner. Email ownership is not verified by this implementation, so administer this release in a trusted local environment.

## Data

The default database is quran.sqlite. Configure DB_PATH to use a different file. To make a portable backup, stop the server cleanly and preserve the SQLite database and any WAL files together. Test restoration before replacing any active database. Keep backups and the database outside web assets. Default binding is loopback and PORT is 4173.

## Release gates

- Content. Add reviewed tajwid, makhraj, translations and tafsir with reviewer, canonical source and license records. Tanzil permits verbatim copies with attribution and a link under its text license, https://tanzil.net/docs/Text_License. Recitation files and translations require separate review of permission and provenance. Keep verified verses immutable and separate from AI-generated tutoring content.
- Identity. Integrate verified email and password recovery, Google and SMS with a configured identity provider. Review MFA for administrators. This version uses HttpOnly sessions, role checks, scrypt, origin checks and login throttles.
- AI and audio. Provision a server-side model account, budget, user consent and retention controls. Validate ordinary Arabic speech separately from recitation. A transcription match alone cannot validate makhraj or tajwid. Require a calibrated evaluation set and a teacher-review option before exposing recitation scores. The included recording studio stores the recording in browser memory.
- Payments. Connect an approved merchant account. Verify server webhooks against provider signatures, process event IDs idempotently, and grant access only after validating the price, currency and recorded customer. Sandbox verification and reconciliation precede activation. Paid plan amounts are initial defaults, editable by admin. Check merchant eligibility at https://stripe.com/global.
- Hosting. The local SQLite architecture requires a persistent Node host and durable disk. ChatGPT Sites hosts static content or a Cloudflare Worker, so it cannot run this Node SQLite server directly. For scaled hosting move to PostgreSQL with managed backups, shared rate limits, migrations and deployment QA.
- Remaining scope. Uzbek Latin, Russian, English and Arabic UI, media library, full admin CRUD, certificates and usage analytics.





## ElevenLabs lesson pronunciation

Copy .env.example to .env in the application directory. Configure ELEVENLABS_API_KEY (restricted to text-to-speech) and ELEVENLABS_VOICE_ID, then start with npm start. The daily limit is 3,000 input characters by default per SQLite database, counted in UTC. For reliable spend control, configure the provider key quota as well. Choose a voice suited to the target languages and review pronunciation before relying on it for instruction.

The server sends only phrase, example or passage text from the catalog and caches each audio result in SQLite. Student recordings and drafts are outside this integration. Without a configured or available provider, supported browser-local voices are used where installed. Speech generation supplies a model to listen to. Learner speech scoring and Quran recitation evaluation are separate capabilities.

The past events and future plans module adds three lessons per language, including a cumulative quiz and a private writing draft.


Each of the 13 languages includes 50 new scenario lessons in ten units. The five lessons per unit cover phrases, listening, reading, a private writing draft, and a review quiz. Listening requires an available ElevenLabs or compatible on-device voice. Drafts support practice without automatic language scoring. Course materials need native-speaker and classroom review before any proficiency claims.


## Explanation language

The course UI reads the browser's ordered language preferences, defaults to English for an unsupported locale, and allows a saved manual override. Study language and explanation language are independent. All 650 scenario lessons use the selected explanation language for translations and questions across 13 study languages and 14 explanation languages. The original 133 lessons still carry Uzbek lesson content, and account and admin screens are partially localized. Changing explanation language does not alter lesson IDs, result persistence, or the target-language audio request.
