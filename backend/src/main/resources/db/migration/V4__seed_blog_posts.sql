-- The posts the blog ships with.
--
-- Content rather than schema, but in a migration so that every environment - a fresh docker compose
-- up, the integration test container - has something to read the moment it starts. word_count is
-- derived from the body rather than counted by hand.

INSERT INTO blog_post ( slug, title, summary, body, author_name, word_count, published_at, created_at, updated_at )
SELECT slug, title, summary, body, author_name,
       array_length( regexp_split_to_array( trim( body ), '\s+' ), 1 ),
       published_at, now(), now()
FROM ( VALUES

(
'why-the-server-owns-the-clock',
'Why the server owns the clock',
'A timer in the browser is a timer you cannot trust. Here is why every timestamp in this app is written by the server, and what that buys you.',
E'The first version of every timer app keeps the time in the browser. A number counts down in memory, and when it reaches zero the app tells the server that twenty five minutes of work happened. It is simple, and it is wrong in three different ways.\n\nFirst, browsers throttle background tabs. Switch to your editor and the page that holds your timer may only be allowed to run once a minute. A countdown that subtracts one every second quietly loses time, and the session you finished at eleven reports itself done at twenty past.\n\nSecond, laptops sleep. Close the lid for lunch and no timer fires at all. When it wakes, a naive countdown carries on from where it stopped, as though the hour never happened.\n\nThird, the clock on the machine belongs to the user. Anyone can move it forward, and a timer that trusts it can be told that a session took as long as you like.\n\nSo this app does the opposite. The browser says that a session started, and the server writes down when. The browser says that it finished, and the server writes down when. Focus time is the difference between two numbers the server wrote, and the countdown on screen is only ever derived from them.\n\nPausing works the same way. The server records when a pause began and banks how long it lasted, so a pause is subtraction over server timestamps too.\n\nThe blog you are reading follows the same rule. The page sends a heartbeat while it is on screen, and the server credits the time between heartbeats. It never asks the browser how long you have been reading, because the browser would not know.',
'The Pomodoro Tracker team',
'2026-09-01 08:00:00+00'::timestamptz ),

(
'the-pomodoro-technique-in-practice',
'The Pomodoro technique in practice',
'Twenty five minutes on, five minutes off, and a longer break after four. The rules are simple; keeping them is the hard part.',
E'The technique fits on an index card. Pick one task. Work on it for twenty five minutes without switching to anything else. Take a five minute break. After four of those, take a longer break of fifteen to thirty minutes.\n\nThe interval is short on purpose. Almost anyone can ignore their messages for twenty five minutes, and knowing the break is coming makes the temptation easier to put off. You are not refusing to check your phone, only postponing it.\n\nThe break matters as much as the work. Stand up, look at something far away, fetch water. Do not start reading something that will still be on your mind when the next interval begins. A break that is really a second, smaller task is not a break.\n\nWhen an interruption arrives mid session, you have two honest choices. Deal with it later, writing it down so it stops nagging you, or abandon the session and start a fresh one afterwards. What you should not do is pause for ten minutes and then count the whole thing as a complete pomodoro. This app records abandoned sessions separately for exactly that reason: the completion rate is only useful if it is honest.\n\nAfter a week, look at the numbers. Most people discover that they manage fewer focused intervals a day than they would have guessed, and that the good days share something - an early start, a closed door, a phone in another room. That is the real value of counting. The timer is only the instrument.',
'The Pomodoro Tracker team',
'2026-09-03 08:00:00+00'::timestamptz ),

(
'taking-breaks-seriously',
'Taking breaks seriously',
'A short break is not wasted time. It is how the next twenty five minutes stay as good as the first.',
E'Attention is not a tap you can leave running. After a stretch of concentrated work it drifts, and the drift is gradual enough that you rarely notice it happening. You simply find yourself reading the same paragraph twice.\n\nA short break resets that. Five minutes away from the screen is enough for most people to come back sharper than they left, and the effect adds up across a day. Four focused intervals with proper breaks usually beat two hours of unbroken effort that fades after the first forty minutes.\n\nThe mistake is to treat the break as optional. When work is going well it is tempting to skip it and keep going, and occasionally that is the right call. Make it the exception. A habit of skipping breaks tends to end in an afternoon where nothing gets done at all.\n\nThe other mistake is to fill the break with a screen. Scrolling a feed feels restful but keeps the same part of your mind busy. Move instead. Walk to the window, stretch, make tea. Your eyes will thank you for looking at something more than an arm''s length away.\n\nThe longer break after four sessions deserves the same respect. Eat something. Go outside if you can. It is the point in the cycle where you recover enough to do it all again.',
'The Pomodoro Tracker team',
'2026-09-05 08:00:00+00'::timestamptz ),

(
'how-reading-time-is-measured',
'How reading time is measured here',
'Why a timer appears above every post, why it stops when you switch tabs, and what the "still reading?" button is for.',
E'Every post on this blog shows a small reading timer. It counts the time you actually spend with the post in front of you, and it is measured by the server rather than by your browser.\n\nWhile the page is visible, it sends a heartbeat every few seconds. The server credits the time between two heartbeats, but never more than one interval and a little grace, so a laptop that slept between two heartbeats earns a few seconds rather than the whole nap. Switch to another tab and the heartbeats stop. Come back, and the clock starts again from that moment; the time you were away is not counted.\n\nA visible page is not proof that anyone is reading it, though. So after a minute or so of reading, a button appears asking whether you are still there. Press it within the time shown and nothing changes. Leave it, and the clock stops at the deadline until you come back and press it. A post left open overnight does not count as a night of reading.\n\nA post counts as read once you have spent at least half of its estimated reading time on it and scrolled to the end. Time alone would count someone who left the first paragraph open; scrolling alone would count someone who flicked straight to the bottom. You need both.\n\nThe blog page shows your totals, the posts you have started and finished, and the posts that hold readers longest across everyone who uses the app. That last list is the median, not the average, so one reader who wandered off does not skew it for everybody else.',
'The Pomodoro Tracker team',
'2026-09-08 08:00:00+00'::timestamptz )

) AS seed ( slug, title, summary, body, author_name, published_at );
