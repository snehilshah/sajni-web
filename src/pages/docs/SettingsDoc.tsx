import { Link } from 'react-router-dom';
import { Section, Callout, Code, Feature, FeatureList } from './primitives';

export const settingsMeta = {
  id: 'settings',
  label: 'Settings & data',
  title: 'Settings & data',
  blurb: 'Appearance, themes, profile identity, reminder delivery, takeout and deletion.',
  sections: [
    { id: 'appearance', label: 'Appearance & density' },
    { id: 'themes', label: 'Themes & AI themes' },
    { id: 'account', label: 'Account' },
    { id: 'data', label: 'Your data' },
  ],
};

export default function SettingsDoc() {
  return (
    <>
      <Section id="appearance" title="Appearance & Density">
        <FeatureList>
          <Feature name="Light / Dark / System">
            <p>
              System follows the OS live, flip your OS at sunset and Sajni follows without a reload. The choice applies
              before first paint, so there's no flash on load.
            </p>
          </Feature>
          <Feature name="Density">
            <p>Compact / Comfortable / Cozy scales the entire type ramp, one knob, no per-page settings.</p>
          </Feature>
          <Feature name="Currency">
            <p>
              Rupees or Dollars, for how amounts look on this device. Nothing is converted: a payment of ₹1,200.00 reads
              $1,200.00 with Dollars picked, and goes back when you switch back.
            </p>
          </Feature>
          <Feature name="Editor keys">
            <p>
              Standard or Vim, for the Notes and Journal editors on this computer (it isn't offered on phones). See
              Notes → Vim keys.
            </p>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="themes" title="Themes & AI Themes">
        <FeatureList>
          <Feature name="Preset themes">
            <p>
              On the web, Paper (cream pages, a clay button) is the default; or choose Marine, PowerPuff, Gruvbox, Peach
              or Mauve. On Android, open Settings and look under Theme for Sage, Warm, Gruvbox or Dynamic. Each device
              remembers its own preset and appearance.
            </p>
            <p>
              For cream text on charcoal, choose Gruvbox and Dark on your phone. A fine, still grain gives the greeting,
              navigation bar and transaction rows a paper texture. Choose Auto to follow the phone’s light and dark
              modes.
            </p>
          </Feature>
          <Feature name="AI themes">
            <p>
              Describe a vibe, <Code>“forest morning, calm, dark-leaning”</Code>, and Sajni mixes seed colors and
              derives the same token set. Behavior:
            </p>
            <ul>
              <li>Generated themes save to your list; activate or delete them any time.</li>
              <li>The Settings generator creates both palettes and follows your Appearance setting.</li>
              <li>Newly generated themes activate immediately, including themes made through Sajni chat.</li>
              <li>The active theme is remembered server-side and follows you across devices.</li>
              <li>Picking a preset releases the AI theme; your saved list keeps it.</li>
            </ul>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="account" title="Account">
        <FeatureList>
          <Feature name="Profile and voxel avatar">
            <p>
              The profile card keeps your larger voxel character beside your editable display name, email and linked
              sign-in methods. Reroll changes the character without uploading or storing an image, it is generated
              locally from your account and revision. Theme swatches tint it, motion follows reduced-motion preferences,
              and navigation uses a calmer close crop at its compact size.
            </p>
          </Feature>
          <Feature name="Sign-in and sessions">
            <p>
              Email, Google and GitHub sign-in methods land in the same account. Sessions refresh silently and end on
              sign-out; the guided tour can be replayed from Settings.
            </p>
          </Feature>
          <Feature name="Reminder delivery">
            <p>
              Android Settings offers one account-level choice for Email, Push or Both. It applies to personal
              reminders, task reminders, digests and other timed notices instead of adding channel knobs to every
              reminder.
            </p>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="data" title="Your Data">
        <FeatureList>
          <Feature name="Takeout">
            <p>
              One button downloads a .zip of everything you own. The same section imports a takeout back, the import
              reports exactly what it restored, per module.
            </p>
          </Feature>
          <Feature name="Diagnostics">
            <p>
              Sajni keeps a log of how each page and save went (how long requests took, anything that got stuck) on this
              device only. Nothing is uploaded on a timer. When something does get stuck, or you pick{' '}
              <Code>Report slow loading</Code> in the command palette, that moment is sent so it can be looked into.
            </p>
            <p>
              Settings → Diagnostics shows how much is stored. <strong>Send to Sajni</strong> uploads what hasn't been
              sent yet, newest first, so today's hiccup arrives even if the upload is cut short. If the connection
              stalls it says so and tries again; if it still can't get through, it tells you how much went up, and
              pressing Send again carries on from there.
              <strong> Download</strong> saves it as a file. The newest 100,000 events are kept.
            </p>
          </Feature>
          <Feature name="Delete account">
            <p>
              Type-to-confirm, and deletion is <em>scheduled</em> with a purge date rather than instant, a cooling-off
              window during which you can cancel from the same screen. After the purge date, it's gone server-side.
            </p>
          </Feature>
        </FeatureList>
        <Callout>
          Finance has its own CSV exports (transactions, budgets, net-worth) under Finance → Export, spreadsheet-shaped,
          no lock-in.
        </Callout>
        <p>
          <strong>Connected apps</strong> lists the assistants (ChatGPT, Gemini, Claude) you let use Sajni, with a copy
          button for the address they need. Open one to choose what it can use, allow or stop changes, and see what it
          did. See <Link to="/docs/connected-apps">Connected apps</Link>.
        </p>
      </Section>
    </>
  );
}
