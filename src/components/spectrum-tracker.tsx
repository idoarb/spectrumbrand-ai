import { BellRing, ChartNoAxesColumn, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { allStages, daysBetween, needsFollowUp, outreachCopy, outreachMetrics, type Application, type Stage } from "@/lib/outreach";
import type { Language } from "@/lib/spectrum";

export function Tracker({ language, apps, now, persist, onPersist, onStage, onRemove, onClear, onAdd }: {
  language: Language; apps: Application[]; now: Date; persist: boolean;
  onPersist: (on: boolean) => void; onStage: (id: string, stage: Stage) => void; onRemove: (id: string) => void; onClear: () => void; onAdd: () => void;
}) {
  const text = outreachCopy[language];
  const m = outreachMetrics(apps, now);
  const dateFormat = new Intl.DateTimeFormat(language === "he" ? "he-IL" : "en-GB", { day: "numeric", month: "short" });
  const tiles = [
    { label: text.metrics.sent, value: String(m.sent) },
    { label: text.metrics.responseRate, value: m.sent ? `${m.responseRate}%` : text.metrics.none },
    { label: text.metrics.interviews, value: String(m.interviews) },
    { label: text.metrics.offers, value: String(m.offers) },
    { label: text.metrics.avgReply, value: m.avgDaysToReply === null ? text.metrics.none : `${m.avgDaysToReply} ${text.metrics.days}` },
  ];
  const sorted = [...apps].sort((a, b) => b.sentAt.localeCompare(a.sentAt));

  return <main className="results tracker">
    <div className="results-heading"><span className="result-success"><ChartNoAxesColumn />{text.trackerBadge}</span><h1>{text.trackerTitle}</h1><p>{text.trackerHint}</p></div>

    <div className="metric-row">{tiles.map((tile) => <div className="metric-tile" key={tile.label}><span className="metric-value"><bdi>{tile.value}</bdi></span><span className="metric-label">{tile.label}</span></div>)}</div>

    {m.sent > 0 && <section className="outreach-card funnel" aria-labelledby="funnel-title">
      <h2 id="funnel-title">{text.funnelTitle}</h2>
      <ol>{m.funnel.map((step) => <li key={step.stage}>
        <span className="funnel-label">{text.stages[step.stage]}</span>
        <span className="funnel-track"><span className="funnel-bar" data-stage={step.stage} style={{ inlineSize: `${Math.max(step.count ? 4 : 0, (step.count / m.sent) * 100)}%` }} /></span>
        <span className="funnel-count"><bdi>{step.count}</bdi></span>
      </li>)}</ol>
    </section>}

    <section className="tracker-list" aria-labelledby="list-title">
      <div className="tracker-list-head"><h2 id="list-title">{text.listTitle}</h2><Button variant="hero" onClick={onAdd}><Plus />{text.addEmployer}</Button></div>
      {sorted.length === 0 && <p className="outreach-hint tracker-empty">{text.empty}</p>}
      <ul>{sorted.map((app) => {
        const days = daysBetween(app.sentAt, now);
        const selectId = `stage-${app.id}`;
        return <li className="tracker-item" key={app.id} data-stage={app.stage}>
          <div className="tracker-main">
            <strong><bdi>{app.employer}</bdi></strong>
            <span><bdi>{app.role}</bdi> · {text.channels[app.channel]}</span>
            <span className="tracker-date">{text.sentOn} {dateFormat.format(new Date(app.sentAt))} · {text.daysAgo(days)}</span>
            {needsFollowUp(app, now) && <span className="tracker-nudge"><BellRing aria-hidden="true" />{text.followUp}</span>}
          </div>
          <div className="tracker-controls">
            <label htmlFor={selectId} className="sr-only">{text.stage}: {app.employer}</label>
            <select id={selectId} className="stage-select" data-stage={app.stage} value={app.stage} onChange={(event) => onStage(app.id, event.target.value as Stage)}>
              {allStages.map((stage) => <option key={stage} value={stage}>{text.stages[stage]}</option>)}
            </select>
            <Button variant="ghost" size="icon" aria-label={`${text.remove}: ${app.employer}`} title={text.remove} onClick={() => onRemove(app.id)}><X /></Button>
          </div>
        </li>;
      })}</ul>
      {apps.some((app) => app.isDemo) && <p className="results-footnote">{text.demoNote}</p>}
    </section>

    <section className="outreach-card tracker-store" aria-labelledby="store-title">
      <div className="tracker-store-row">
        <div><h2 id="store-title">{text.storeTitle}</h2><p className="outreach-hint" id="store-hint">{text.storeHint}</p></div>
        <Switch checked={persist} onCheckedChange={onPersist} aria-labelledby="store-title" aria-describedby="store-hint" />
      </div>
      <div className="tracker-store-row">
        <span className="outreach-hint" role="status">{persist ? text.storeOn : text.storeOff}</span>
        {apps.length > 0 && <Button variant="ghost" size="sm" onClick={() => { if (window.confirm(text.confirmClear)) onClear(); }}><Trash2 />{text.clearAll}</Button>}
      </div>
    </section>
  </main>;
}
