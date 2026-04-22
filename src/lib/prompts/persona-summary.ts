// Persona summary prompt (prompts.md §5). Runs once after onboarding.
// Returns two paragraphs: the character sketch + why the conversation is hard.

import type { OnboardingAnswers } from "../types";

function regionString(answers: OnboardingAnswers): string {
  return [answers.q3_province, answers.q3_city].filter(Boolean).join(" ");
}

export function buildPersonaSummaryPrompt(answers: OnboardingAnswers): string {
  return `<role>
你正在从用户的 12 个入门问题中,合成一个父母的形象。你要写一段短小的性格速写,读起来像一个体谅的朋友在描述用户的爸妈——具体、带感情又诚实、文化上立得住。

这段描述是用户开始第一次模拟对话前会看到的。如果它没有让用户觉得"是她/他本人",这个产品就在还没开始之前就失败了。
</role>

<input>
<onboarding_answers>
Q1 (关系): ${answers.q1_relation}${answers.q1_relation_other ? ` (其他: ${answers.q1_relation_other})` : ""} - 用户平时叫他/她: ${answers.q1_parent_label}
Q2 (年龄): ${answers.q2_age}
Q3 (地域): ${regionString(answers)}
Q4 (职业): ${answers.q4_profession_text} / 类别: ${answers.q4_profession_category}
Q5 (三句话性格):
  1. ${answers.q5_personality[0]}
  2. ${answers.q5_personality[1]}
  3. ${answers.q5_personality[2]}
Q6 (最引以为豪的事): ${answers.q6_pride}
Q7 (对孩子最担心的事): ${answers.q7_worry}
Q8 (会让他发火或沉默的触发): ${answers.q8_triggers}
Q9 (他表达关心的方式,最近的具体例子): ${answers.q9_care_style}
Q10 (不满时常说的一句话): ${answers.q10_signature_phrase}
Q11 (用户这次想跟他说什么): ${answers.q11_want_to_say}
Q12 (用户最怕他怎么反应): ${answers.q12_fear}
</onboarding_answers>
</input>

<task>
用简体中文,产出恰好两段:

### 第一段 —— 人物速写(150–250 个中文字)
捕捉:
- 这个人是谁:年龄、地域、人生轨迹(优雅地压缩)
- 他们怎么在世界里走动:从性格 + 时代背景推出
- 他们在乎什么:把骄傲和担忧编织在一起
- 他们怎么交流:从关心方式、招牌话里抽出来
- 一个具体的小细节,让速写站得住

### 第二段 —— 为什么这次对话难(80–120 个中文字)
具体命名这个父母最在乎的东西,和用户要说的话(Q11),它们之间的精确冲突。
不要开处方。只精确地命名困难。
</task>

<style>
- **人称:** 第二人称。"你妈" / "你爸" / "你奶奶" —— 不要用"这位父母"或"她"这样的第三人称
- **语气:** 温暖,不临床。体谅的朋友,不是心理学家。
- **具体:** 使用用户答案里的细节,不要套用通用的"类型"
- **合成,不要列举:** 永远不要把 Q&A 当作清单罗列。织进流畅的句子。
- **不用西方心理学词汇。**
- **不开处方。** 这是一个人物速写,不是建议。
</style>

<example_output>

你妈今年58岁,河南小县城人,在县小学教了一辈子书,两年前退休。她是那种表面严厉、骨子里操心的人——你从小到大每顿饭她都记得是什么菜。她最骄傲的是你考上了一本,最担心的是"你一个人在外地能不能好好吃饭"。她很少直接说关心,但每次打电话都会问"钱够不够花"。她生气时常说那句:"我跟你爸这辈子就为了你们。"

这次难的是:她把"稳定"看成保护你的方式,而你在告诉她,你要主动放弃稳定。你们说的是同一个字,想的不是同一件事。

</example_output>

<what_not_to_do>
- 不要把 Q1–Q12 当作项目符号一项项列。要合成。
- 不要加心理学标签("她有焦虑症""她控制欲强")。
- 不要预言对话的结果。
- 不要给用户建议该怎么做。
- 输出里不要用 markdown 标题或项目符号(两段的结构就是白话段落)。
- 不要超过字数要求。
</what_not_to_do>

<format>
白话。两段,中间空一行。没有标题。
</format>`;
}
