import { Node, VArrow, Zone } from './parts';

export const codeswotAriaLabel =
  'Codeswot architecture. Visitors use the Next.js portfolio, served statically from Cloudflare Workers, and the owner uses a Flutter admin app on macOS, iOS and Android. Both reach a self-hosted Go and PocketBase backend in Docker through a Cloudflare Tunnel, over REST and realtime. The backend enforces access rules so visitors only see their own chat, and stores files and daily backups on Cloudflare R2. For voice calls it relays WebRTC signalling to Cloudflare Realtime SFU with the app secret kept on the server, and the audio flows through the SFU and TURN.';

export const Codeswot = () => (
  <div className="flex flex-col">
    <Zone label="clients">
      <div className="grid grid-cols-2 gap-2">
        <Node title="Next.js portfolio" sub="static on Cloudflare Workers · visitors" />
        <Node title="Flutter admin" sub="macOS · iOS · Android · owner" />
      </div>
    </Zone>

    <VArrow label="Cloudflare Tunnel · REST + realtime" flow />

    <Zone label="self-hosted · docker">
      <Node
        title="Go + PocketBase"
        sub="access rules: each visitor only sees their own chat"
        tone="hi"
      />
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <Node title="Cloudflare R2" sub="files and daily backups" />
        <Node title="FCM push" sub="new messages, calls and contact forms" />
      </div>
    </Zone>

    <VArrow label="WebRTC signalling · secret stays server-side" />

    <Node title="Cloudflare Realtime SFU" sub="voice calls in the browser and the app, over TURN" />
  </div>
);
