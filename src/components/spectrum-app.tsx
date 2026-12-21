import { useEffect, useRef, useState } from "react";
import { ChartNoAxesColumn, Infinity as InfinityIcon, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Welcome, SpectrumFooter } from "@/components/spectrum-welcome";
import { Wizard } from "@/components/spectrum-wizard";
import { Results, WritingScreen } from "@/components/spectrum-results";
import { OutreachComposer } from "@/components/spectrum-outreach";
import { Tracker } from "@/components/spectrum-tracker";
import { benProfile, emptyProfile, profileName, selectedRoles, selectedStrengths, WRITING_MINIMUM_MS, type BilingualPosts, type Language, type PostInput, type Profile } from "@/lib/spectrum";
import {
  benCv, benTarget, buildFacts, daysBetween, defaultSharedIds, demoApplications, emptyTarget, newApplication, outreachCopy,
  parseStoredApplications, serializeApplications, setStage, TRACKER_STORAGE_KEY,
  type Application, type BilingualMessage, type OutreachInput, type OutreachTarget, type Stage,
} from "@/lib/outreach";

type Screen = "welcome" | "wizard" | "writing" | "results" | "outreach" | "tracker";

export interface SpectrumWriters {
  posts: (input: PostInput) => Promise<{ posts: BilingualPosts | null; error: boolean }>;
  outreach: (input: OutreachInput) => Promise<{ message: BilingualMessage | null; error: boolean }>;
}

/** The whole journey. The Lovable route passes AI server functions; the static GitHub Pages build passes offline writers. */
export function SpectrumApp({ writers }: { writers: SpectrumWriters }) {
  const [language, setLanguage] = useState<Language>("he");
  const [screen, setScreen] = useState<Screen>("welcome");
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [step, setStep] = useState(0);
  const [posts, setPosts] = useState<BilingualPosts | null>(null);
  const [error, setError] = useState(false);
  // Outreach: CV text, chosen facts and messages stay in memory only.
  const [cvText, setCvText] = useState("");
  const [sharedIds, setSharedIds] = useState<string[] | null>(null);
  const [target, setTarget] = useState<OutreachTarget>(emptyTarget);
  const [message, setMessage] = useState<BilingualMessage | null>(null);
  const [draft, setDraft] = useState<BilingualMessage | null>(null);
  const [messageFactIds, setMessageFactIds] = useState<string[]>([]);
  const [outreachWriting, setOutreachWriting] = useState(false);
  const [outreachError, setOutreachError] = useState(false);
  // Tracker: on this device only, and only when the person switches saving on.
  const [apps, setApps] = useState<Application[]>([]);
  const [persist, setPersist] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const generate = writers.posts;
  const writeOutreach = writers.outreach;
  const inFlight = useRef(false);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "he" ? "rtl" : "ltr";
  }, [language]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (screen !== "welcome") headingRef.current?.focus({ preventScroll: true });
  }, [screen, step]);
  useEffect(() => {
    try {
      const stored = parseStoredApplications(window.localStorage.getItem(TRACKER_STORAGE_KEY));
      if (stored) { setApps(stored); setPersist(true); }
    } catch { /* storage unavailable: tracker stays in memory */ }
    setStorageReady(true);
  }, []);
  useEffect(() => {
    if (!storageReady) return;
    try {
      if (persist) window.localStorage.setItem(TRACKER_STORAGE_KEY, serializeApplications(apps));
      else window.localStorage.removeItem(TRACKER_STORAGE_KEY);
    } catch { /* storage unavailable */ }
  }, [apps, persist, storageReady]);

  const facts = buildFacts(profile, cvText);
  const shared = sharedIds ?? defaultSharedIds(facts);

  async function writePosts(selectedProfile: Profile) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(false); setScreen("writing");
    const minimumDelay = new Promise<void>((resolve) => window.setTimeout(resolve, WRITING_MINIMUM_MS));
    try {
      const result = await generate({ name: profileName(selectedProfile, "en"), strengths: selectedStrengths(selectedProfile, "en"), roles: selectedRoles(selectedProfile, "en") });
      await minimumDelay;
      if (result.posts && !result.error) { setPosts(result.posts); setScreen("results"); window.__lovableEvents?.track?.("project.posts_generated", { is_demo: selectedProfile.isDemo, language }); }
      else setError(true);
    } catch { await minimumDelay; setError(true); }
    finally { inFlight.current = false; }
  }

  function startOutreach() {
    if (profile.isDemo && !cvText && !target.employer) {
      const cv = benCv[language];
      const demoFacts = buildFacts(profile, cv);
      setCvText(cv); setTarget(benTarget(language));
      // Ben shares two CV lines and keeps the rest private, to show the choice in action.
      setSharedIds([...defaultSharedIds(demoFacts), ...demoFacts.filter((f) => f.source === "cv").slice(0, 2).map((f) => f.id)]);
    }
    window.__lovableEvents?.track?.("project.outreach_started", { is_demo: profile.isDemo, language });
    setScreen("outreach");
  }

  async function composeOutreach() {
    if (inFlight.current) return;
    const chosen = facts.filter((fact) => shared.includes(fact.id));
    inFlight.current = true;
    setOutreachWriting(true); setOutreachError(false);
    try {
      const result = await writeOutreach({
        name: profileName(profile, "en"), employer: target.employer.trim(), role: target.role.trim(), contactName: target.contactName.trim(),
        channel: target.channel, facts: chosen.map((fact) => fact.source === "cv" ? fact.label[language] : fact.label.en),
      });
      if (result.message && !result.error) {
        setMessage(result.message); setDraft(result.message); setMessageFactIds(chosen.map((fact) => fact.id));
        window.__lovableEvents?.track?.("project.outreach_written", { channel: target.channel, fact_count: chosen.length, cv_fact_count: chosen.filter((f) => f.source === "cv").length, private_count: facts.length - chosen.length });
      } else setOutreachError(true);
    } catch { setOutreachError(true); }
    finally { inFlight.current = false; setOutreachWriting(false); }
  }

  function withDemoSamples(list: Application[]) {
    return profile.isDemo && !list.some((app) => app.id.startsWith("demo-")) ? [...demoApplications(new Date(), language), ...list] : list;
  }

  function markSent() {
    const used = facts.filter((fact) => messageFactIds.includes(fact.id));
    const app = newApplication(target, used, new Date(), profile.isDemo);
    setApps((list) => withDemoSamples([app, ...list]));
    window.__lovableEvents?.track?.("project.outreach_sent", { channel: app.channel, fact_count: app.sharedFactCount, cv_fact_count: app.cvFactCount, edited: !!(draft && message && draft[language].body !== message[language].body) });
    setMessage(null); setDraft(null); setMessageFactIds([]);
    setTarget(emptyTarget());
    setScreen("tracker");
  }

  function changeStage(id: string, stage: Stage) {
    const now = new Date();
    setApps((list) => list.map((app) => {
      if (app.id !== id) return app;
      // Employer-response measurement: the stage and timing only, never names or message text.
      if (!app.isDemo) window.__lovableEvents?.track?.("project.outreach_stage_changed", { from: app.stage, to: stage, days_since_sent: daysBetween(app.sentAt, now), channel: app.channel });
      return setStage(app, stage, now);
    }));
  }

  function openTracker() { setApps((list) => withDemoSamples(list)); setScreen("tracker"); }

  function restart() {
    setScreen("welcome"); setProfile(emptyProfile()); setStep(0); setPosts(null); setError(false);
    setCvText(""); setSharedIds(null); setTarget(emptyTarget()); setMessage(null); setDraft(null); setMessageFactIds([]); setOutreachError(false);
    setApps((list) => list.filter((app) => !app.isDemo));
  }
  function edit() { setStep(0); setScreen("wizard"); setError(false); }
  function demo() { const ben = benProfile(); setProfile(ben); void writePosts(ben); }

  const trackerLabel = outreachCopy[language].toTracker;

  return <div className="spectrum-app" dir={language === "he" ? "rtl" : "ltr"} lang={language}>
    <header className="spectrum-header">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); if (!inFlight.current) restart(); }} aria-label="SpectrumBrand.AI">
        <span className="brand-mark"><InfinityIcon aria-hidden="true" strokeWidth={2.4} /></span>
        <span>SpectrumBrand<span className="brand-ai">.AI</span></span>
      </a>
      <div className="header-tools">
        {apps.length > 0 && screen !== "tracker" && <Button variant="ghost" className="tracker-link" onClick={openTracker} lang={language}><ChartNoAxesColumn aria-hidden="true" />{trackerLabel}<span className="tracker-count">{apps.length}</span></Button>}
        <div className="language-switch" aria-label={language === "he" ? "שפה" : "Language"}>
          <Languages className="size-3.5 ms-1 text-muted-foreground" aria-hidden="true" />
          <Button className="language-button" variant="ghost" aria-pressed={language === "en"} onClick={() => { if (language !== "en") window.__lovableEvents?.track?.("project.language_selected", { language: "en", screen }); setLanguage("en"); }} lang="en">EN</Button>
          <span className="language-divider" aria-hidden="true">|</span>
          <Button className="language-button" variant="ghost" aria-pressed={language === "he"} onClick={() => { if (language !== "he") window.__lovableEvents?.track?.("project.language_selected", { language: "he", screen }); setLanguage("he"); }} lang="he">עברית</Button>
        </div>
      </div>
    </header>
    <div ref={headingRef} tabIndex={-1} className="outline-none">
      {screen === "welcome" && <Welcome language={language} onStart={() => { setStep(0); setScreen("wizard"); }} onDemo={demo} />}
      {screen === "wizard" && <Wizard language={language} profile={profile} step={step} onChange={setProfile} onBack={() => step > 0 ? setStep(step - 1) : setScreen("welcome")} onNext={() => step < 2 ? setStep(step + 1) : (window.__lovableEvents?.track?.("project.wizard_completed", { strength_count: profile.strengthIds.length, role_count: profile.roleIds.length }), void writePosts(profile))} />}
      {screen === "writing" && <WritingScreen language={language} profile={profile} error={error} onRetry={() => void writePosts(profile)} onEdit={edit} />}
      {screen === "results" && posts && <Results language={language} posts={posts} isDemo={profile.isDemo} onEdit={edit} onRestart={restart} onOutreach={startOutreach} />}
      {screen === "outreach" && <OutreachComposer language={language} profile={profile}
        cvText={cvText} onCvText={setCvText} sharedIds={shared} onSharedIds={setSharedIds} target={target} onTarget={setTarget}
        original={message} messageFactIds={messageFactIds} draft={draft} onDraft={setDraft} writing={outreachWriting} error={outreachError}
        onWrite={() => void composeOutreach()} onMarkSent={markSent} onBack={() => setScreen(posts ? "results" : "welcome")} onTracker={openTracker} trackerCount={apps.length} />}
      {screen === "tracker" && <Tracker language={language} apps={apps} now={new Date()} persist={persist} onPersist={(on) => { setPersist(on); window.__lovableEvents?.track?.("project.tracker_saved_on_device", { on }); }}
        onStage={changeStage} onRemove={(id) => setApps((list) => list.filter((app) => app.id !== id))} onClear={() => { setApps([]); setPersist(false); }}
        onAdd={() => profile.isDemo || posts ? startOutreach() : (setStep(0), setScreen("wizard"))} />}
    </div>
    <SpectrumFooter language={language} />
  </div>;
}
