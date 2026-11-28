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

const CV_PROJECTS = [
  {
    title: 'Codeswot',
    description:
      'Personal developer portfolio and self-hosted real-time communication platform built as a full-stack monorepo (Feb 2023 – Present). Combines a static Next.js frontend on Cloudflare Workers Static Assets, a custom Go + PocketBase backend deployed via Dokploy behind a Cloudflare Tunnel with Cloudflare R2 storage and daily backups, and a cross-platform Flutter admin dashboard (macOS, iOS, Android) for managing content, real-time visitor chat, and live WebRTC voice calls over Cloudflare Realtime Serverless SFU and TURN. Originally built on Firebase and migrated to a self-hosted stack.',
    links: ['https://codeswot.dev', 'https://github.com/codeswot/codeswot'],
    technologies: ['Next.js', 'PocketBase', 'Go', 'Flutter', 'Firebase', 'Cloudflare', 'WebRTC'],
    order: 0,
  },
  {
    title: 'Bookify',
    description:
      'Offline-first, multi-tenant ERP for Nigerian businesses that keeps every branch trading through power and internet outages. Devices on the same network discover each other over mDNS and form a local offline mesh that syncs without internet, then reconcile to the cloud through PowerSync over Postgres when connectivity returns. Includes device licensing with per-device daily billing, revocation and replacement flows enforced at the database level.',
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
    ],
    order: 1,
  },
  {
    title: 'Zapbook',
    description:
      'Nostr-native, offline-first social reading app with reading circles and on-device AI quizzes; built in spare time.',
    links: ['https://zapbook.space'],
    technologies: ['Flutter', 'Nostr', 'Marmot', 'SQLite'],
    order: 2,
  },
  {
    title: 'Whitenoise',
    description:
      'Open-source end-to-end encrypted messenger on Marmot (OpenMLS + Nostr). Core contributor leading the mobile app.',
    links: ['https://whitenoise.chat'],
    technologies: ['Flutter', 'Rust', 'Nostr', 'Marmot', 'OpenMLS'],
    order: 3,
  },
  {
    title: 'SkuidPay',
    description:
      'P2P crypto trading automation platform: idempotency-keyed payment triggers via a polling sweep, Postgres-based distributed rate limiting, cohort scheduling and per-user audit reports.',
    links: ['https://skuidpay.com'],
    technologies: ['NestJS', 'PostgreSQL', 'Flutter', 'Cloud Run'],
    order: 4,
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
    const body = {
      title: project.title,
      description: project.description,
      links: project.links,
      technologies,
      order: project.order,
    };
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
