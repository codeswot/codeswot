import { HArrow, Node, VArrow, Zone } from './parts';

export const bookifyAriaLabel =
  'Bookify architecture. In a branch, Flutter POS devices each keep a local SQLite database and find each other over mDNS, syncing as a local mesh with no internet. When the internet returns, PowerSync reconciles them with the cloud, where a multi-tenant NestJS API reaches PostgreSQL through PgBouncer. PostgreSQL enforces one active license per device. Redis and a Next.js web app sit alongside the API.';

export const Bookify = () => (
  // Top to bottom: branch (offline mesh) → PowerSync → cloud. Vertical so the sync arrow always
  // points at the cloud, whatever the column width.
  <div className="flex flex-col">
    <Zone label="branch · works offline" className="min-w-0">
      {/* Below sm the mDNS arrows drop out and the nodes sit in a 3-column grid. */}
      <div className="grid gap-2 sm:flex sm:items-center sm:gap-0">
        <Node title="Flutter POS" sub="SQLite" className="sm:flex-1" />
        <HArrow label="mDNS" both className="hidden basis-[60px] sm:flex" />
        <Node title="Flutter POS" sub="SQLite" className="sm:flex-1" />
        <HArrow label="mDNS" both className="hidden basis-[60px] sm:flex" />
        <Node title="Flutter POS" sub="SQLite" className="sm:flex-1" />
      </div>
      <p className="mx-0.5 mt-3.5 font-sans text-xs leading-[1.45] text-ink-body">
        Devices on the same network find each other and keep syncing as a mesh, even with the
        internet down.
      </p>
    </Zone>

    <VArrow label="PowerSync · when the internet returns" flow />

    <Zone label="cloud" className="min-w-0">
      <div className="grid gap-2 sm:flex sm:items-center sm:gap-0">
        <Node title="NestJS API" sub="multi-tenant" className="flex-1" />
        <HArrow className="hidden basis-[34px] sm:flex" />
        <Node title="PgBouncer" sub="connection pool" className="flex-1" />
        <HArrow className="hidden basis-[34px] sm:flex" />
        <Node
          title="PostgreSQL"
          sub="one active license per device, enforced in the DB"
          tone="hi"
          className="flex-[1.3]"
        />
      </div>
      <div className="mt-3 flex gap-2.5">
        <Node title="Redis" sub="alongside the API" className="flex-1" />
        <Node title="Next.js" sub="web app" className="flex-1" />
      </div>
    </Zone>
  </div>
);
