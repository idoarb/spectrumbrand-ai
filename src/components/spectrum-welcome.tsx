import { useEffect, useState, Fragment } from "react";
import { ArrowRight, Check, FileUser, Heart, Pause, Play, Send, Sparkles, TrendingUp, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy, type Language } from "@/lib/spectrum";
import { outreachCopy } from "@/lib/outreach";
import workspace from "@/assets/spectrum-workspace.asset.json";

export function Welcome({ language, onStart, onDemo }: { language: Language; onStart: () => void; onDemo: () => void }) {
  const text = copy[language];
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % 3), 2500);
    return () => window.clearInterval(timer);
  }, [playing]);
  const icons = [FileUser, Send, TrendingUp];
  const contrast = outreachCopy[language].vsCv;
  return <>
    <section className="welcome" lang={language}>
      <div className="eyebrow"><Sparkles aria-hidden="true" />{text.eyebrow}</div>
      <h1>{text.headline}<br /><span className="headline-highlight">{text.highlight}</span></h1>
      <p className="welcome-subtitle">{text.subtitle}</p>
      <div className="welcome-actions">
        <Button variant="hero" size="hero" onClick={onStart}>{text.start}<ArrowRight className="direction-arrow" aria-hidden="true" /></Button>
        <Button variant="demo" size="hero" onClick={onDemo}><WandSparkles aria-hidden="true" />{text.demo}</Button>
      </div>
      <div className="welcome-reassurance"><Check aria-hidden="true" />{text.reassurance}</div>
      <div className="welcome-art">
        <img src={workspace.url} alt={text.illustration} fetchPriority="high" width="2135" height="737" />
        <div className="art-caption"><Sparkles aria-hidden="true" />{text.caption}</div>
      </div>
    </section>
    <section className="guide-section" aria-label={text.guideTitle}>
      <div className="guide-heading"><h2>{text.guideTitle}</h2><ArrowRight className="direction-arrow" aria-hidden="true" /></div>
      <div className="guide-grid">
        {icons.map((Icon, index) => <Fragment key={index}>
          {index > 0 && <ArrowRight className="guide-arrow direction-arrow" aria-hidden="true" />}
          <div className="guide-card" data-active={active === index}>
            <span className="guide-number">0{index + 1}</span>
            <span className="guide-icon"><Icon aria-hidden="true" /></span>
            <h3>{text.guide[index]}</h3>
          </div>
        </Fragment>)}
      </div>
      <div className="guide-playback">
        {[0, 1, 2].map((index) => <span key={index} className="guide-dot" data-active={active === index} />)}
        <Button variant="ghost" size="icon" className="pause-button" aria-label={playing ? text.pause : text.play} title={playing ? text.pause : text.play} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</Button>
      </div>
      <div className="vs-cv">
        <h3 id="vs-cv-title">{contrast.title}</h3>
        <ul>{contrast.points.map((point) => <li key={point}><Check aria-hidden="true" />{point}</li>)}</ul>
      </div>
    </section>
  </>;
}

export function SpectrumFooter({ language }: { language: Language }) {
  const text = copy[language];
  return <footer className="spectrum-footer"><span className="footer-message"><Heart aria-hidden="true" />{text.footer}</span><span>{text.footerNote} · <bdi>SpectrumBrand.AI</bdi></span></footer>;
}