import { useEffect, useRef, useState } from "react";
import { Bot, Check, CheckCircle2, Copy, FileText, Pencil, RotateCcw, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy, selectedStrengths, type BilingualPosts, type Language, type Profile } from "@/lib/spectrum";

export function WritingScreen({ language, profile, error, onRetry, onEdit }: { language: Language; profile: Profile; error: boolean; onRetry: () => void; onEdit: () => void }) {
  const text = copy[language];
  return <main className="agent-screen" aria-busy={!error}>
    <div className="agent-visual"><span className="agent-side"><Sparkles /></span><span className="agent-main"><Bot /></span><span className="agent-side"><FileText /></span></div>
    <h1>{text.writing}</h1><p>{text.writingHint}</p>
    {!error && <><div className="agent-progress" role="progressbar" aria-label={text.working} /><p role="status">{text.working}</p></>}
    <div className="agent-strengths">{selectedStrengths(profile, language).map((strength) => <span className="agent-strength" key={strength}>{strength}</span>)}</div>
    {error && <div className="error-notice" role="alert"><span>{text.error}</span><Button variant="hero" size="hero" onClick={onRetry}><RotateCcw />{text.retry}</Button><Button variant="ghost" onClick={onEdit}><Pencil />{text.edit}</Button></div>}
  </main>;
}

function PostCard({ language, platform, content }: { language: Language; platform: "linkedin" | "facebook"; content: string }) {
  const text = copy[language];
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setCopied(false); setCopyError(false);
    return () => { if (resetTimer.current) clearTimeout(resetTimer.current); };
  }, [content]);
  async function copyPost() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true); setCopyError(false);
      window.__lovableEvents?.track?.("project.post_copied", { platform, language });
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 3000);
    } catch { setCopyError(true); }
  }
  return <article className="post-card">
    <div className="post-card-header"><span className="social-mark" aria-hidden="true">{platform === "linkedin" ? "in" : "f"}</span><div><h2>{text[platform]}</h2><p>{platform === "linkedin" ? text.professional : text.community}</p></div></div>
    <p className="post-content">{content}</p>
    <Button variant="hero" onClick={copyPost}>{copied ? <Check /> : <Copy />}{copied ? text.copied : text.copy}</Button>
    <span className="sr-only" role="status">{copied ? text.copied : ""}</span>
    {copyError && <p className="copy-notice" role="alert">{text.copyError}</p>}
  </article>;
}

export function Results({ language, posts, isDemo, onEdit, onRestart, onOutreach }: { language: Language; posts: BilingualPosts; isDemo: boolean; onEdit: () => void; onRestart: () => void; onOutreach: () => void }) {
  const text = copy[language];
  return <main className="results">
    <div className="results-heading"><span className="result-success"><CheckCircle2 />{isDemo ? text.demoBadge : text.resultBadge}</span><h1>{text.resultTitle}</h1><p>{text.resultHint}</p></div>
    <div className="results-grid"><PostCard language={language} platform="linkedin" content={posts[language].linkedin} /><PostCard language={language} platform="facebook" content={posts[language].facebook} /></div>
    <div className="outreach-cta"><Button variant="hero" size="hero" onClick={onOutreach}><Send className="direction-arrow" aria-hidden="true" />{text.outreachCta}</Button><p>{text.outreachCtaHint}</p></div>
    <div className="results-actions"><Button variant="demo" onClick={onEdit}><Pencil />{text.edit}</Button><Button variant="ghost" onClick={onRestart}><RotateCcw />{text.restart}</Button></div>
    <p className="results-footnote">{text.review}</p>
  </main>;
}