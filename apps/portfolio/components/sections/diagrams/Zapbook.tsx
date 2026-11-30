import { Chip, Node, VArrow, Zone } from './parts';

export const zapbookAriaLabel =
  'Zapbook architecture. A reading group of Flutter readers, each offline-first on SQLite, shares streaks, a live leaderboard, chapter quizzes and rewards for top readers. Group messages are end-to-end encrypted by a Rust OpenMLS core and travel over the Marmot protocol through decentralised Nostr relays.';

const CHIPS = ['daily streaks', 'live leaderboard', 'chapter quizzes', 'rewards for top readers'];

export const Zapbook = () => (
  <div className="flex flex-col">
    <Zone label="reading group">
      <div className="grid grid-cols-3 gap-2">
        <Node title="Reader" sub="Flutter · SQLite" />
        <Node title="Reader" sub="Flutter · SQLite" />
        <Node title="Reader" sub="Flutter · SQLite" />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CHIPS.map((chip) => (
          <Chip key={chip}>{chip}</Chip>
        ))}
      </div>
    </Zone>
    <VArrow label="group messages" flow />
    <Node title="Rust core · OpenMLS" sub="end-to-end encrypts every group message" tone="hi" />
    <VArrow label="Marmot protocol" />
    <Node title="Nostr relays" sub="decentralised, no single server to trust" />
  </div>
);
