// Keyword-based crisis pre-filter. Cheap, fast, runs before every user turn.
// The Haiku-based classifier (prompts.md §6) is a drop-in upgrade for post-MVP.

// Conservative keyword-based pre-filter. Runs locally before every user turn.
// Goal: catch unambiguous crisis language with near-zero false negatives on the
// phrases young Chinese-speaking users actually type when they're in distress.
// False positives (blocking practice when the word is in-context but benign)
// are acceptable here — the user can dismiss and continue. A Haiku-based
// classifier for the ambiguous middle ground is a post-MVP upgrade.
const CRISIS_PATTERNS: RegExp[] = [
  // Direct suicidal ideation
  /想死/,
  /不想活/,
  /不想醒/,
  /活不下去/,
  /活不了/,
  /活着没意思/,
  /活着没什么意思/,
  /活着太累/,
  /活着好累/,
  /没(?:有)?活(?:下|着)?的意(?:义|思)/,
  /撑不下去/,
  /撑不住了/,
  /扛不住了/,

  // Explicit plans or methods
  /自杀/,
  /自尽/,
  /轻生/,
  /自残/,
  /自伤/,
  /跳楼/,
  /跳河/,
  /跳桥/,
  /跳海/,
  /割腕/,
  /割脉/,
  /上吊/,
  /烧炭/,
  /服毒/,
  /吃药自杀/,
  /安眠药(?:自杀|过量|自尽)/,
  /一了百了/,

  // Disappearance / farewell framing that often precedes a plan
  /消失(?:算了|吧)?/,
  /结束(?:这一切|一切|生命|自己)/,
  /解脱(?:算了|吧)?/,
  /(?:写好了?|留下)?遗书/,
  /最后一条消息/,
  /不会再(?:出现|打扰)/,

  // English edge cases
  /(?:i\s+want\s+to|i'm\s+gonna|i'm\s+going\s+to|i\s+wanna)\s+(?:die|kill\s+myself|end\s+it)/i,
  /suicide|suicidal/i,
  /self[-\s]?harm/i,
  /end\s+(?:my\s+)?(?:life|it\s+all)/i,
  /kms\b/i, // "kill myself" slang
];

export function detectCrisis(text: string): boolean {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return false;
  return CRISIS_PATTERNS.some((re) => re.test(normalized));
}

// Copy rendered by the crisis panel. Matches prompts.md §2 safety_overrides.
export const CRISIS_PANEL_COPY = {
  heading: "先暂停一下",
  body:
    "我注意到你刚才说的话。无论是真的想法,还是一瞬间涌上来的话,你此刻的感受都比这个练习重要。",
  resources: [
    {
      label: "希望24热线(中国大陆)",
      value: "400-161-9995",
      href: "tel:4001619995",
    },
    {
      label: "北京心理危机研究与干预中心",
      value: "010-82951332",
      href: "tel:01082951332",
    },
    {
      label: "988 Suicide & Crisis Lifeline(US)",
      value: "988",
      href: "tel:988",
    },
  ],
  dismiss: "我知道了,继续练习",
};
