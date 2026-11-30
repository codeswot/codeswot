import { HArrow, Node, VArrow, Zone } from './parts';

export const zenDialAriaLabel =
  'ZenDial call flow. An incoming cellular or VoIP call is intercepted at the OS level by a Kotlin CallScreeningService, which applies your routing rules. Contacts and groups you allow ring; everyone else is silenced. The Flutter interface talks to a Kotlin InCallService over typed platform channels, and contacts, rules and call logs stay in on-device SQLite.';

export const ZenDial = () => (
  <div className="flex flex-col">
    <Node title="Incoming call" sub="cellular or VoIP, like WhatsApp" />
    <VArrow label="intercepted at the OS level" flow />
    <Node
      title="CallScreeningService · Kotlin"
      sub="applies your rules before the phone makes a sound"
      tone="hi"
    />
    <VArrow label="decides" />
    <div className="grid grid-cols-2 gap-2.5">
      <Node title="Earned it: rings" sub="contacts and groups you allow" tone="hi" />
      <Node title="Everyone else: silent" sub="no ring, no interruption" tone="mute" />
    </div>
    <Zone label="on the phone" className="mt-6">
      <div className="flex items-center">
        <Node title="Flutter UI" sub="Material 3 Expressive" className="flex-1" />
        <HArrow label="platform channels" both className="basis-24" />
        <Node title="InCallService" sub="Kotlin · live calls" className="flex-1" />
      </div>
      <Node
        title="SQLite"
        sub="contacts, rules and call log. Nothing leaves the device."
        className="mt-2.5"
      />
    </Zone>
  </div>
);
