# Planly — One look, then get on with it

*Product proposal by Shreyash*

Planly fits your big goal into today, moves what doesn't fit, and only speaks up when your deadline is in danger.

I'm a college student. I don't have time to manage a planner, and I stop using apps that keep asking me to fill things in. I want to open Planly, know what to do, see how I'm doing, and close it.

That gives me one rule for every feature: **ask for almost nothing, but show what matters.** If Planly can work something out, it shouldn't ask.

## Setup is one sentence

> Finish 150 DSA problems by 14 January, about an hour a day.

Planly takes the goal, the deadline, and the daily time from that. Everything else has a sensible default.

## The one look

> **NOW** · Two Sum II (10 min)
> then 2 more problems, 1 revision question
>
> **DSA sheet** · 96 of 150
> 🟢 **2 days ahead**, finishing around 12 January
>
> **Last 10 days** · ● ● ● ○ ● ● ◐ ● ● ●
>
> **Strong** · arrays  **Shaky** · binary search (4 of the last 10 right)

The home screen answers three questions:

1. **What do I do now?** One task, with the rest of today below it.
2. **Am I going to make it?** Days ahead or behind, and a finish date.
3. **Am I getting better?** Recent consistency, and strong and shaky topics.

The top of this screen should also work as a phone widget, so on many days I don't need to open the app to know what's next.

## How a day gets built

1. **Stack.** Divide the remaining work by the days left. Fill today up to my usual study time, with the most important task first.
2. **Check.** Through the day, compare the work left with the time I realistically have.
3. **Move.** If it doesn't all fit, move the least important task to a later day. The main task stays.
4. **Recheck.** See whether the deadline still holds.

What I see depends on the result:

| Situation | What Planly does |
| --- | --- |
| Everything fits | Nothing |
| Today is too full, but the deadline is safe | Moves the task and says "1 moved, still on track" |
| The deadline is at risk | Suggests one fix, such as "Add 15 minutes a day, or finish on 17 January instead?" |

Moved work is spread over the remaining days, so it doesn't all pile up on tomorrow or on the last three days. The cost is always visible, such as "2 days ahead → 1 day ahead".

## No weeks

Most days look the same to me, so Planly doesn't plan in weeks by default. There is one daily study time and one pace towards the deadline.

People whose weekends are different can turn weeks on in settings. That brings back separate weekday and weekend hours, and weekly targets.

## Honest when it's going badly

"You're behind" only adds stress. Bad news should say how bad it is and what would fix it.

> 🔴 **7 days behind**
> At 2 problems a day, you'll finish around 21 January. **3 a day gets you back on time.**

A missed day shows up as an empty dot. There's no overdue pile and no streak reset to zero on the home screen.

## What happens without me

- **Missed days are replanned.** Tomorrow's tasks are recalculated from what's left.
- **The load adapts.** If I usually finish three tasks, Planly stops giving me six.
- **Late nights count.** A day ends at 4 AM, so work done at 1 AM still belongs to the day before.
- **Revision appears as a normal task.** Shaky topics come back sooner, and strong ones after longer gaps.

## What I have to do

- Tap **done** when I finish a task.
- After a revision question, reveal the answer and tap **got it** or **missed it**.

The second tap is worth keeping, because the strong and shaky topics and the revision timing depend on it.

## One tap deeper

Tapping the progress area opens the full picture: pace over time, accuracy by topic, best streak, and coding profile stats. Manual planning and days off are also available, away from the home screen.

## What to build first

1. One-sentence goal setup
2. The one-look home screen
3. Automatic daily stacking and replanning
4. Revision questions with strong and shaky topics

The widget, coding profiles, and the weeks toggle can come after that.

## Still to figure out

- **Time left today is a guess.** Planly doesn't know my calendar. It should start from the daily time I gave it, learn from what I actually finish, and plan slightly too little at first.
- **Automatic completion.** Marking a problem done when I solve it on LeetCode would save even the one tap. We need to check whether LeetCode offers a reliable way to do this.
