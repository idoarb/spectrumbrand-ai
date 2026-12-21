import { z } from "zod";

export type Language = "he" | "en";
export type LocalizedText = Record<Language, string>;

export const strengths = [
  { id: "acting", emoji: "🎭", label: { en: "Acting & theater", he: "משחק ותיאטרון" } },
  { id: "focus", emoji: "🔍", label: { en: "Deep focus", he: "ריכוז עמוק" } },
  { id: "problem", emoji: "🧩", label: { en: "Problem solving", he: "פתרון בעיות" } },
  { id: "art", emoji: "🎨", label: { en: "Art & design", he: "אומנות ועיצוב" } },
  { id: "tech", emoji: "💻", label: { en: "Tech & computers", he: "טכנולוגיה ומחשבים" } },
  { id: "story", emoji: "✍️", label: { en: "Creative storytelling", he: "כתיבה וסיפור יצירתי" } },
] as const;

export const roles = [
  { id: "creative", emoji: "🎬", label: { en: "Creative assistant", he: "עוזר/ת הפקה" } },
  { id: "qa", emoji: "🔎", label: { en: "QA tester", he: "בודק/ת תוכנה QA" } },
  { id: "design", emoji: "🎨", label: { en: "Design assistant", he: "עוזר/ת עיצוב" } },
  { id: "data", emoji: "📊", label: { en: "Data & research", he: "נתונים ומחקר" } },
  { id: "tech", emoji: "💻", label: { en: "Tech support", he: "תמיכה טכנית" } },
] as const;

export interface Profile {
  name: string;
  strengthIds: string[];
  passion: string;
  roleIds: string[];
  customRole: string;
  isDemo: boolean;
}

export const emptyProfile = (): Profile => ({ name: "", strengthIds: [], passion: "", roleIds: [], customRole: "", isDemo: false });
export const benProfile = (): Profile => ({ name: "Ben", strengthIds: ["acting", "focus", "story"], passion: "", roleIds: ["creative", "qa"], customRole: "", isDemo: true });
export const profileName = (profile: Profile, language: Language) => profile.isDemo ? (language === "he" ? "בן" : "Ben") : profile.name.trim();

export function canContinue(profile: Profile, step: number): boolean {
  if (step === 0) return profile.name.trim().length > 0;
  if (step === 1) return profile.strengthIds.length > 0 || profile.passion.trim().length > 0;
  if (step === 2) return profile.roleIds.length > 0 || profile.customRole.trim().length > 0;
  return false;
}

export function selectedStrengths(profile: Profile, language: Language): string[] {
  return [...strengths.filter((s) => profile.strengthIds.includes(s.id)).map((s) => s.label[language]), ...(profile.passion.trim() ? [profile.passion.trim()] : [])];
}

export function selectedRoles(profile: Profile, language: Language): string[] {
  return [...roles.filter((r) => profile.roleIds.includes(r.id)).map((r) => r.label[language]), ...(profile.customRole.trim() ? [profile.customRole.trim()] : [])];
}

export const postInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  strengths: z.array(z.string().trim().min(1).max(160)).min(1).max(8),
  roles: z.array(z.string().trim().min(1).max(160)).min(1).max(6),
});

export type PostInput = z.infer<typeof postInputSchema>;

export const postPairSchema = z.object({ linkedin: z.string().min(1), facebook: z.string().min(1) });
export const bilingualPostsSchema = z.object({ he: postPairSchema, en: postPairSchema });
export type BilingualPosts = z.infer<typeof bilingualPostsSchema>;

export const WRITING_MINIMUM_MS = 2500;

export const copy: Record<Language, {
  eyebrow: string; headline: string; highlight: string; subtitle: string; start: string; demo: string;
  reassurance: string; illustration: string; caption: string; guideTitle: string; guide: [string, string, string];
  pause: string; play: string; footer: string; footerNote: string; back: string; step: string; next: string; create: string;
  questions: [string, string, string]; hints: [string, string, string]; placeholders: [string, string, string];
  quiet: string; writing: string; writingHint: string; working: string; resultBadge: string; resultTitle: string; resultHint: string;
  linkedin: string; facebook: string; professional: string; community: string; copy: string; copied: string;
  edit: string; restart: string; outreachCta: string; outreachCtaHint: string; review: string; error: string; retry: string; copyError: string; demoBadge: string;
}> = {
  he: {
    eyebrow: "החיפוש הבא, בדרך שלכם", headline: "מהניסיון שלכם", highlight: "לפנייה אישית למעסיק.",
    subtitle: "בוחרים מה לשתף, מנסחים מסר שנשמע כמוכם, ורואים איך כל פנייה מתקדמת.", start: "בונים פנייה ראשונה", demo: "רואים דוגמה: בן",
    reassurance: "לא מחולל קורות חיים: אתם בוחרים מה לחשוף ומאשרים כל הודעה לפני שליחה.", illustration: "שלושה אנשים יוצרים, מציירים ועובדים עם מחשב סביב שולחן משותף", caption: "המסר שלכם. הבחירה שלכם.",
    guideTitle: "מפרופיל אישי לשיחה עם מעסיק", guide: ["בוחרים מה לשתף", "מאשרים פנייה אישית", "עוקבים אחרי התשובה והשלבים"],
    pause: "השהיית האנימציה", play: "הפעלת האנימציה", footer: "לכל אחד ואחת יש משהו מיוחד להביא.", footerNote: "נוצר עם מחשבה עליכם", back: "חזרה", step: "שלב", next: "ממשיכים", create: "יוצרים את הפוסטים",
    questions: ["איך קוראים לך?", "מה את/ה אוהב/ת לעשות?", "איזו עבודה נשמעת לך מעניינת?"],
    hints: ["אפשר גם שם פרטי בלבד.", "בחרו את מה שמרגיש לכם נכון.", "אפשר לבחור יותר מאפשרות אחת."],
    placeholders: ["השם שלך", "עוד משהו שאתם אוהבים…", "או עבודה אחרת שמעניינת אתכם…"],
    quiet: "אין תשובה לא נכונה.", writing: "החוזקות שלכם הופכות לסיפור", writingHint: "נגיעה של AI. הרבה מכם.", working: "כותבים את הפוסטים שלכם…",
    resultBadge: "הסיפור שלכם מוכן", resultTitle: "החוזקות שלכם, במילים שלכם.", resultHint: "שני פוסטים. ההזדמנות הבאה שלכם.",
    linkedin: "פוסט ללינקדאין", facebook: "פוסט לפייסבוק", professional: "לקשרים ולהזדמנויות מקצועיות", community: "לקבוצות דרושים ולקהילה שלכם",
    copy: "העתק פוסט", copied: "הפוסט הועתק", edit: "עריכת הפרטים", restart: "מתחילים מחדש", outreachCta: "ממשיכים: פנייה למעסיק", outreachCtaHint: "פוסט מביא חשיפה. פנייה ישירה מביאה שיחה.", review: "עברו על המילים לפני הפרסום — הסיפור הוא שלכם.",
    error: "לא הצלחנו להשלים את הכתיבה. הפרטים שלכם נשמרו כאן.", retry: "ננסה שוב", copyError: "לא ניתן להעתיק כרגע. אפשר לסמן ולהעתיק את הטקסט.", demoBadge: "הסיפור של בן",
  },
  en: {
    eyebrow: "Your search, on your terms", headline: "Turn your experience", highlight: "into a message that sounds like you.",
    subtitle: "Choose what to share, shape a personal employer message, and follow every application forward.", start: "Draft my first message", demo: "See an example: Ben",
    reassurance: "Not a resume generator: you choose what to share and approve every message before sending.", illustration: "Three people exploring theater, art, and technology together at a shared table", caption: "Your message. Your choice.",
    guideTitle: "From your profile to an employer conversation", guide: ["Choose what to share", "Review a personal message", "Track replies and next steps"],
    pause: "Pause animation", play: "Play animation", footer: "Everyone has something wonderful to bring.", footerNote: "Made with you in mind", back: "Back", step: "Step", next: "Continue", create: "Create my posts",
    questions: ["What is your name?", "What do you love doing?", "What kind of job sounds fun?"],
    hints: ["Just your first name is fine.", "Choose what feels like you.", "You can pick more than one."],
    placeholders: ["Your name", "Something else you love…", "Or another role you’re interested in…"],
    quiet: "There’s no wrong answer.", writing: "Your strengths are becoming a story", writingHint: "A little AI. A lot of you.", working: "Writing your posts…",
    resultBadge: "Your story is ready", resultTitle: "Your strengths, in your own words.", resultHint: "Two posts. Your next possibility.",
    linkedin: "LinkedIn Post", facebook: "Facebook Post", professional: "For your professional network", community: "For job groups and your community",
    copy: "Copy Post", copied: "Post copied", edit: "Edit my details", restart: "Start again", outreachCta: "Next: reach out to an employer", outreachCtaHint: "A post gets you seen. A direct note gets you a conversation.", review: "Give it a read before posting — this is your story.",
    error: "We couldn’t finish writing. Your details are still here.", retry: "Try again", copyError: "Copy isn’t available right now. Select the text to copy it.", demoBadge: "Ben’s story",
  },
};