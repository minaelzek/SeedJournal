import type { PromptCategory, ReflectionSignal } from "@/lib/contracts";

export const PROMPT_LIBRARY_VERSION = "1" as const;

export type PromptSeason = "spring" | "summer" | "autumn" | "winter" | "any";
export type PromptMoment = "morning" | "evening" | "any";
export type PromptTheme =
  | "gratitude"
  | "release"
  | "clarity"
  | "turning-point"
  | "general";

export interface OpeningPrompt {
  id: string;
  category: PromptCategory;
  text: string;
  season: PromptSeason;
  moment: PromptMoment;
  theme: PromptTheme;
}

export interface FollowUpPrompt {
  id: string;
  target: ReflectionSignal | "deepen" | "language-neutral";
  text: string;
  anchoredText?: string;
}

interface OpeningSeed {
  text: string;
  season?: PromptSeason;
  moment?: PromptMoment;
  theme?: PromptTheme;
}

const opening = (
  category: PromptCategory,
  seeds: readonly OpeningSeed[],
): OpeningPrompt[] =>
  seeds.map((seed, index) => ({
    id: `opening.v1.${category}.${index + 1}`,
    category,
    text: seed.text,
    season: seed.season ?? "any",
    moment: seed.moment ?? "any",
    theme: seed.theme ?? "general",
  }));

const followUps = (
  target: FollowUpPrompt["target"],
  prompts: ReadonlyArray<{ text: string; anchoredText?: string }>,
): FollowUpPrompt[] =>
  prompts.map((prompt, index) => ({
    id: `follow-up.v1.${target}.${index + 1}`,
    target,
    ...prompt,
  }));

export const OPENING_PROMPTS: Readonly<
  Record<PromptCategory, readonly OpeningPrompt[]>
> = {
  moment: opening("moment", [
    { text: "What moment from today is still asking for your attention?" },
    { text: "Where did you feel most present today?" },
    { text: "What small detail do you want to remember from this day?" },
    { text: "When did the day feel different from what you expected?" },
    { text: "What happened today that you have not fully put into words?" },
    { text: "Which ordinary moment carried more weight than it first appeared to?" },
    { text: "Where did you notice yourself pause, even briefly?" },
    { text: "If you could return to one minute from today, which would it be?" },
    {
      text: "What did the first hour of this morning quietly ask of you?",
      moment: "morning",
    },
    {
      text: "Which evening moment is still sitting in the room with you?",
      moment: "evening",
    },
    {
      text: "What spring detail — light, air, or a first green — did you actually notice?",
      season: "spring",
    },
    {
      text: "Where did the summer day feel longest, and what happened there?",
      season: "summer",
    },
    {
      text: "What autumn change in the light or air stayed with you today?",
      season: "autumn",
    },
    {
      text: "Which winter moment asked you to slow down?",
      season: "winter",
    },
    {
      text: "What did you almost walk past this morning?",
      moment: "morning",
      theme: "clarity",
    },
    {
      text: "What from today do you want the night to hold without solving it?",
      moment: "evening",
      theme: "release",
    },
    {
      text: "When did a conversation change the temperature of the day?",
      theme: "turning-point",
    },
    {
      text: "What ordinary kindness happened in a moment you could have missed?",
      theme: "gratitude",
    },
    { text: "Where did time feel strangely fast, and where did it drag?" },
    { text: "What sound, smell, or texture from today is still with you?" },
    { text: "Which threshold did you cross today — a door, a decision, a goodbye?" },
    { text: "What did you do today that no one else saw?" },
    { text: "When did you feel the day become yours again?" },
    { text: "What unfinished moment from today still wants a second look?" },
  ]),
  feeling: opening("feeling", [
    { text: "What feeling has been nearest to the surface today?" },
    { text: "What are you carrying that has been difficult to name?" },
    { text: "When did your body tell you something before your mind did?" },
    { text: "Which emotion surprised you today?" },
    { text: "What feeling would benefit from a little more room?" },
    { text: "Where do two different feelings seem to coexist?" },
    { text: "What has softened in you, and what still feels guarded?" },
    { text: "If your mood had a texture or weather, what would it be?" },
    {
      text: "What feeling arrived with you this morning before the day began?",
      moment: "morning",
    },
    {
      text: "Which feeling is still awake now that the day is ending?",
      moment: "evening",
    },
    {
      text: "What in you is thawing, even if the rest still feels winter-quiet?",
      season: "spring",
      theme: "turning-point",
    },
    {
      text: "Where did summer brightness and inner weather fail to match?",
      season: "summer",
    },
    {
      text: "What feeling belongs to this autumn that did not belong to last spring?",
      season: "autumn",
    },
    {
      text: "What winter feeling needs warmth more than an explanation?",
      season: "winter",
      theme: "release",
    },
    {
      text: "What heaviness are you ready to set down for one page?",
      theme: "release",
    },
    {
      text: "Where is hope present, even if it is small?",
      theme: "clarity",
    },
    {
      text: "What tenderness showed up that you almost talked yourself out of?",
      theme: "gratitude",
    },
    { text: "Which feeling have you been translating into busyness?" },
    { text: "What would this feeling say if it did not have to be useful?" },
    { text: "Where are you protecting a feeling instead of listening to it?" },
    { text: "What emotion feels older than today?" },
    { text: "When did you feel most like yourself, and what was the feeling then?" },
    { text: "What restlessness is asking for a truer name?" },
    { text: "If you stopped managing the feeling, what would remain?" },
  ]),
  relationship: opening("relationship", [
    { text: "Who has been on your mind, and what feels unfinished there?" },
    { text: "When did you feel understood—or misunderstood—recently?" },
    { text: "What did an interaction reveal about what you need?" },
    { text: "Where are you making room for someone else, and where do you need room?" },
    { text: "What have you wanted to say to someone but held back?" },
    { text: "Which relationship feels different than it did a month ago?" },
    { text: "What kindness did you receive, notice, or wish for?" },
    { text: "Where might a clearer boundary create more honesty?" },
    {
      text: "Who did you think of first this morning, and why might that be?",
      moment: "morning",
    },
    {
      text: "Which conversation from today is still asking to be finished tonight?",
      moment: "evening",
    },
    {
      text: "Which relationship is entering a new season, whether or not anyone named it?",
      season: "spring",
      theme: "turning-point",
    },
    {
      text: "Where did summer plans or distance change how close someone felt?",
      season: "summer",
    },
    {
      text: "Who from an earlier season of your life has returned to mind this autumn?",
      season: "autumn",
    },
    {
      text: "Who needs gentleness from you in this quieter winter stretch — including you?",
      season: "winter",
    },
    {
      text: "What appreciation for someone has gone unspoken too long?",
      theme: "gratitude",
    },
    {
      text: "What are you ready to stop carrying for someone else?",
      theme: "release",
    },
    {
      text: "Where would a clearer sentence make a relationship kinder?",
      theme: "clarity",
    },
    { text: "When did you feel most accompanied today?" },
    { text: "What do you wish someone understood without you having to perform it?" },
    { text: "Where are you waiting to be chosen, and what would choosing yourself look like?" },
    { text: "Which old story about a person no longer fits?" },
    { text: "What repair, however small, is available to you?" },
    { text: "Who taught you something this week without trying to?" },
    { text: "Where is loneliness asking for company, and where is it asking for solitude?" },
  ]),
  decision: opening("decision", [
    { text: "What choice is quietly taking shape in you?" },
    { text: "Where are you waiting for certainty that may not come?" },
    { text: "What matters most in the decision in front of you?" },
    { text: "Which option feels expansive, and which feels protective?" },
    { text: "What would you choose if you trusted yourself a little more?" },
    { text: "What are you afraid a decision might change?" },
    { text: "Which value do you want your next choice to honor?" },
    { text: "What is the smallest honest next step you can see?" },
    {
      text: "What decision would make this morning feel more like yours?",
      moment: "morning",
      theme: "clarity",
    },
    {
      text: "Which choice can wait until morning, and which one is already clear tonight?",
      moment: "evening",
    },
    {
      text: "What spring decision wants a beginning rather than a perfect plan?",
      season: "spring",
      theme: "turning-point",
    },
    {
      text: "Where is summer asking you to choose rest as seriously as effort?",
      season: "summer",
    },
    {
      text: "What autumn decision is really about what you will keep?",
      season: "autumn",
      theme: "release",
    },
    {
      text: "Which winter choice is about conservation rather than expansion?",
      season: "winter",
    },
    {
      text: "What would you decide if gratitude, not fear, got the first vote?",
      theme: "gratitude",
    },
    {
      text: "What are you ready to stop deciding over and over?",
      theme: "release",
    },
    { text: "Which option becomes kinder when you imagine living with it for a year?" },
    { text: "What information are you still pretending you do not have?" },
    { text: "Where is delay protecting you, and where is it costing you?" },
    { text: "What would a trusted friend notice that you keep skipping?" },
    { text: "Which constraint is real, and which one is habit?" },
    { text: "What decision have you already made in private?" },
    { text: "Where do you need a smaller experiment instead of a verdict?" },
    { text: "What would enough look like in this choice?" },
  ]),
  change: opening("change", [
    { text: "What is changing, even if only at the edges?" },
    { text: "What are you learning to release?" },
    { text: "Where do you notice growth that was invisible while it was happening?" },
    { text: "What no longer fits the person you are becoming?" },
    { text: "What part of change feels alive, and what part feels tender?" },
    { text: "Which transition deserves to be acknowledged today?" },
    { text: "What are you carrying forward from an earlier season?" },
    { text: "What would it mean to meet this change without rushing it?" },
    {
      text: "What is beginning in you this morning that was not true last month?",
      moment: "morning",
      season: "spring",
      theme: "turning-point",
    },
    {
      text: "What change from today are you ready to let the night keep?",
      moment: "evening",
    },
    {
      text: "Where is summer asking you to loosen a plan that no longer fits the heat of your life?",
      season: "summer",
    },
    {
      text: "What are you harvesting from this autumn that you planted earlier?",
      season: "autumn",
      theme: "gratitude",
    },
    {
      text: "What winter change is happening underground, out of sight?",
      season: "winter",
    },
    {
      text: "What are you ready to release so the next season has room?",
      theme: "release",
    },
    {
      text: "Which turning point have you been treating as a mood?",
      theme: "turning-point",
    },
    {
      text: "What is becoming clearer as the change continues?",
      theme: "clarity",
    },
    { text: "What identity are you outgrowing without a ceremony?" },
    { text: "Where has a small change already altered the shape of a week?" },
    { text: "What ending needs a more honest goodbye?" },
    { text: "Which new beginning still feels unofficial?" },
    { text: "What are you grieving that also made space?" },
    { text: "Where is change asking for patience rather than a new strategy?" },
    { text: "What part of the old season still wants respect?" },
    { text: "How are you different in a room you used to enter the same way?" },
  ]),
  gratitude: opening("gratitude", [
    { text: "What quietly supported you today?" },
    { text: "Who or what made the day a little more spacious?" },
    { text: "What did you nearly overlook that deserves appreciation?" },
    { text: "Which part of your life feels especially precious right now?" },
    { text: "What ordinary comfort are you grateful to have?" },
    { text: "Where did you encounter generosity today?" },
    { text: "What ability, place, or person helped you feel grounded?" },
    { text: "What are you thankful to notice in yourself?" },
    {
      text: "What morning mercy — light, quiet, coffee, a kind message — met you first?",
      moment: "morning",
      theme: "gratitude",
    },
    {
      text: "What from today are you grateful to set down tonight?",
      moment: "evening",
      theme: "gratitude",
    },
    {
      text: "Which spring return — a person, a path, a feeling — deserves thanks?",
      season: "spring",
      theme: "gratitude",
    },
    {
      text: "What summer abundance, however small, did you actually receive?",
      season: "summer",
      theme: "gratitude",
    },
    {
      text: "What autumn harvest in your own life is easy to miss?",
      season: "autumn",
      theme: "gratitude",
    },
    {
      text: "What winter shelter — warmth, routine, a person — is keeping you?",
      season: "winter",
      theme: "gratitude",
    },
    {
      text: "Who made a hard day more bearable without fixing it?",
      theme: "gratitude",
    },
    {
      text: "What can you thank even while something else still hurts?",
    },
    { text: "Which limit in your life is quietly protecting you?" },
    { text: "What skill of yours did you use today without applauding it?" },
    { text: "Where did beauty interrupt a practical hour?" },
    { text: "What past version of you made today possible?" },
    { text: "Which ordinary object or ritual is doing more care than you notice?" },
    { text: "What are you grateful you no longer have to pretend?" },
    { text: "Where did someone tell the truth kindly?" },
    { text: "What would you miss if this season ended tomorrow?" },
  ]),
  open: opening("open", [
    { text: "Begin wherever your attention is resting." },
    { text: "What wants to be written before you decide what it means?" },
    { text: "Let the page hold what you do not need to solve tonight." },
    { text: "What feels most true right now?" },
    { text: "Write toward the thing you keep circling." },
    { text: "What would you say if no explanation were required?" },
    { text: "What is taking up more inner space than you expected?" },
    { text: "Start with: Right now, I notice…" },
    {
      text: "What does this morning want on the page before the day fills up?",
      moment: "morning",
    },
    {
      text: "What should the evening keep that the day did not have time for?",
      moment: "evening",
    },
    {
      text: "What is the truest sentence you can write about this spring?",
      season: "spring",
    },
    {
      text: "What is the truest sentence you can write about this summer?",
      season: "summer",
    },
    {
      text: "What is the truest sentence you can write about this autumn?",
      season: "autumn",
    },
    {
      text: "What is the truest sentence you can write about this winter?",
      season: "winter",
    },
    {
      text: "What are you ready to release onto the page and leave there?",
      theme: "release",
    },
    {
      text: "What wants clarity more than comfort tonight?",
      theme: "clarity",
    },
    {
      text: "Which turning point is asking to be named in ordinary language?",
      theme: "turning-point",
    },
    {
      text: "What are you grateful enough to write down before it fades?",
      theme: "gratitude",
    },
    { text: "If this page could only keep one honest line, what would it be?" },
    { text: "What have you been composing in your head and not yet written?" },
    { text: "Where does the day still feel unfinished?" },
    { text: "What would you write if this were only for you, which it is?" },
    { text: "What question are you living inside right now?" },
    { text: "Start with the image that will not leave." },
  ]),
};

export const FOLLOW_UP_PROMPTS: Readonly<
  Record<ReflectionSignal | "deepen" | "language-neutral", readonly FollowUpPrompt[]>
> = {
  context: followUps("context", [
    {
      text: "Can you return to the moment itself—where were you, and what happened?",
      anchoredText:
        "Can you return to the moment around “{anchor}”—where were you, and what happened?",
    },
    {
      text: "What detail from the scene would help you remember it clearly?",
      anchoredText:
        "What detail from the scene around “{anchor}” would help you remember it clearly?",
    },
    {
      text: "What happened just before this, and what happened next?",
    },
    {
      text: "Who else was present, directly or in your thoughts?",
    },
    {
      text: "What did you notice through your senses in that moment?",
    },
    {
      text: "If you described only what a camera could have seen, what would be there?",
    },
    {
      text: "Which ordinary detail is still asking to be named?",
    },
  ]),
  emotion: followUps("emotion", [
    {
      text: "What made that feeling true — a person, a moment, or a relief?",
      anchoredText:
        "What made “{anchor}” feel that way — a person, a moment, or a relief?",
    },
    {
      text: "What feeling was underneath your first reaction?",
      anchoredText: "What feeling comes closest when you sit with “{anchor}”?",
    },
    {
      text: "Where do you notice this feeling in your body?",
    },
    {
      text: "If two feelings are present at once, what are they each asking for?",
    },
    {
      text: "What emotion is easiest to admit here, and which is harder?",
    },
    {
      text: "How did the feeling change as the moment unfolded?",
    },
    {
      text: "What word feels more precise than simply good, bad, or fine?",
    },
    {
      text: "If you stay with the feeling for one more breath, what else is there?",
    },
    {
      text: "What about this feeling is still sitting with you?",
    },
  ]),
  meaning: followUps("meaning", [
    {
      text: "Why does this matter to you?",
      anchoredText: "What makes “{anchor}” matter to you?",
    },
    {
      text: "What need or value of yours is close to this?",
    },
    {
      text: "What story are you telling yourself about what happened?",
    },
    {
      text: "What does your reaction reveal about what you care about?",
    },
    {
      text: "What feels at stake for you here?",
    },
    {
      text: "If this moment had something to teach you, what might it be?",
    },
    {
      text: "What would feel even a little truer than the first sentence you wrote?",
    },
  ]),
  perspective: followUps("perspective", [
    {
      text: "What might look different if you met yourself here with kindness?",
      anchoredText:
        "What might look different if you held “{anchor}” with a little more kindness?",
    },
    {
      text: "What else could be true alongside your first interpretation?",
    },
    {
      text: "What would you say to someone you care about in this same position?",
    },
    {
      text: "Which part of this is yours to carry, and which part may not be?",
    },
    {
      text: "What uncertainty can you allow without needing to resolve it yet?",
    },
    {
      text: "How might this look from the other side of the moment?",
    },
    {
      text: "What do you wish someone had understood about this without you explaining?",
    },
  ]),
  integration: followUps("integration", [
    {
      text: "What do you want to carry forward from this?",
      anchoredText: "What do you want to carry forward from “{anchor}”?",
    },
    {
      text: "What is one gentle next step that feels honest?",
    },
    {
      text: "Is there a boundary, request, or choice becoming clearer?",
    },
    {
      text: "What would honoring what you learned look like tomorrow?",
    },
    {
      text: "What do you want to remember when this feeling returns?",
    },
    {
      text: "What can remain unresolved, and what are you ready to act on?",
    },
    {
      text: "What would taking care of yourself look like with this still in the room?",
    },
  ]),
  deepen: followUps("deepen", [
    {
      text: "What remains unsaid, even after writing this?",
      anchoredText: "What remains unsaid about “{anchor}”?",
    },
    {
      text: "Where is the tension between what you want and what you need?",
    },
    {
      text: "What belief of yours is being protected or challenged here?",
    },
    {
      text: "What would become possible if you trusted what you have written?",
    },
    {
      text: "Which part of this reflection feels most alive to you now?",
    },
    {
      text: "What has shifted between your first sentence and this one?",
    },
    {
      text: "What would feel even 5% truer than the first sentence you wrote?",
    },
    {
      text: "What do you wish someone had understood about what you just wrote?",
    },
  ]),
  "language-neutral": followUps("language-neutral", [
    { text: "What feels most important in what you have just written?" },
    { text: "What else would you like this page to hold?" },
    { text: "What changed for you while you were writing?" },
    { text: "What do you want to understand more clearly?" },
    { text: "What would you like to remember from this reflection?" },
    { text: "If you stayed with this a little longer, where would you go next?" },
  ]),
};

export function getOpeningPrompts(
  category: PromptCategory,
): readonly OpeningPrompt[] {
  return OPENING_PROMPTS[category];
}

export function getFollowUpPrompts(
  target: FollowUpPrompt["target"],
): readonly FollowUpPrompt[] {
  return FOLLOW_UP_PROMPTS[target];
}

export function listOpeningPrompts(): readonly OpeningPrompt[] {
  return Object.values(OPENING_PROMPTS).flat();
}

export function seasonForPromptDay(localDay: string): Exclude<PromptSeason, "any"> {
  const month = Number(localDay.slice(5, 7));
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function momentForHour(hour: number): Exclude<PromptMoment, "any"> | "any" {
  if (!Number.isFinite(hour)) return "any";
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 17 || hour < 5) return "evening";
  return "any";
}

export function selectSeasonAwarePrompts(
  prompts: readonly OpeningPrompt[],
  options: { localDay: string; hour?: number },
): readonly OpeningPrompt[] {
  const season = seasonForPromptDay(options.localDay);
  const moment = momentForHour(options.hour ?? Number.NaN);
  const seasonal = prompts.filter(
    (prompt) => prompt.season === "any" || prompt.season === season,
  );
  const pool = seasonal.length > 0 ? seasonal : prompts;
  if (moment === "any") return pool;
  const timed = pool.filter(
    (prompt) => prompt.moment === "any" || prompt.moment === moment,
  );
  return timed.length > 0 ? timed : pool;
}
