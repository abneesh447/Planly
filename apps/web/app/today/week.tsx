import type {WeeklyMetrics} from "../../../../packages/planner/src/metrics.ts";
import {label} from "../../lib/model.ts";

export function Week({week}:{week:WeeklyMetrics}){
  const {effort,topics}=week;
  return <section aria-label="Weekly summary">
    <div className="row"><h3>Last 7 study days</h3><span>{label(week.start)} – {label(week.end)}</span></div>
    <p>{week.completedPlanned} of {week.planned} planned tasks done · {week.studyDates.length} {week.studyDates.length===1?"active day":"active days"}</p>
    <p>{week.loggedMinutes} min logged · {week.plannedMinutes} min planned</p>
    <details>
      <summary>Review the week</summary>
      <p>This summary uses recorded activity. It excludes sample history and counts revision separately.</p>
      {week.unmeasured>0&&<p>Tasks finished without a final time · {week.unmeasured}</p>}
      <table className="week">
        <thead><tr><th>Date</th><th>Logged</th><th>Done</th><th>Skips</th><th>Reviews</th></tr></thead>
        <tbody>{week.days.map(day=><tr key={day.date}>
          <td>{label(day.date)}</td><td>{day.loggedMinutes} min</td>
          <td>{day.completed}</td><td>{day.skips}</td><td>{day.reviews}</td>
        </tr>)}</tbody>
      </table>
      <p>{week.skips} {week.skips===1?"skip":"skips"} across {week.skipCounts.length} {week.skipCounts.length===1?"task":"tasks"} · {week.carryover.length} unfinished · {week.deferred.length} deferred</p>
      {week.skipCounts.map(s=><p key={s.sessionId}>{s.title} · skipped {s.count}×</p>)}
      {effort.samples>0?<p>Timed tasks · {effort.actual} min actual vs {effort.planned} min estimated. Average error {effort.meanAbsoluteError?.toFixed(1)} min.</p>:
        <p>Use “Log actual time with Done” to compare estimates with actual time.</p>}
      {week.forecasts.map(f=><p key={f.goalId}>
        Finish estimate · {f.first?label(f.first):"Unknown"} → {f.latest?label(f.latest):"Unknown"}
        {f.changeDays!==null&&f.changeDays!==0&&" · "+Math.abs(f.changeDays)+(Math.abs(f.changeDays)===1?" day":" days")+(f.changeDays>0?" later":" earlier")}
      </p>)}
      {topics.map(t=><p key={t.topic}>{t.topic} · {t.correct}/{t.attempts} recalled ({t.accuracy}%) · {t.status}</p>)}
    </details>
  </section>;
}
