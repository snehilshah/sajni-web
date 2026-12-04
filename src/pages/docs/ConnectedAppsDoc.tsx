import { Section, Callout, Code, RefTable } from './primitives';

export const connectedAppsMeta = {
  id: 'connected-apps',
  label: 'Connected apps',
  title: 'Connected apps',
  blurb: 'Use your Sajni from ChatGPT, Gemini or Claude: they read and change the same data the in-app Sajni does.',
  sections: [
    { id: 'connect', label: 'Connect an app' },
    { id: 'access', label: 'What it can see and do' },
    { id: 'groups', label: 'Choose what it can use' },
    { id: 'activity', label: 'What it did' },
    { id: 'remove', label: 'Remove an app' },
  ],
};

export default function ConnectedAppsDoc() {
  return (
    <>
      <Section id="connect" title="Connect an App">
        <p>
          Sajni speaks MCP, the standard way assistants plug into other apps. Any assistant that takes a custom MCP
          server can connect with one address, also shown in Settings → Connected apps. Menu names move around as these
          apps update; look for “custom connector” or “MCP”.
        </p>
        <p>
          <Code>https://www.ohmysajni.com/mcp</Code>
        </p>
        <RefTable
          head={['app', 'where to add it']}
          rows={[
            [
              'ChatGPT',
              'Settings → Apps: turn on Developer mode under Advanced, then create an app with this address and OAuth sign-in. Needs a paid plan.',
            ],
            [
              'Gemini',
              'Settings → Connected apps → add a custom app with this address. Personal Google accounts only.',
            ],
            ['Claude', 'Settings → Connectors → add a custom connector with this address.'],
          ]}
        />
        <p>
          The app opens a Sajni page asking <em>Connect ChatGPT?</em>, showing the app’s web address so a look-alike
          stands out. Sign in if asked, choose what it can use and whether it may make changes, and press Connect. You
          land back in the app, ready to ask.
        </p>
        <p>
          Example: in ChatGPT, “Using Sajni, what are my pending tasks this week, and which should I do first?” reads
          your open tasks, week tasks and month goals, then ranks them the same way the in-app Sajni does.
        </p>
      </Section>

      <Section id="access" title="What It Can See and Do">
        <p>
          A connected app reads what the in-app Sajni reads, in the groups you let it use (below): tasks, habits,
          journal, plans, notes, memos, media, bookmarks, finance and projects. With <strong>Allow changes</strong> on,
          it can also add and edit them: “add milk to my tasks for tomorrow”, “log ₹240 lunch on cash”, “add the hotel
          address to my Goa packing note”. With it off, the app only reads; ask it to change something and it says the
          connection is read-only. Notes can be edited and added to, never deleted, from an app.
        </p>
        <p>
          Your theme and avatar stay in Sajni. Each app runs on its own model and its own account, so its answers and
          costs are its own.
        </p>
        <p>
          Apps sometimes send a change again when Sajni is slow to reply. Adding the very same thing twice within 90
          seconds of the first finishing runs once: ask for “₹240 lunch on cash” and a resend won’t log a second lunch.
          The app is told why, so to add two identical things on purpose it makes them differ a little, such as a note
          or the time. Edits and deletes aren’t affected.
        </p>
        <p>
          Apps can read any one item in full by its reference, say a note’s text or a task’s subtasks: “what does my
          Trip ideas note say?”.
        </p>
        <Callout tone="why">
          What a connected app sees is also sent to that app’s company. Keep changes off for an app you only want to ask
          questions, and never paste text from a stranger into a chat that can change your data: a hidden instruction in
          it could ask the app to edit things.
        </Callout>
      </Section>

      <Section id="groups" title="Choose What It Can Use">
        <p>
          Sajni&rsquo;s tools come in groups: Tasks and reminders, Journal and memos, Notes, Habits, Money, Lends and
          money owed, Investments, Media and bookmarks, Projects, Tracked events. An app is only told about the groups
          that are on, so its AI reads far less every time it talks to Sajni and picks the right tool more often.
          Today&rsquo;s date, search and opening one item are always on.
        </p>
        <p>
          A new connection starts with Tasks, Journal, Notes, Habits and Money on. Change it on the Connect page, or
          later in Settings → Connected apps: open the app and tap a group to turn it on or off; the app sees the change
          within about five minutes. Asked for something in a group that&rsquo;s off, the app is told which group to
          turn on. <strong>Allow changes</strong> works the same way, without connecting again. An app connected before
          groups existed keeps every group until you change it.
        </p>
        <p>
          Example: ChatGPT only ever adds tasks and reminders for you. Leave Tasks, Journal, Notes and Habits on and
          turn Money off: it reads about a third of the tool text it used to, and it can&rsquo;t touch your
          transactions.
        </p>
      </Section>

      <Section id="activity" title="What It Did">
        <p>
          Open an app in Settings → Connected apps to see its <strong>Activity</strong>: every change it made, newest
          first (&ldquo;Created task: Call with Khidhki, 4 Dec, 12:48 PM&rdquo;), each opening the item it changed. It
          also shows what it tried and wasn&rsquo;t allowed (&ldquo;Refused: Money is off for this app&rdquo;), what
          failed, and a resend that ran only once. One line sums up what it read in the last seven days;{' '}
          <strong>Everything</strong> lists every read too. Activity is kept a year and stays after you remove the app.
        </p>
      </Section>

      <Section id="remove" title="Remove an App">
        <p>
          Settings → Connected apps lists each app with its address, whether it can make changes and when it last used
          Sajni. Open it and press Remove to sign it out at once; its next request fails until you connect it again.
        </p>
      </Section>
    </>
  );
}
