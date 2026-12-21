import { ArrowLeft, ArrowRight, BriefcaseBusiness, Heart, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canContinue, copy, roles, strengths, type Language, type Profile } from "@/lib/spectrum";

export function Wizard({ language, profile, step, onChange, onBack, onNext }: {
  language: Language; profile: Profile; step: number; onChange: (profile: Profile) => void; onBack: () => void; onNext: () => void;
}) {
  const text = copy[language];
  const Icon = step === 0 ? UserRound : step === 1 ? Heart : BriefcaseBusiness;
  const toggle = (key: "strengthIds" | "roleIds", id: string) => {
    const current = profile[key];
    onChange({ ...profile, [key]: current.includes(id) ? current.filter((value) => value !== id) : [...current, id] });
  };
  return <main className="wizard">
    <div className="wizard-top"><Button variant="ghost" className="back-button" onClick={onBack}><ArrowLeft className="direction-arrow" aria-hidden="true" />{text.back}</Button><span>{text.step} {step + 1} / 3</span></div>
    <div className="progress-track" role="progressbar" aria-label={text.step} aria-valuemin={0} aria-valuemax={3} aria-valuenow={step + 1}>
      {[0, 1, 2].map((index) => <div key={index} className="progress-segment" data-filled={index <= step} />)}
    </div>
    <form className="question-screen" key={step} onSubmit={(event) => { event.preventDefault(); if (canContinue(profile, step)) onNext(); }}>
      <div className="question-symbol"><Icon aria-hidden="true" /></div>
      <h1 id="question-title">{text.questions[step]}</h1>
      <p className="question-hint" id="question-hint">{text.hints[step]}</p>
      {step === 0 && <Input autoFocus autoComplete="given-name" className="question-input" aria-labelledby="question-title" aria-describedby="question-hint" placeholder={text.placeholders[0]} maxLength={80} value={profile.name} onChange={(event) => onChange({ ...profile, name: event.target.value, isDemo: false })} />}
      {step === 1 && <>
        <Input className="question-input" aria-labelledby="question-title" placeholder={text.placeholders[1]} maxLength={160} value={profile.passion} onChange={(event) => onChange({ ...profile, passion: event.target.value })} />
        <div className="chip-grid">{strengths.map((strength) => <Button key={strength.id} type="button" variant="strength" aria-pressed={profile.strengthIds.includes(strength.id)} onClick={() => toggle("strengthIds", strength.id)}><span className="chip-emoji" aria-hidden="true">{strength.emoji}</span>{strength.label[language]}</Button>)}</div>
      </>}
      {step === 2 && <>
        <Input className="question-input" aria-labelledby="question-title" placeholder={text.placeholders[2]} maxLength={160} value={profile.customRole} onChange={(event) => onChange({ ...profile, customRole: event.target.value })} />
        <div className="chip-grid">{roles.map((role) => <Button key={role.id} type="button" variant="strength" aria-pressed={profile.roleIds.includes(role.id)} onClick={() => toggle("roleIds", role.id)}><span className="chip-emoji" aria-hidden="true">{role.emoji}</span>{role.label[language]}</Button>)}</div>
      </>}
      <div className="wizard-next"><Button variant="hero" size="hero" type="submit" disabled={!canContinue(profile, step)}>{step === 2 ? text.create : text.next}<ArrowRight className="direction-arrow" aria-hidden="true" /></Button></div>
      <div className="quiet-note"><ShieldCheck aria-hidden="true" />{text.quiet}</div>
    </form>
  </main>;
}