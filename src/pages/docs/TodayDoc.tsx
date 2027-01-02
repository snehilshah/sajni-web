import { Section, Callout, Feature, FeatureList } from './primitives';

export const todayMeta = {
  id: 'today',
  label: 'Today',
  title: 'Today',
  blurb: 'The morning page, one screen that pulls the day together so you don’t have to tour the app.',
  sections: [
    { id: 'intent', label: 'Intent' },
    { id: 'sections', label: 'What’s on it' },
  ],
};

export default function TodayDoc() {
  return (
    <>
      <Section id="intent" title="Intent">
        <p>
          Today is a <strong>read-and-go</strong> page: open it, scan it, start. It aggregates from every other space;
          the only interactions it offers are the one-tap ones (tick a habit, mark a task done, jump into the journal).
          Deep work happens in the spaces themselves.
        </p>
        <Callout tone="why">
          Aggregation pages rot when they become editors. Today stays a surface, so it stays fast to scan, every element
          on it links back to the space that owns it.
        </Callout>
      </Section>

      <Section id="sections" title="What's on It">
        <FeatureList>
          <Feature name="Greeting and window">
            <p>
              The page opens with a hello and the day in a sentence: “Nothing is due today. Six habits left to log.” The
              underlined words take you to those tasks or habits. On the web, the window beside it shows the time of day
              outside: morning, afternoon, sunset, then night from 7 pm.
            </p>
          </Feature>
          <Feature name="Capture (web)">
            <p>
              Under the greeting, one box for a thought: a slim pill until you click it, then it opens with{' '}
              <strong>Memo</strong>, <strong>Task</strong> or <strong>Journal</strong> to pick where it goes, and the
              send button (or ⌘/Ctrl+Enter). On the phone, the + button does the same.
            </p>
          </Feature>
          <Feature name="Waiting for you">
            <p>
              Older tasks still open, each with how late it is. Tick the ring when it's done, press the arrow to move it
              to today (or this week or month), or ✕ to scratch it. Each one becomes a decision, not a lingering guilt
              object. On the phone this is the missed tasks banner.
            </p>
          </Feature>
          <Feature name="On deck">
            <p>
              The tasks due today, with inline check-off. Tapping opens the full task sheet. The list only shows when
              something is due; the greeting tells you when nothing is.
            </p>
          </Feature>
          <Feature name="Current habit periods">
            <p>
              Every habit with a one-tap check for its current day, week, fortnight, or month. The header says how many
              are left, and the squares are this week, Monday first, with today outlined. Ticking here is identical to
              ticking on the Habits page, same period, same streak math.
            </p>
          </Feature>
          <Feature name="Recent thinking">
            <p>
              The project cards you touched last, so an open train of thought is one tap away from where you left it.
            </p>
          </Feature>
          <Feature name="Echo from earlier">
            <p>
              A memo you wrote three or more days ago, resurfaced. Behavior: picked from your memo stream, shown with
              its age (“YOU, 4 days ago”).
            </p>
            <p>
              <em>Why:</em> quick captures rot in silence. A gentle re-read a few days later is when a memo either
              becomes a task/note or gets to die honestly.
            </p>
          </Feature>
          <Feature name="Today's prompt">
            <p>
              One line to push the journal along, picking up from your last entry. Tapping it drops you into today's
              journal entry with the prompt in hand.
            </p>
          </Feature>
        </FeatureList>
      </Section>
    </>
  );
}
