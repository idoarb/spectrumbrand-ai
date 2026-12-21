/**
 * Offline writers for the static GitHub Pages build, where no server (and so no AI gateway) exists.
 * They build text only from what the person entered or picked: no invented facts, no diagnosis,
 * gender-neutral Hebrew (first-person future tense), and the same output shapes as the AI writers.
 */
import { bilingualPostsSchema, roles, strengths, type BilingualPosts, type Language, type PostInput } from "./spectrum";
import { bilingualMessageSchema, type BilingualMessage, type OutreachInput } from "./outreach";

const chipLabels = [...strengths, ...roles];

/** Known chip labels and the demo name follow the language; free text stays exactly as typed. */
function localize(value: string, language: Language): string {
  const trimmed = value.trim();
  if (trimmed === "Ben" || trimmed === "בן") return language === "he" ? "בן" : "Ben";
  return chipLabels.find((item) => item.label.en === trimmed || item.label.he === trimmed)?.label[language] ?? trimmed;
}

const isHebrew = (value: string) => /^[֐-׿]/.test(value.trim());
/** Hebrew attaches ו/ב to a Hebrew word, and uses a hyphen before Latin letters or digits. */
const prefix = (letter: "ו" | "ב", value: string) => (isHebrew(value) ? `${letter}${value}` : `${letter}-${value}`);
const lowerFirst = (value: string) => (/^[A-Z][a-z]+ (?:& )?[a-z]/.test(value) ? value[0]!.toLowerCase() + value.slice(1) : value);

function joinList(items: string[], language: Language): string {
  const list = items.map((item) => (language === "en" ? lowerFirst(item) : item));
  if (list.length <= 1) return list[0] ?? "";
  const last = list.at(-1)!;
  const head = list.slice(0, -1).join(", ");
  if (language === "en") return list.length === 2 ? `${head} and ${last}` : `${head}, and ${last}`;
  return `${head} ${prefix("ו", last)}`;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function writeOfflinePosts(input: PostInput): BilingualPosts {
  const build = (language: Language) => {
    const name = localize(input.name, language);
    const strengthList = input.strengths.slice(0, 4).map((s) => localize(s, language));
    const roleList = input.roles.slice(0, 2).map((r) => localize(r, language));
    const s = joinList(strengthList, language);
    const r = joinList(roleList, language);
    const first = language === "en" ? lowerFirst(strengthList[0]!) : strengthList[0]!;
    if (language === "en") return {
      linkedin: `Hi, I'm ${name}. My strengths are ${s}.\n\nI'm looking for a role as a ${r}, where I can put ${first} to work every day.\n\nIf your team could use someone like that, I'd be glad to connect and talk about relevant opportunities. #OpenToWork`,
      facebook: `Hi everyone, I'm ${name} 🙂\n\nWhat I enjoy most: ${s}. I'd love to find work as a ${r}.\n\nIf you hear of something that fits, a private message would mean a lot.`,
    };
    return {
      linkedin: `שלום, אני ${name}. החוזקות שלי: ${s}.\n\nאשמח למצוא תפקיד בתחום ${r}, שבו אוכל להביא ${first} לעבודה של כל יום.\n\nאם הצוות שלכם מחפש בדיוק את זה, אשמח להתחבר ולשמוע על הזדמנויות רלוונטיות. #OpenToWork`,
      facebook: `היי לכולם, אני ${name} 🙂\n\nמה שהכי משמח אותי: ${s}. אשמח למצוא עבודה בתחום ${r}.\n\nשמעתם על משהו מתאים? אשמח מאוד להודעה פרטית.`,
    };
  };
  return bilingualPostsSchema.parse({ he: build("he"), en: build("en") });
}

export function writeOfflineOutreach(input: OutreachInput): BilingualMessage {
  const build = (language: Language) => {
    const name = localize(input.name, language);
    const facts = input.facts.slice(0, 4).map((fact) => localize(fact, language));
    const lines = facts.map((fact) => `– ${fact}`).join("\n");
    const contact = input.contactName.trim();
    const { employer, role } = input;
    const email = input.channel === "email";
    if (language === "en") return {
      subject: email ? `${role} role – ${name}` : "",
      body: [
        contact ? `Hi ${contact},` : `Hello ${employer} team,`,
        `My name is ${name}, and I'm reaching out about the ${role} role at ${employer}.`,
        `A few things I would bring to the team:\n${lines}`,
        email ? "I'd be glad to have a short conversation about how I could help. Thank you for your time." : "Would you be open to a short conversation about it?",
        email ? `Best regards,\n${name}` : `Thanks,\n${name}`,
      ].join("\n\n"),
    };
    return {
      subject: email ? `פנייה לתפקיד ${role} – ${name}` : "",
      body: [
        contact ? `שלום ${contact},` : `שלום לצוות ${employer},`,
        `שמי ${name}, ואני פונה בנוגע לתפקיד ${role} ${prefix("ב", employer)}.`,
        `כמה דברים שאביא איתי לצוות:\n${lines}`,
        email ? "אשמח לשיחה קצרה על הדרך שבה אוכל לתרום. תודה על הזמן." : "אשמח לשיחה קצרה על זה, אם מתאים לכם.",
        email ? `בברכה,\n${name}` : `תודה,\n${name}`,
      ].join("\n\n"),
    };
  };
  return bilingualMessageSchema.parse({ he: build("he"), en: build("en") });
}

/** Same promise shape as the server functions, with a short pause so the writing step reads naturally. */
export const offlineWriters = {
  posts: async (input: PostInput) => ({ posts: writeOfflinePosts(input), error: false }),
  outreach: async (input: OutreachInput) => { await wait(900); return { message: writeOfflineOutreach(input), error: false }; },
};
