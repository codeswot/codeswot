export {};

interface ListReply<T> {
  items: T[];
}

interface ProfileRow {
  id: string;
  introHeader: string;
  intro: string;
  about: string;
  favoriteTools: string[];
  footTag: string;
}

interface ExperienceRow {
  id: string;
  company: string;
}

interface TechnologyRow {
  id: string;
  name: string;
}

interface ProjectRow {
  id: string;
  title: string;
  order: number;
}

interface QuoteRow {
  id: string;
  quote: string;
}

const pbUrl = (process.env.PB_URL ?? 'https://api.codeswot.dev').replace(/\/$/, '');
const pbEmail = process.env.PB_EMAIL ?? '';
const pbPassword = process.env.PB_PASSWORD ?? '';

if (!pbEmail || !pbPassword) {
  throw new Error('Set PB_EMAIL and PB_PASSWORD environment variables before running sync-cv.');
}

const request = async <T>(path: string, init: RequestInit = {}, token?: string): Promise<T> => {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', token);
  const response = await fetch(`${pbUrl}${path}`, { ...init, headers });
  if (!response.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} failed (${response.status}): ${await response.text()}`);
  }
  return (await response.json()) as T;
};

const authenticate = async (): Promise<string> => {
  const auth = await request<{ token: string }>('/api/collections/_superusers/auth-with-password', {
    method: 'POST',
    body: JSON.stringify({ identity: pbEmail, password: pbPassword }),
  });
  return auth.token;
};

const normalizeCompany = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]/g, '');

const COMPANY_ALIASES: Record<string, string[]> = {
  stonetechsquare: ['stonetechsquare'],
  moniepointgroup: ['moniepointgroup'],
  geeksaxis: ['geeksaxis', 'featuremind'],
  palgocom: ['palgocom', 'palgo'],
  lexingtontechnologies: ['lexingtontechnologies', 'lexintontechnologies'],
};

const CV_PROFILE = {
  introHeader: 'Hi 👋 I am Codeswot. I turn code into stuff.',
  intro:
    'Senior fullstack engineer with 7 years of production experience across Node.js/TypeScript backends, Next.js web, and Flutter mobile. CTO at Stone Tech Square, leading 10–12 developers and owning features from planning through launch and after.',
  about:
    'Senior fullstack engineer with 7 years of production experience across Node.js/TypeScript backends, Next.js web, and Flutter mobile. Currently serving as CTO at Stone Tech Square, leading 10–12 developers and owning products from architecture through launch and ongoing iteration.\n\nStrong with PostgreSQL (Drizzle ORM, PgBouncer, partial unique indexes, transactions), Redis, BullMQ, idempotent payment and job pipelines, and offline-first, sync-heavy systems using PowerSync, MQTT, SQLite, and Nostr.',
  favoriteTools: [
    'TypeScript & Node.js',
    'Flutter & Dart',
    'Next.js & React',
    'PostgreSQL & Redis',
    'Docker & Dokploy',
    'Nostr & Rust',
  ],
  footTag: 'Built with coffee ☕, Next.js, and PocketBase by codeswot',
};

const CV_EXPERIENCE = [
  {
    company: 'Stone Tech Square',
    title: 'Chief Technology Officer',
    location: 'Kaduna, Nigeria',
    start: '2025-07-01 00:00:00.000Z',
    end: '',
    current: true,
    links: [] as string[],
    description: [
      'Lead a team of 10–12 developers delivering backend, web and mobile products for Nigerian businesses; own technical plans, delivery and ongoing iteration after launch.',
      'Architect NestJS + PostgreSQL (Drizzle, PgBouncer) + Redis backends with BullMQ job queues, Next.js web apps and Flutter mobile clients, deployed with Docker and Dokploy across load-balanced servers.',
      'Design for concurrency and data integrity: per-day device billing with timezone-aware day boundaries, and a database unique index that allows only one active license per device.',
      "Run the team's self-hosted GitLab and on-prem build machines (macOS/iOS, Android, Docker backend builds), with a two-channel release model: staging to TestFlight, Android internal testers and staging servers, and main to production stores and servers.",
      'Host production on self-hosted VPS servers: Dokploy for orchestration, dedicated Postgres and Redis nodes, auto-restart and backups to Cloudflare R2.',
      'Design multi-tenant systems where tenant and branch context is resolved server-side per request, and ship versioned APIs (/api/v1) with a deprecation window so older mobile clients keep working.',
      'Set engineering standards across the team: strict TypeScript with no "any", OOP structure, and industry-standard testing.',
    ].join('\n'),
  },
  {
    company: 'Moniepoint Group',
    title: 'Senior Mobile Engineer',
    location: 'Lagos, Nigeria',
    start: '2024-12-01 00:00:00.000Z',
    end: '2025-07-31 00:00:00.000Z',
    current: false,
    links: [] as string[],
    description: [
      'Built scalable Flutter applications using MVVM architecture.',
      'Wrote widget, unit and integration tests, reaching roughly 80% coverage.',
      'Contributed to CI/CD mobile release pipelines to automate builds, test runs, and tester/production deployments.',
      'Conducted peer code reviews across Flutter pull requests to enforce MVVM architecture, maintainability, and test standards.',
      'Collaborated with backend, QA, and design teams to ship reliable cross-platform features and maintain production stability.',
    ].join('\n'),
  },
  {
    company: 'GeeksAxis',
    title: 'Software Engineer',
    location: 'Remote',
    start: '2023-06-01 00:00:00.000Z',
    end: '2024-10-31 00:00:00.000Z',
    current: false,
    links: [] as string[],
    description: [
      'Built TypeScript / Node.js backend services for the mobile clients: REST endpoints, authentication and the data layer.',
      'Built the coupon redemption feature for Nahdi, a medical e-commerce app serving 1M+ users across the UAE, Saudi Arabia and Kuwait.',
      'Built native iOS (Swift/SwiftUI) and Android (Kotlin) modules for features needing direct platform access.',
      'Collaborated with backend and QA teams and led code reviews to maintain production quality.',
    ].join('\n'),
  },
  {
    company: 'Palgo.com',
    title: 'Mobile | Node.js Developer',
    location: 'Delaware, USA',
    start: '2021-10-01 00:00:00.000Z',
    end: '2023-06-30 00:00:00.000Z',
    current: false,
    links: ['https://palgo.com/'],
    description: [
      'Integrated KIN blockchain payouts in Node.js, giving users near-instant early access to earnings versus the multi-day settlement window.',
      'Built an offline-first chat layer with SQLite and Firebase in Flutter, reducing Firebase reads and speeding message and image loading.',
      'Shipped one Flutter codebase across web, macOS, Windows, Android and iOS.',
      'Translated designs into Flutter UI with the design team and iterated on user feedback.',
    ].join('\n'),
  },
  {
    company: 'Lexington Technologies',
    title: 'Mobile Engineer',
    location: 'Kaduna, Nigeria',
    start: '2018-08-01 00:00:00.000Z',
    end: '2021-10-01 00:00:00.000Z',
    current: false,
    links: ['https://lexingtontechnologies.ng/'],
    description: [
      'Delivered solutions for private clients and the state government in a team of five, alongside the CTO.',
      'Migrated the app from native Android (Kotlin) to Flutter, enabling cross-platform support.',
      'Built and maintained the Naamis inventory system in Flutter across web, desktop and mobile, improving usability.',
      'Connected Flutter apps to IoT devices over cached HTTP and MQTT, cutting redundant API traffic; added geofencing with Google Maps and responsive light and dark theming.',
    ].join('\n'),
  },
];

interface CvProject {
  title: string;
  description: string;
  links: string[];
  technologies: string[];
  order: number;
  featured: boolean;
  kicker: string;
  pitch: string;
  problem: string;
  built: string;
  role: string;
  year: string;
  team: string;
  industries: string[];
  diagram: string;
}

const paragraphs = (...blocks: string[]): string => blocks.join('\n\n');

const CV_PROJECTS: CvProject[] = [
  {
    title: 'Bookify',
    description:
      'Offline-first, multi-tenant ERP for Nigerian businesses. Branch devices form a local mesh over mDNS and keep trading with the internet down, then reconcile to the cloud through PowerSync when it returns.',
    links: ['https://usebookify.com'],
    technologies: [
      'Flutter',
      'NestJS',
      'Next.js',
      'PostgreSQL',
      'Drizzle',
      'PgBouncer',
      'Redis',
      'PowerSync',
      'mDNS',
      'Rust',
      'SQLite',
      'Docker',
      'Firebase',
      'GitLab CI/CD',
    ],
    order: 0,
    featured: true,
    kicker: 'Offline-first ERP',
    pitch:
      'A multi-tenant ERP that keeps every branch of a Nigerian business trading through power and internet outages.',
    problem: paragraphs(
      'Nigerian businesses run on unreliable power and unreliable internet. When the grid or the ISP drops, cloud-only POS and ERP tools stop dead, and every branch stops selling with them.',
      'The fallbacks make it worse. Sales get written down and keyed in later, stock stops matching between branches, and the owner loses the one thing an ERP is meant to give them: a single view of sales and stock they can trust.',
      'Licensing has its own trap. Software sold per device gets shared, cloned or left running on lost hardware, and billing it fairly means knowing exactly which devices were active on which day.',
    ),
    built: paragraphs(
      'A Flutter POS that treats the network as optional. Every device keeps its own SQLite database, so a sale never waits on a server.',
      'Devices on the same branch network discover each other over mDNS and form a local mesh, syncing sales and stock between themselves with no internet at all. When connectivity returns, PowerSync reconciles each device with PostgreSQL in the cloud.',
      'The cloud side is a multi-tenant NestJS API on PostgreSQL (Drizzle, PgBouncer) with Redis, plus a Next.js web app. Tenant and branch context is resolved on the server for every request, and the API is versioned (/api/v1) with a deprecation window so older POS builds keep working.',
      'Licensing is enforced by the database, not just the app: a partial unique index allows only one active license per device, with revocation and replacement flows on top. Billing runs per device per day, with timezone-aware day boundaries.',
    ),
    role: 'CTO, architecture and delivery',
    year: '2025–present',
    team: '10–12 engineers',
    industries: ['ERP', 'Retail'],
    diagram: 'bookify',
  },
  {
    title: 'Zapbook',
    description:
      'Nostr-native, offline-first social reading app. Reading circles finish books together with daily streaks, live leaderboards, chapter quizzes and real rewards for top readers.',
    links: ['https://zapbook.space'],
    technologies: ['Flutter', 'Nostr', 'Marmot', 'OpenMLS', 'Rust', 'SQLite'],
    order: 1,
    featured: true,
    kicker: 'Nostr-native social reading',
    pitch:
      'Turns reading from a solitary chore into a competitive group sport, with streaks, leaderboards, quizzes and real rewards.',
    problem: paragraphs(
      'Long-form reading loses to short-form feeds. People start books with good intentions and drift off a few chapters in, and reading alone gives them nothing to keep them going.',
      'Book clubs help, but they run on group chats and goodwill: no shared progress, no way to tell who actually read the chapter, and nothing that rewards finishing. Most social reading apps also own your identity and your group, so the community lives and dies with one company’s servers.',
    ),
    built: paragraphs(
      'A Flutter app that turns a reading group into a structured, competitive circle. Members keep daily reading streaks, climb a live leaderboard and take a comprehension quiz for each chapter, generated on the device by AI. The top readers earn real monetary rewards.',
      'It is Nostr-native, so identity and social data are not locked to one server. Group messaging runs on the Marmot protocol, with a Rust core on OpenMLS that end-to-end encrypts every group message before it reaches the relays.',
      'It is offline-first on SQLite: progress, streaks and quizzes keep working with no signal and sync once the phone is back online.',
    ),
    role: 'Creator',
    year: '',
    team: '',
    industries: ['Education', 'Social'],
    diagram: 'zapbook',
  },
  {
    title: 'Codeswot',
    description:
      'This site. A Next.js portfolio on Cloudflare, a self-hosted Go + PocketBase backend, and a Flutter admin app for content, live visitor chat and WebRTC voice calls.',
    links: [
      'https://codeswot.dev',
      'https://github.com/codeswot/codeswot',
      'https://v4.brittanychiang.com',
    ],
    technologies: [
      'Next.js',
      'Go',
      'PocketBase',
      'Flutter',
      'WebRTC',
      'Cloudflare',
      'Docker',
      'Firebase',
    ],
    order: 2,
    featured: true,
    kicker: 'Self-hosted portfolio and real-time platform',
    pitch:
      'This site: a portfolio you can chat with and call from the browser, backed by a self-hosted Go and PocketBase platform I run myself.',
    problem: paragraphs(
      'A portfolio is often the first thing a client sees, and a static page with a contact form leaves them waiting on an email to find out whether anyone is there.',
      'The first version ran on Firebase, so the content and every conversation sat on a platform I did not control.',
      'I wanted visitors to reach me in real time, by text or by voice, and to own every part of the stack that makes that work.',
    ),
    built: paragraphs(
      'A monorepo with three parts that share one backend.',
      'The portfolio is built with Next.js on Cloudflare Workers. Visitors can chat with me and call me from the browser without signing up.',
      'The backend is Go on PocketBase, in Docker behind a Cloudflare Tunnel, with files and daily backups on Cloudflare R2. Visitors get anonymous accounts that can only read and write their own chat, and realtime enforces the same rules. Voice calls run on Cloudflare Realtime SFU and TURN: the Go service relays WebRTC signalling with the app secret kept on the server, and each side can only publish its own track and receive the other’s.',
      'The admin is a Flutter app for macOS, iOS and Android with push notifications. From it I edit every piece of content, answer chats and pick up calls natively with flutter_webrtc.',
      'Most of the design is inspired by Brittany Chiang’s v4 portfolio (v4.brittanychiang.com). Credit to her for the look and feel this site builds on.',
    ),
    role: 'Design, backend, web and mobile',
    year: '2023–present',
    team: 'Solo',
    industries: ['Messaging', 'Content management'],
    diagram: 'codeswot',
  },
  {
    title: 'Whitenoise',
    description:
      'Open-source end-to-end encrypted messenger on Marmot (OpenMLS + Nostr). Former core contributor, leading the mobile app.',
    links: ['https://whitenoise.chat'],
    technologies: ['Flutter', 'Rust', 'Nostr', 'Marmot', 'OpenMLS'],
    order: 3,
    featured: false,
    kicker: 'End-to-end encrypted messenger',
    pitch:
      'An open-source messenger with end-to-end encrypted groups, no phone number and no central server, built on Marmot (OpenMLS over Nostr).',
    problem: paragraphs(
      'Mainstream messengers encrypt the content but still sit in the middle: they tie you to a phone number, hold the metadata, and can be blocked or switched off in one place.',
      'Secure group chat is also hard to get right. Encrypting a conversation between two people is well understood; keeping a group’s keys correct as people join, leave and lose devices is not.',
    ),
    built: paragraphs(
      'As a core contributor I led the Flutter mobile app, working across the app and the Rust core underneath it.',
      'Messages use the Marmot protocol: MLS group encryption through OpenMLS, carried over Nostr relays, so there is no central server to trust and no phone number to hand over. MLS gives groups forward secrecy and post-compromise security as members come and go.',
      'The mobile work was about making keys, relays and group membership feel like an ordinary messenger.',
    ),
    role: 'Core contributor, mobile lead',
    year: '',
    team: 'Open source',
    industries: ['Messaging', 'Privacy'],
    diagram: '',
  },
  {
    title: 'ZenDial',
    description:
      'Privacy-first, minimalist Android dialer. Every incoming call is silent unless a contact or group has earned the right to ring. Flutter on top of native Kotlin Telecom services.',
    links: ['https://zendial.geeksaxis.com/'],
    technologies: ['Flutter', 'Kotlin', 'SQLite'],
    order: 4,
    featured: false,
    kicker: 'Android system dialer',
    pitch:
      'A privacy-first dialer that flips the default: every call is silent unless a contact earns the right to ring.',
    problem: paragraphs(
      'Phones treat every incoming call the same. A spam robodialer, an unscheduled check-in and an urgent family call all get the same high-priority interruption.',
      'Do Not Disturb is too rigid to fix it, and third-party call blockers rarely integrate at the level of the system dialer. Most miss VoIP calls from apps like WhatsApp entirely.',
    ),
    built: paragraphs(
      'A replacement for the stock Android phone app that flips the default: silence first, and a contact or group earns the right to ring.',
      'Custom Kotlin services extend Android’s CallScreeningService and InCallService to intercept incoming cellular and VoIP calls at the OS level and apply deterministic routing rules before the phone makes a sound. They talk both ways with the Flutter UI over typed platform channels.',
      'The interface is low-friction and distraction-free, in Material 3 Expressive. Everything is local-first: the contact index, call logs and routing rules stay on the device in SQLite, with no analytics SDKs, no background tracking and no cloud sync.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['Telecom', 'Privacy'],
    diagram: 'zendial',
  },
  {
    title: 'Sound Send',
    description:
      'A party trick: send a message from one phone to another as sound or as light. One phone plays tones or blinks; the other decodes them through its microphone or camera. Nothing goes over the network.',
    links: ['https://fun.codeswot.dev/sound-send/', 'https://github.com/codeswot/partyTrick'],
    technologies: ['Svelte', 'TypeScript', 'ggwave', 'WebAssembly', 'Go', 'Docker'],
    order: 5,
    featured: false,
    kicker: 'Party trick · data over sound and light',
    pitch:
      'Two phones, no network: one plays a message as tones or blinks it as light, and the other turns it back into words.',
    problem: paragraphs(
      'Every way of getting a message from one phone to the one next to it goes through something else: Wi-Fi, Bluetooth pairing, a QR code, an app both people need to install, or a server in another country.',
      'Sound and light are already there. The question was whether a web page, with nothing but a speaker, a microphone, a screen and a camera, could carry text, photos and drawings across a table reliably enough to feel like magic.',
    ),
    built: paragraphs(
      'A PWA in Svelte 5 and TypeScript, served by a single stateless Go binary. The server only delivers the page; the two devices never talk over the network.',
      'Over sound, messages are encoded with ggwave (WASM) behind my own Modem interface, played through the speaker and decoded from raw microphone samples in an AudioWorklet, in the audible or ultrasonic range. Up to 140 bytes go in one burst; longer text and photos are cut into pieces, and a resend fills any gaps. Photos are shrunk and stripped of their file packaging to fit a byte budget, then rebuilt on the other side.',
      'Over light, it uses my own blink code: the sender’s screen or torch blinks a wake-up beat, a start marker, a length, the bytes and a checksum. The receiver finds the blinking lamp in the camera picture, learns the tempo from the wake-up beat, and decodes it; with colour, each blink carries three bits.',
      'Extras: an optional PIN seals messages with AES, a reply chime tells a repeating sender to stop, auto listen wakes the receiver on a chime, received links, Wi-Fi details and Lightning invoices become one-tap actions, and each screen shows the message as a score of tones or a tape of blinks.',
      'The modem is tested end to end without hardware: unit tests loop text through a waveform and back at 48 and 44.1 kHz, and browser tests feed Chromium a fake microphone and a generated video of a blinking lamp.',
    ),
    role: 'Creator',
    year: '2026',
    team: 'Solo',
    industries: ['Party tricks', 'Messaging'],
    diagram: '',
  },
  {
    title: 'Cap Wallet',
    description:
      'Self-custody wallet for payments, cards, swaps and markets across chains, with an AI assistant that scans contracts before you sign.',
    links: ['https://capwallet.app'],
    technologies: ['Flutter', 'Breez SDK', 'Solidity', 'Go'],
    order: 6,
    featured: false,
    kicker: 'Self-custody multichain wallet',
    pitch:
      'One self-custody wallet for payments, cards, swaps and markets across chains, with an AI assistant that checks contracts before you sign.',
    problem: paragraphs(
      'Self-custody usually means juggling apps: a wallet per chain, a separate card, a separate exchange.',
      'And when an app asks you to sign a contract, most wallets show you something you cannot read. Signing blind is one of the easiest ways to lose funds.',
    ),
    built: paragraphs(
      'A Flutter wallet where users keep their own keys and still get everyday money features: payments, cards, swaps and markets across chains.',
      'Lightning payments run on the Breez SDK, alongside Solidity contracts and Go services.',
      'An AI assistant scans a contract before you sign it, so risky approvals are caught before they reach the chain.',
    ),
    role: 'Core contributor',
    year: '',
    team: '',
    industries: ['Wallets', 'Crypto', 'Fintech', 'AI'],
    diagram: '',
  },
  {
    title: 'Volt (React Native)',
    description:
      'Open-source Bitcoin wallet, built in React Native and TypeScript. Core contributor.',
    links: ['https://github.com/Zero-1729/volt'],
    technologies: ['React Native', 'TypeScript'],
    order: 7,
    featured: false,
    kicker: 'Open-source Bitcoin wallet',
    pitch: 'An open-source Bitcoin wallet in React Native and TypeScript, where anyone can read the code that holds their keys.',
    problem:
      'A Bitcoin wallet asks you to trust it with your keys. A closed-source wallet asks you to do that without being able to check how they are handled.',
    built:
      'Contributed to Volt as a core contributor: an open-source Bitcoin wallet written in React Native and TypeScript, developed in the open so anyone can audit it.',
    role: 'Core contributor',
    year: '',
    team: 'Open source',
    industries: ['Wallets', 'Bitcoin', 'Crypto'],
    diagram: '',
  },
  {
    title: 'Volt (iOS)',
    description:
      'The native iOS version of the Volt Bitcoin wallet, written in Swift. Core contributor.',
    links: ['https://github.com/Zero-1729/volt-ios'],
    technologies: ['Swift'],
    order: 8,
    featured: false,
    kicker: 'Native iOS Bitcoin wallet',
    pitch: 'The native Swift version of the open-source Volt Bitcoin wallet.',
    problem:
      'A cross-platform wallet is a compromise on iOS. A native build gets the platform’s own UI and security features without a JavaScript layer in between.',
    built:
      'Contributed to the native iOS version of Volt as a core contributor, written in Swift and developed in the open alongside the React Native app.',
    role: 'Core contributor',
    year: '',
    team: 'Open source',
    industries: ['Wallets', 'Bitcoin', 'Crypto'],
    diagram: '',
  },
  {
    title: 'Nahdi',
    description:
      'Medical e-commerce app serving 1M+ users across the UAE, Saudi Arabia and Kuwait. Worked mainly on the Flutter app and on the backend: Contentful-driven content, feature flags, coupon redemption and animations. Built at GeeksAxis.',
    links: [
      'https://www.nahdionline.com',
      'https://play.google.com/store/apps/details?id=com.nahdi.main',
    ],
    technologies: ['Flutter', 'TypeScript', 'NodeJs', 'Contentful'],
    order: 9,
    featured: false,
    kicker: 'Medical e-commerce',
    pitch:
      'A Flutter medical e-commerce app with over a million users across the UAE, Saudi Arabia and Kuwait, where content and features change without waiting on an app release.',
    problem: paragraphs(
      'Nahdi sells medicine and health products to over a million users across the UAE, Saudi Arabia and Kuwait. At that scale every release reaches three markets at once, and a broken flow costs real orders.',
      'The business also moves faster than app store releases. Banners, campaigns and promotions change constantly, and new features need to roll out gradually and be switched off quickly if something goes wrong.',
    ),
    built: paragraphs(
      'At GeeksAxis I worked mainly on the Flutter mobile app, and on the TypeScript and Node.js backend behind it.',
      'Content is driven by Contentful, so the team updates screens, banners and campaigns from the CMS without shipping a new build. New features ship behind feature flags, so they roll out gradually and can be switched off without a release.',
      'I built a range of customer-facing features across the app, including coupon redemption on both the backend and the app, and the app’s Flutter animations, which make screens and interactions feel smooth and polished.',
      'On the backend I worked on REST endpoints, authentication and the data layer, alongside the backend and QA teams, and reviewed code to keep production quality high.',
    ),
    role: 'Mobile and backend engineer at GeeksAxis',
    year: '2023–2024',
    team: '',
    industries: ['E-commerce', 'Health'],
    diagram: '',
  },
  {
    title: 'SkuidPay',
    description:
      'P2P crypto trading automation with idempotent payment triggers, Postgres-based distributed rate limiting, cohort scheduling and per-user audit reports.',
    links: ['https://skuidpay.com'],
    technologies: ['NestJS', 'PostgreSQL', 'Flutter', 'Cloud Run'],
    order: 10,
    featured: false,
    kicker: 'P2P crypto trading automation',
    pitch:
      'Automates the peer-to-peer crypto trading loop without ever paying anyone twice.',
    problem: paragraphs(
      'Peer-to-peer crypto traders run the same loop all day: watch for orders, confirm payments, release funds. Doing it by hand is slow.',
      'Automating it naively is dangerous. A retried or duplicated trigger can pay someone twice, and exchange APIs cut off anyone who calls them too fast.',
    ),
    built: paragraphs(
      'A NestJS and PostgreSQL platform with a Flutter client, running on Cloud Run.',
      'Payment triggers carry idempotency keys and fire from a polling sweep, so a retry or a crashed worker cannot send the same payment twice. Rate limiting is distributed and lives in Postgres, so every Cloud Run instance shares one budget.',
      'Users are scheduled in cohorts, and each gets a per-user audit report of what the automation did on their behalf.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['Wallets', 'Crypto', 'Fintech'],
    diagram: '',
  },
  {
    title: 'Vapp Consulting',
    description:
      'Visa and relocation platform for African travellers, with an itinerary planner, application tracking and a relocation companion covering 50+ destinations.',
    links: ['https://vappconsulting.com', 'https://emigrates.vappconsulting.com'],
    technologies: ['Next.js', 'NestJS', 'TypeScript', 'PostgreSQL', 'Cloudflare', 'Docker'],
    order: 11,
    featured: false,
    kicker: 'Visa and relocation platform',
    pitch:
      'A self-service visa platform for African travellers that ranks on Google and follows applicants from eligibility check to embassy appointment.',
    problem: paragraphs(
      'Applying for an international visa usually means fragmented paperwork, opaque processing timelines and a lot of back-and-forth with agents.',
      'Travellers struggled to find clear, country-specific requirements through search, and once they had submitted, they could not see where their documents stood.',
    ),
    built: paragraphs(
      'A fast, self-service web platform built to rank organically on Google and guide applicants from the first eligibility check to tracking after submission.',
      'An itinerary planner organises day-by-day schedules alongside the flight reservations, hotel bookings and travel insurance a visa application needs. Application tracking shows every stage of a file, from expert document review to embassy appointment, so nobody has to chase for a status.',
      'Technical SEO is built in: semantic page structure, dynamic metadata, JSON-LD structured data, clean URLs and automated sitemaps, so each country’s visa page is indexed cleanly and ranks for high-intent searches.',
      'It grew into Emigrate (emigrates.vappconsulting.com), a global mobility platform for skilled work sponsorship, study visas, permanent residency and family reunification across 50+ destinations, with an anonymous eligibility wizard, live passport-restriction checks and a client dashboard for long-running relocations.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['Travel'],
    diagram: '',
  },
  {
    title: 'PalGo',
    description:
      'Social commerce that helps people digitize and monetize their assets and skills, connecting buyers and sellers.',
    links: [
      'https://palgo.com/',
      'https://play.google.com/store/apps/details?id=io.palgo.app/',
      'https://apps.apple.com/us/app/palgo/id1564038164/',
    ],
    technologies: ['Flutter', 'NodeJs', 'Codemagic', 'Firebase', 'Solidity'],
    order: 12,
    featured: false,
    kicker: 'Social commerce',
    pitch: 'Social commerce where people sell their assets and skills, and get paid out in near real time.',
    problem: paragraphs(
      'Plenty of people have skills and assets worth paying for but no simple way to sell them online.',
      'For small sellers, slow payouts hurt too: waiting days for earnings to settle squeezes the cash flow they depend on.',
    ),
    built: paragraphs(
      'Shipped one Flutter codebase across web, macOS, Windows, Android and iOS, turning designs into UI with the design team and iterating on user feedback.',
      'Integrated KIN blockchain payouts in Node.js, giving users near-instant early access to their earnings instead of a multi-day settlement window.',
      'Built an offline-first chat layer with SQLite and Firebase that cut Firebase reads and made messages and images load faster.',
    ),
    role: 'Mobile and Node.js developer',
    year: '2021–2023',
    team: '',
    industries: ['E-commerce', 'Crypto'],
    diagram: '',
  },
  {
    title: 'JanguAsk',
    description:
      'Q&A and learning community: ask questions in any subject, get answers from people who know, and share videos, lecture materials and quizzes.',
    links: ['https://janguask.com/', 'https://play.google.com/store/apps/details?id=com.janguask.app'],
    technologies: ['Flutter', 'NodeJs', 'Codemagic', 'ReactJs'],
    order: 13,
    featured: false,
    kicker: 'Q&A and learning community',
    pitch: 'A community where students ask anything, get rich answers, and share and practise what they learn.',
    problem:
      'Students get stuck outside class, and the good answers, notes and practice material are scattered across group chats and private folders.',
    built: paragraphs(
      'A Flutter app and React web platform on a Node.js backend, where users ask questions in any subject or field of study and get answers from a knowledgeable community.',
      'Beyond Q&A, users share educational videos and lecture materials and take multiple-choice tests and quizzes in their subjects, so asking, learning and practising happen in one place. Mobile builds ship through Codemagic.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['Education'],
    diagram: '',
  },
  {
    title: 'ResQMe',
    description:
      'AI-driven safety platform that uses geofencing to warn people when they are close to a danger zone. Built as a response to insecurity in Nigeria.',
    links: ['https://resqdash.netlify.app/'],
    technologies: ['VueJs', 'Flutter', 'TensorFlow', 'NodeJs', 'Codemagic', 'Go'],
    order: 14,
    featured: false,
    kicker: 'AI-driven safety alerts',
    pitch: 'Warns people before they walk into danger, using AI and geofenced danger zones.',
    problem:
      'Insecurity in parts of Nigeria means people can travel into danger without knowing it, and warnings, when they exist, spread late and by word of mouth.',
    built: paragraphs(
      'A data-driven platform built around AI. The Flutter app watches the user’s location against geofenced danger zones and warns them as they get close.',
      'TensorFlow powers the AI side, Go and Node.js services run the backend, and ResQDash, a Vue dashboard, presents the data.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['Public safety', 'AI'],
    diagram: '',
  },
  {
    title: 'Clock by DrecSoft',
    description:
      'Staff attendance with facial recognition that stops buddy clocking, works offline, and syncs to a cloud portal for reports.',
    links: ['https://play.google.com/store/apps/dev?id=8368045286018963207'],
    technologies: ['Flutter', 'Firebase', 'Codemagic', 'TensorFlow'],
    order: 15,
    featured: false,
    kicker: 'Face-recognition attendance',
    pitch: 'Clock-in by face, so nobody can clock in for someone else, online or offline.',
    problem:
      'Registers, PINs and cards are easy to fake: staff clock in for each other, and the falsified times flow straight into attendance records.',
    built: paragraphs(
      'A Flutter app that identifies staff with facial recognition on TensorFlow, so fake and buddy clocking stop.',
      'It works online and offline. Attendance is recorded on the device and uploaded to the cloud portal automatically, where managers monitor attendance and generate reports. Firebase backs the portal and builds ship through Codemagic.',
    ),
    role: '',
    year: '',
    team: '',
    industries: ['HR & workforce', 'AI'],
    diagram: '',
  },
];

const EXTRA_TECHNOLOGIES = ['TypeScript', 'Docker', 'Dokploy'];

const syncProfile = async (token: string) => {
  const { items } = await request<ListReply<ProfileRow>>(
    '/api/collections/profile/records?perPage=10',
    {},
    token,
  );
  if (items[0]) {
    await request(
      `/api/collections/profile/records/${items[0].id}`,
      { method: 'PATCH', body: JSON.stringify(CV_PROFILE) },
      token,
    );
    return;
  }
  await request(
    '/api/collections/profile/records',
    { method: 'POST', body: JSON.stringify(CV_PROFILE) },
    token,
  );
};

const syncExperience = async (token: string) => {
  const { items } = await request<ListReply<ExperienceRow>>(
    '/api/collections/experience/records?perPage=50',
    {},
    token,
  );
  const byKey = new Map<string, ExperienceRow>();
  for (const row of items) {
    byKey.set(normalizeCompany(row.company), row);
  }

  for (const entry of CV_EXPERIENCE) {
    const aliases = COMPANY_ALIASES[normalizeCompany(entry.company)] ?? [
      normalizeCompany(entry.company),
    ];
    const existing = aliases.map((alias) => byKey.get(alias)).find((row) => row !== undefined);
    if (existing) {
      await request(
        `/api/collections/experience/records/${existing.id}`,
        { method: 'PATCH', body: JSON.stringify(entry) },
        token,
      );
    } else {
      await request(
        '/api/collections/experience/records',
        { method: 'POST', body: JSON.stringify(entry) },
        token,
      );
    }
  }
};

const syncTechnologies = async (token: string): Promise<Map<string, string>> => {
  const { items } = await request<ListReply<TechnologyRow>>(
    '/api/collections/technologies/records?perPage=100',
    {},
    token,
  );
  const map = new Map<string, string>();
  for (const row of items) {
    map.set(row.name.toLowerCase(), row.id);
  }

  const required = new Set<string>([
    ...EXTRA_TECHNOLOGIES,
    ...CV_PROJECTS.flatMap((project) => project.technologies),
  ]);

  for (const name of required) {
    if (map.has(name.toLowerCase())) continue;
    const created = await request<TechnologyRow>(
      '/api/collections/technologies/records',
      { method: 'POST', body: JSON.stringify({ name }) },
      token,
    );
    map.set(created.name.toLowerCase(), created.id);
  }
  return map;
};

const syncProjects = async (token: string, techByName: Map<string, string>) => {
  const { items } = await request<ListReply<ProjectRow>>(
    '/api/collections/projects/records?perPage=100&sort=order,created',
    {},
    token,
  );
  const cvTitles = new Set(CV_PROJECTS.map((project) => project.title.toLowerCase()));
  const byTitle = new Map(items.map((row) => [row.title.toLowerCase(), row]));

  let legacyOrder = CV_PROJECTS.length;
  for (const row of items) {
    if (cvTitles.has(row.title.toLowerCase())) continue;
    if (row.order !== legacyOrder) {
      await request(
        `/api/collections/projects/records/${row.id}`,
        { method: 'PATCH', body: JSON.stringify({ order: legacyOrder }) },
        token,
      );
    }
    legacyOrder += 1;
  }

  for (const project of CV_PROJECTS) {
    const technologies = project.technologies
      .map((name) => techByName.get(name.toLowerCase()))
      .filter((id): id is string => id !== undefined);
    const body = { ...project, technologies };
    const existing = byTitle.get(project.title.toLowerCase());
    if (existing) {
      await request(
        `/api/collections/projects/records/${existing.id}`,
        { method: 'PATCH', body: JSON.stringify(body) },
        token,
      );
    } else {
      await request(
        '/api/collections/projects/records',
        { method: 'POST', body: JSON.stringify(body) },
        token,
      );
    }
  }
};

const fixQuoteTypo = async (token: string) => {
  const { items } = await request<ListReply<QuoteRow>>(
    '/api/collections/quotes/records?perPage=50',
    {},
    token,
  );
  for (const row of items) {
    if (!row.quote.includes('Beleive')) continue;
    await request(
      `/api/collections/quotes/records/${row.id}`,
      { method: 'PATCH', body: JSON.stringify({ quote: row.quote.replace('Beleive', 'believe') }) },
      token,
    );
  }
};

const projectsOnly = process.argv.includes('--projects-only');

const run = async () => {
  const token = await authenticate();
  if (!projectsOnly) {
    await syncProfile(token);
    await syncExperience(token);
    await fixQuoteTypo(token);
  }
  const techMap = await syncTechnologies(token);
  await syncProjects(token, techMap);
  process.stdout.write(`Synced ${projectsOnly ? 'projects' : 'CV data'} to ${pbUrl}\n`);
};

await run();
