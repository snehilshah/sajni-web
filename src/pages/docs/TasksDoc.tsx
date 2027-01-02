import { Section, Callout, Code, RefTable, Feature, FeatureList } from './primitives';

export const tasksMeta = {
  id: 'tasks',
  label: 'Tasks',
  title: 'Tasks',
  blurb: 'Lists, smart views, scoped work, blocking chains, subtasks and lightweight reminders.',
  sections: [
    { id: 'views', label: 'Smart views & lists' },
    { id: 'scopes', label: 'Day / week / month scope' },
    { id: 'anatomy', label: 'Anatomy of a task' },
    { id: 'repeat', label: 'Repeating tasks' },
    { id: 'blocking', label: 'Blocked tasks' },
    { id: 'reminders', label: 'Tasks & reminders' },
    { id: 'lifecycle', label: 'Lifecycle & missed' },
    { id: 'board', label: 'List & Board' },
  ],
};

export default function TasksDoc() {
  return (
    <>
      <Section id="views" title="Smart Views & Lists" chip="pill row">
        <p>
          The <strong>Lists</strong> chip at the start of the row holds your own lists; the swipeable pills after it are
          the smart views. Smart views are queries, not containers, a task appears in every view it matches:
        </p>
        <RefTable
          head={['view', 'what it shows']}
          rows={[
            ['My Day', 'due today + overdue, the default working set'],
            ['This week', 'week-scoped tasks for the current week'],
            ['Month', 'month goals for the current month'],
            ['Important', 'starred tasks, any date'],
            ['Blocked', 'tasks waiting on another task (badge shows count)'],
            ['Missed', 'tasks whose date passed while still open'],
            ['All', 'everything'],
          ]}
        />
        <FeatureList>
          <Feature name="Your lists">
            <p>
              Tap <strong>Lists</strong> (it never scrolls away) and start typing: “gro” finds Groceries, and Enter
              opens the first match.
              <strong>Inbox</strong> always leads the menu: it holds every task you never filed in a list. With more
              than six lists, the last few you opened sit on top under Recent. The chip then shows the open list's name
              and count. Create, rename and delete live in the same menu (on the phone, hold a list to rename, reorder
              or delete it). Deleting a list doesn't delete its tasks, they fall back to the Inbox. New tasks default
              into whichever list you're viewing.
            </p>
          </Feature>
          <Feature name="New tasks start in the view">
            <p>
              <strong>New task</strong> (or a Board lane's Add a task) inherits the view: adding inside My Day pre-fills
              today's date, inside This week the current week, inside Important the star, inside a list that list,
              inside Blocked the blocker picker. What you see is where it lands.
            </p>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="scopes" title="Day / Week / Month Scope">
        <p>
          A task's due-ness has a <strong>scope</strong>, not just a date, picked in the form as Day / Week / Month:
        </p>
        <FeatureList>
          <Feature name="Day">
            <p>A dated task: due date, optional time-of-day, optional reminder. The classic.</p>
          </Feature>
          <Feature name="Week">
            <p>
              “Sometime this week”, anchored to a week, no specific day. Drives the This-week view and the journal's
              weekly review. Mutually exclusive with a date: switching scope clears the other anchors so nothing stale
              lingers.
            </p>
          </Feature>
          <Feature name="Month (month goals)">
            <p>
              A month-long agenda, “Ship the redesign”, broken into dated child <em>sessions</em>. The goal shows
              session progress (“3/8”); sessions are ordinary dated subtasks you schedule as the month unfolds. Reviewed
              in the journal's monthly view.
            </p>
          </Feature>
        </FeatureList>
        <Callout tone="why">
          Most systems force a fake date onto “this week-ish” work, and then you snooze it daily. Scopes let the honesty
          live in the data: a week task never nags on a Tuesday.
        </Callout>
      </Section>

      <Section id="anatomy" title="Anatomy of a Task">
        <FeatureList>
          <Feature name="Steps">
            <p>
              A lightweight checklist <em>inside</em> the task, “pack charger, pack kindle”. Steps have no dates, no
              reminders, no identity of their own; they're for shape, not scheduling. Tap a step's text to reword it.
            </p>
          </Feature>
          <Feature name="Subtasks">
            <p>
              Full child tasks with their own status, dates and reminders. The parent row shows a progress ring and the
              count (“2/5”); tap it and the subtasks drop down one by one under the parent. You can add subtasks while
              creating a task: “Paint the room” with “Buy paint” and “Sand the walls” typed in the task are all created
              together when you press Create (on the phone, Add). When a subtask shows up on its own in a smart view (My
              Day, Missed, All), a small “↳ Paint the room” chip beside its title names the parent; tap the chip to open
              the parent. A task in a Journal plan carries that plan's name as a chip too (“Office start”); tap it to
              open that day in Journal. A repeating task shows ↻ and how often (“Workdays”). Delete the last subtask and
              the group folds away with it. Use subtasks when the child is real work; steps when it's just a checklist
              line. Month-goal sessions are subtasks.
            </p>
          </Feature>
          <Feature name="Priority & Important">
            <p>
              Priority has four levels, Low, Medium, High and Max, and is a sorting weight (Max first). Pick it on the
              slider in the task: click a stop or drag the white thumb (arrow keys work too); on the phone each level
              buzzes, Max like a rocket launch. Important is a star that pins the task into the Important smart view.
              The task's ring shows its priority: grey for low, ochre for medium, terracotta for high, and Max's ring
              runs through ember, magenta, violet and blue (a task with its own colour uses that instead).
            </p>
          </Feature>
          <Feature name="Status at a glance">
            <p>
              The ring's shape says where a task stands: <strong>dashed</strong> for To do, a plain outline for{' '}
              <strong>In progress</strong>, crossed through for <strong>Blocked</strong>, and filled sage with a check
              for <strong>Done</strong>. The colours stay calm: In progress wears your theme's colour, Blocked is sand,
              Done is sage; only an overdue date is red. In progress tasks lead the list as cards, unless you group by
              status.
            </p>
          </Feature>
          <Feature name="Finishing a task">
            <p>
              Tick the ring, or point at a row and press <strong>Done</strong> (or focus it and press D); its neighbour{' '}
              <strong>Tomorrow</strong> (T) moves it to tomorrow. Done plays a short moment, a sage wave across the row
              with “Done”, then files it under Done with Undo. On the phone, swipe the row right for Done and left for
              Tomorrow. Inside a task, it's <strong>Mark done</strong> at the end of the task on the web (beside
              Scratch), and <strong>Done</strong> beside Save on the phone; either works for a task opened from Missed,
              Today or search, and on a done task the phone's button reads <strong>Reopen</strong>. A task with open
              steps or subtasks can't be done yet: it says so (“Tick its 1 open step first”) and stays open, here, on
              the phone and when Sajni is asked.
            </p>
          </Feature>
          <Feature name="Saving and closing">
            <p>
              A task opens like every other editor: the round × top left, “New task” or “Edit task” in the middle, and
              one wide <strong>Add task</strong> or <strong>Save</strong> at the bottom (it lights up once you've
              changed something; ⌘/Ctrl+Enter saves too), with Delete beside it. Clicking outside the task keeps your
              changes: it saves and closes, like swiping the sheet down on the phone. Esc, the × or Back on the phone is
              how you throw changes away: the first press warns, the second discards. Scratch and Skip this time sit at
              the end of the task.
            </p>
          </Feature>
          <Feature name="Description & #tags">
            <p>
              Free-form details; <Code>#tags</Code> written there index the task under Analytics → Tags.
            </p>
          </Feature>
          <Feature name="Images">
            <p>
              Attach screenshots or photos with the image button at the top of the task. On the web you can also paste
              or drop an image anywhere in the task. They show as thumbnails under the notes; open one to see it full
              size. On a task you're editing, an image attaches (or is removed) straight away; on a new one it attaches
              when you create the task. Deleting a task deletes its images.
            </p>
          </Feature>
          <Feature name="Saving on a slow connection">
            <p>
              Save (or Create) normally closes the task the moment the server has it. If the connection is slow, the
              task closes anyway after a second and a “Saving “Buy milk”…” notice finishes the job in the background;
              the edit already shows in your lists. Sajni keeps trying for about a minute and never saves the same
              change twice. If it still can't get through, the notice says so and offers Retry. Ticking, starring and
              rescheduling retry the same way.
            </p>
          </Feature>
          <Feature name="History & activity">
            <p>
              Editing a task shows its trail, status flips, date moves, reschedules, so “when did I push this?” has an
              answer.
            </p>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="repeat" title="Repeating Tasks">
        <p>
          A task can repeat: set <em>Repeat</em> under its date (Daily, Workdays, Weekly, Monthly, Yearly, or Custom,
          like every 2 days or Mon and Thu). Week tasks repeat every week or every few weeks; month goals every month or
          few months. It needs a date first. It stays one task that moves forward, so lists never fill with copies.
        </p>
        <FeatureList>
          <Feature name="When its day ends">
            <p>
              Done: it stays ticked for the rest of the day, then reopens on its next date with its steps unticked. Not
              done: it moves to its next date and its timeline records “Missed Oct 20”, so it never piles up in Missed.
              Blocked: it stays blocked, moves on, and you get a notification that it's still blocked. A week task moves
              when its week ends, a month goal when its month does.
            </p>
          </Feature>
          <Feature name="Skip this time">
            <p>
              In the task's <em>⋯</em> menu: moves it to its next date without counting a miss.
            </p>
          </Feature>
          <Feature name="Reminders">
            <p>
              Its time, <em>Remind me</em> and extra reminders move with it, so they fire again on every date.
            </p>
          </Feature>
          <Feature name="Stopping">
            <p>
              Set Repeat to <em>Doesn't repeat</em>. Scratching it stops it too; unscratching picks the series back up.
            </p>
          </Feature>
        </FeatureList>
        <Callout>
          <strong>Example.</strong> “Check the build board”, Workdays, due Friday. You tick it Friday. On Monday it's
          back, unticked, due Monday. Monday is busy and you don't get to it: on Tuesday it's due Tuesday and its
          timeline reads “Missed Oct 26, repeats Oct 27”.
        </Callout>
      </Section>

      <Section id="blocking" title="Blocked Tasks">
        <p>
          A task can be marked <strong>blocked by</strong> exactly one other task. Behavior:
        </p>
        <ul>
          <li>
            The blocked task shows its blocker (name + live status) on the row and in the form; it sits in the Blocked
            smart view until freed.
          </li>
          <li>
            Cycles are prevented at selection time, a task can't block a task that (transitively) blocks it; the picker
            simply won't offer it.
          </li>
          <li>
            The picker has a search box: type words from the title (“invoice pdf”) and only tasks with all of them stay.
          </li>
          <li>
            Leaving blocked status clears the link; the blocker relationship never outlives the state that needed it.
          </li>
        </ul>
        <Callout tone="why">
          “Waiting on X” tasks pollute My Day and train you to ignore the list. Making blockage explicit gives waiting
          work a place to be, and the Blocked view doubles as a “what should I unblock first?” queue.
        </Callout>
      </Section>

      <Section id="reminders" title="Tasks & Standalone Reminders" chip="Tasks, Reminders">
        <p>
          The secondary bar separates work from nudges. A task models something you intend to get done; a standalone
          reminder only needs a message and a time.
        </p>
        <RefTable
          head={['use', 'when it fits']}
          rows={[
            ['Task', 'Work with status, scope, priority, steps, subtasks or a history of when it was done.'],
            ['Reminder', 'A lightweight interruption such as “call Mom tomorrow at 4”.'],
            ['Task reminder', 'A notification that belongs to an existing task and should stay attached to it.'],
          ]}
        />
        <FeatureList>
          <Feature name="A time means a reminder">
            <p>
              Give a task a time and <em>Remind me</em> switches on with it; a small note says so (&ldquo;Reminder on
              for 4:00 PM&rdquo;) with Undo. It reaches you the way Settings says (email, phone or both). Switch it off
              under the task's reminders if the time is only for planning. A task with just a date has no time to remind
              at.
            </p>
          </Feature>
          <Feature name="A task's reminder fires once">
            <p>
              Once a task's reminder has gone off, editing the task (its title, a step, a subtask) never sends it again.
              Change the reminder's time, or switch it off and on, and it fires again at the new time.
            </p>
          </Feature>
          <Feature name="The reminder ledger">
            <p>
              Reminders group chronologically into Today, Tomorrow, Later and Recurring. A row carries the message, next
              fire time, the first line of its notes and compact actions. Notes show their formatting (lists, bold,
              links); <em>More</em> unfolds long notes in place, in the Recent ledger too. The notification shows them
              as well: a short reminder is its title over the notes, a long one stays in the text under “Reminder”.
              Delivered and skipped occurrences move into the collapsed Recent ledger instead of lingering in the active
              list. A new reminder starts at the next whole hour today (at 1:40 pm, 2:00 pm), so “in a bit” needs no
              date picking.
            </p>
          </Feature>
          <Feature name="Recurring series">
            <p>
              Repeat every N days, weeks, months or years; select weekdays; use a monthly date or an ordinal weekday
              such as “last Friday”; and stop on a date or after a count. Editing changes the series. Skipping or
              snoozing acts on the current occurrence, so a one-off delay never shifts future cadence.
            </p>
          </Feature>
          <Feature name="Snooze and delivery">
            <p>
              Snooze for ten minutes, an hour, tomorrow morning or a custom date and time. Android reminder
              notifications expose a direct “Snooze 10 min” action. Delivery follows the account's Email / Push / Both
              choice; a push-only reminder falls back to email if no registered device receives it.
            </p>
          </Feature>
          <Feature name="Multiple reminders per task">
            <p>
              A task can still carry several attached reminders, each with its own date and time. They follow the same
              account delivery choice as standalone reminders.
            </p>
          </Feature>
          <Feature name="Extra recipients">
            <p>
              A task can carry additional email addresses, when its reminders fire, those people get the mail too.
              Useful for the “remind us both about the booking” class of task.
            </p>
          </Feature>
          <Feature name="Scheduled time">
            <p>A dated task can carry a time-of-day; with “remind” on, the time is the reminder.</p>
          </Feature>
        </FeatureList>
        <Callout tone="why">
          “Remind me” should stay small. It becomes a standalone reminder unless you explicitly ask for a task, or ask
          for a reminder on an existing task.
        </Callout>
      </Section>

      <Section id="lifecycle" title="Lifecycle & Missed">
        <RefTable
          head={['status', 'meaning']}
          rows={[
            ['todo', 'open'],
            ['in progress', 'actively being worked'],
            ['blocked', 'waiting on its blocker task'],
            ['done', 'ticked off; sits under Done for 7 days, then in the Archive'],
            ['scratched', 'abandoned on purpose, struck through, kept'],
          ]}
        />
        <FeatureList>
          <Feature name="Done & Archive">
            <p>
              A task you tick goes under <strong>Done</strong>, a fold at the foot of the list (the Done lane on the
              Board). It stays there for 7 days after you marked it done, then moves to the <strong>Archive</strong>.
              Nothing is deleted, and you can't archive a task by hand: time does it.
            </p>
            <p>
              Every view has its own Done: My Day shows today's tasks you've marked done, Important your starred ones, a
              list its own. The <strong>Archive (N)</strong> fold sits under Done in <strong>All</strong> (every
              archived task) and in each of your own lists (that list's), in the List view only. It loads only when you
              open it, newest first, 50 at a time behind “Show more”.
            </p>
            <p>
              Example: you mark “Pay rent” done on Monday 3rd in your Home list. Until Monday 10th it's under Done in
              Home (and in All); after that it's in Home's Archive. Untick it there and it's back in To do.
            </p>
          </Feature>
          <Feature name="Scratched">
            <p>
              Deciding <em>not</em> to do something is progress. Scratched tasks leave every open list, smart view and
              reminder queue, but stay visible in their own group and are reversible back to todo. Nothing is quietly
              deleted.
            </p>
          </Feature>
          <Feature name="Missed banner">
            <p>
              Tasks whose date passed while open are “missed”. A banner on the Tasks page (and on Today) surfaces them
              with a one-tap reschedule, a missed task should become a decision, fast.
            </p>
          </Feature>
        </FeatureList>
      </Section>

      <Section id="board" title="List & Board" chip="View button">
        <p>
          The <strong>View</strong> button, at the end of the line, holds how your tasks are shown. Desktop offers two
          projections of the same data: <strong>List</strong> and <strong>Board</strong>. <strong>Group by</strong>,
          under them, picks how each one splits your tasks: by <strong>Status</strong> (the default: To do, In progress,
          Blocked; on the Board Done is a lane too, before Blocked, the exception), <strong>Due date</strong> (Overdue,
          Today, This week, Later, No date), <strong>Priority</strong> (Max, High, Medium, Low) or <strong>List</strong>{' '}
          (Inbox, then your lists; not offered inside one list). The List can also show <strong>None</strong>, one plain
          list. Each view keeps its own choice on this device, so the List can go by due date while the Board goes by
          status.
        </p>
        <p>
          In the List every group sits under a header bar with its count; click it to fold the group away. Done, Archive
          and Scratched are folds at the foot, closed until you open them. The device remembers which groups you folded
          (the Archive always starts closed). When the List isn't grouped by status, a task in progress says so on its
          row.
        </p>
        <p>
          The Board uses the whole width of the window (up to a limit on very wide screens), its lanes reach down to the
          foot of the screen, and each has its own Add a task. In every view, Done holds that view's tasks marked done
          in the last 7 days, so a card you drop there stays in sight; older ones are in the Archive, which the Board
          doesn't show (open it from the List). A card shows the title on up to four lines and grows downward. Under it,
          only the date is a pill (red when overdue, blue for today); the rest are small marks: repeats, steps (1/4),
          subtasks (0/3), a bell for a reminder, lines when it has notes, and a picture with a count when it has images.
          Click the card for the notes and the rest. Its ring is the same as in the List: the shape for the status, the
          colour for the priority (a task with its own colour is ringed in it). The star shows on starred tasks; on the
          others it appears when you point at the card. A blocked card's ring is crossed through, with a sand line
          saying what it's waiting on, for example "Waiting on Find the invoice PDF".
        </p>
        <ul>
          <li>
            <strong>Drag a card</strong> anywhere: up or down to reorder a lane, or into another lane to give it that
            lane's status, priority or list. The cards make room where it will go, and it stays exactly where you drop
            it. A task you haven't placed yet (a new one) starts at the top. Reordering doesn't count as an edit, so the
            List keeps its own order.
          </li>
          <li>
            Dropping on <strong>Blocked</strong> opens the task so you can pick what blocks it. A task with open
            subtasks can't go into <strong>Done</strong>: the lane says so while you drag, and the card goes back if you
            let go there.
          </li>
          <li>
            <strong>By due date</strong>: Today makes it due today, This week makes it a task for this week, No date
            clears its date, and Later asks which day (from next week on). Overdue takes nothing: “A task can't be made
            overdue. Drop it on a date.” Example: Group by Due date, drag “Renew car insurance” from No date to Today;
            it's due today, on the Board and in the List.
          </li>
          <li>
            <strong>Done</strong> shows the five most recent; the rest wait behind “Show 37 more”. Up to four lanes fit
            across the screen; with more, scroll sideways (the mouse wheel works over the lane headers and any lane
            short enough not to scroll). Each lane scrolls on its own; “Add a task” at its foot adds one straight into
            that lane.
          </li>
        </ul>
        <p>Phones always get the list; a board on a phone is a horizontal scroll of regret.</p>
      </Section>
    </>
  );
}
