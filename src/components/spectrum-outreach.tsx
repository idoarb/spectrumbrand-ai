import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, EyeOff, FileText, Lock, Mail, RotateCcw, Send, ShieldCheck, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildFacts, canWriteOutreach, mailtoHref, MAX_SHARED_FACTS, outreachCopy, type BilingualMessage, type Channel, type OutreachTarget } from "@/lib/outreach";
import type { Language, Profile } from "@/lib/spectrum";

export interface ComposerProps {
  language: Language;
  profile: Profile;
  cvText: string;
  onCvText: (text: string) => void;
  sharedIds: string[];
  onSharedIds: (ids: string[]) => void;
  target: OutreachTarget;
  onTarget: (target: OutreachTarget) => void;
  original: BilingualMessage | null;
  /** The facts the message was written from, so the summary never shows details it does not contain. */
  messageFactIds: string[];
  draft: BilingualMessage | null;
  onDraft: (draft: BilingualMessage) => void;
  writing: boolean;
  error: boolean;
  onWrite: () => void;
  onMarkSent: () => void;
  onBack: () => void;
  onTracker: () => void;
  trackerCount: number;
}

export function OutreachComposer(props: ComposerProps) {
  const { language, profile, cvText, sharedIds, target, original, draft, writing, error } = props;
  const text = outreachCopy[language];
  const facts = buildFacts(profile, cvText);
  const shared = facts.filter((fact) => sharedIds.includes(fact.id));
  const used = facts.filter((fact) => props.messageFactIds.includes(fact.id));
  const privateCount = facts.length - used.length;
  const stale = !!original && (shared.length !== used.length || shared.some((fact) => !props.messageFactIds.includes(fact.id)));
  const atLimit = shared.length >= MAX_SHARED_FACTS;
  const messageRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { if (original) messageRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, [original]);
  useEffect(() => { setCopied(false); }, [draft, language]);

  const toggleFact = (id: string) => props.onSharedIds(sharedIds.includes(id) ? sharedIds.filter((value) => value !== id) : atLimit ? sharedIds : [...sharedIds, id]);
  const setField = (key: keyof OutreachTarget, value: string) => props.onTarget({ ...target, [key]: value });
  const current = draft?.[language];
  const edited = !!(draft && original && (draft[language].body !== original[language].body || draft[language].subject !== original[language].subject));
  const editDraft = (key: "subject" | "body", value: string) => { if (draft) props.onDraft({ ...draft, [language]: { ...draft[language], [key]: value } }); };

  async function copyMessage() {
    if (!current) return;
    const full = target.channel === "email" && current.subject ? `${current.subject}\n\n${current.body}` : current.body;
    try { await navigator.clipboard.writeText(full); setCopied(true); window.__lovableEvents?.track?.("project.outreach_copied", { channel: target.channel, edited, language }); } catch { setCopied(false); }
  }

  return <main className="outreach">
    <div className="wizard-top"><Button variant="ghost" className="back-button" onClick={props.onBack}><ArrowLeft className="direction-arrow" aria-hidden="true" />{text.back}</Button>
      {props.trackerCount > 0 && <Button variant="ghost" className="back-button" onClick={props.onTracker}>{text.toTracker} ({props.trackerCount})</Button>}
    </div>
    <div className="results-heading"><span className="result-success"><Send />{text.composerBadge}</span><h1>{text.composerTitle}</h1><p>{text.composerHint}</p></div>

    <div className="outreach-grid">
      <section className="outreach-card" aria-labelledby="cv-title">
        <h2 id="cv-title"><FileText aria-hidden="true" />{text.cvTitle}</h2>
        <p className="outreach-hint" id="cv-hint">{text.cvHint}</p>
        <Textarea className="outreach-textarea" aria-labelledby="cv-title" aria-describedby="cv-hint" rows={5} maxLength={3000} placeholder={text.cvPlaceholder} value={cvText} onChange={(event) => props.onCvText(event.target.value)} />
        <h2 id="facts-title" className="outreach-subtitle"><ShieldCheck aria-hidden="true" />{text.factsTitle}</h2>
        <p className="outreach-hint">{text.factsHint}</p>
        <ul className="fact-list" aria-labelledby="facts-title">
          {facts.map((fact) => {
            const on = sharedIds.includes(fact.id);
            return <li key={fact.id}>
              <Button type="button" variant="strength" className="fact-chip" aria-pressed={on} disabled={!on && atLimit} onClick={() => toggleFact(fact.id)}>
                <span className="fact-state" aria-hidden="true">{on ? <Check /> : <Lock />}</span>
                <span className="fact-text">{fact.label[language]}</span>
                <span className="fact-source" data-source={fact.source}>{text.factSource[fact.source]}</span>
                <span className="sr-only">{on ? text.shared : text.private}</span>
              </Button>
            </li>;
          })}
        </ul>
        {atLimit && <p className="outreach-hint">{text.factsLimit}</p>}
      </section>

      <section className="outreach-card" aria-labelledby="target-title">
        <h2 id="target-title"><Mail aria-hidden="true" />{text.targetTitle}</h2>
        <label className="outreach-label">{text.employer}<Input className="outreach-input" maxLength={120} value={target.employer} onChange={(event) => setField("employer", event.target.value)} /></label>
        <label className="outreach-label">{text.role}<Input className="outreach-input" maxLength={160} value={target.role} onChange={(event) => setField("role", event.target.value)} /></label>
        <label className="outreach-label">{text.contactName}<Input className="outreach-input" maxLength={80} aria-describedby="contact-hint" value={target.contactName} onChange={(event) => setField("contactName", event.target.value)} /></label>
        <p className="outreach-hint" id="contact-hint">{text.contactHint}</p>
        <div className="outreach-label" role="group" aria-label={text.channel}>{text.channel}
          <div className="channel-row">{(["email", "linkedin"] as Channel[]).map((channel) => <Button key={channel} type="button" variant="strength" aria-pressed={target.channel === channel} onClick={() => props.onTarget({ ...target, channel })}>{text.channels[channel]}</Button>)}</div>
        </div>
        <Button variant="hero" size="hero" className="outreach-write" disabled={writing || !canWriteOutreach(target, shared.length)} onClick={props.onWrite}>
          {original ? <RotateCcw aria-hidden="true" /> : <Send className="direction-arrow" aria-hidden="true" />}{text.write}
        </Button>
        {writing && <><div className="agent-progress" role="progressbar" aria-label={text.writing} /><p className="outreach-hint" role="status">{text.writing}</p></>}
        {error && !writing && <p className="copy-notice" role="alert">{text.writeError}</p>}
      </section>
    </div>

    {current && <div className="outreach-message" ref={messageRef}>
      <section className="post-card" aria-labelledby="message-title">
        <div className="post-card-header"><span className="social-mark" aria-hidden="true">{target.channel === "email" ? <Mail /> : "in"}</span><div><h2 id="message-title">{text.messageTitle}</h2><p>{text.messageHint}</p></div></div>
        {target.channel === "email" && <label className="outreach-label">{text.subject}<Input className="outreach-input" value={current.subject} onChange={(event) => editDraft("subject", event.target.value)} /></label>}
        <label className="outreach-label">{text.body}<Textarea className="outreach-textarea outreach-body" rows={11} value={current.body} onChange={(event) => editDraft("body", event.target.value)} /></label>
        {edited && <p className="outreach-edited"><span>{text.edited}</span><Button variant="ghost" size="sm" onClick={() => original && props.onDraft({ ...draft!, [language]: { ...original[language] } })}><Undo2 />{text.restore}</Button></p>}
        <div className="outreach-actions">
          <Button variant="demo" onClick={copyMessage}>{copied ? <Check /> : <Copy />}{copied ? text.copied : text.copyMessage}</Button>
          {target.channel === "email" && <Button variant="demo" asChild><a href={mailtoHref(current)}><Mail />{text.openEmail}</a></Button>}
          <Button variant="hero" onClick={props.onMarkSent}><Send className="direction-arrow" />{text.markSent}</Button>
        </div>
        <span className="sr-only" role="status">{copied ? text.copied : ""}</span>
      </section>
      <aside className="outreach-card shared-summary" aria-labelledby="shared-title">
        <h2 id="shared-title"><ShieldCheck aria-hidden="true" />{text.sharedSummary}</h2>
        <ul>{used.map((fact) => <li key={fact.id}><Check aria-hidden="true" />{fact.label[language]}</li>)}</ul>
        {privateCount > 0 && <p className="shared-private"><EyeOff aria-hidden="true" />{text.notShared(privateCount)}</p>}
        {stale && <p className="copy-notice" role="status">{text.stale}</p>}
        <p className="outreach-hint">{text.nothingSent}</p>
      </aside>
    </div>}
  </main>;
}
