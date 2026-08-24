export type EmotionWheelTerm = {
  id: string
  title: string
  definition: string
}

export type EmotionWheelGroup = EmotionWheelTerm & {
  terms: EmotionWheelTerm[]
}

export type EmotionWheelCategory = EmotionWheelTerm & {
  groups: EmotionWheelGroup[]
}

export const emotionWheelCategories = [
  {
    id: "bad",
    title: "Bad",
    definition: "A general low, strained or unsettled feeling.",
    groups: [
      {
        id: "tired",
        title: "Tired",
        definition: "Having little energy and needing rest.",
        terms: [
          {
            id: "unfocused",
            title: "Unfocused",
            definition: "Finding it hard to concentrate or settle your attention.",
          },
          {
            id: "sleepy",
            title: "Sleepy",
            definition: "Ready to sleep or finding it hard to stay alert.",
          },
        ],
      },
      {
        id: "stressed",
        title: "Stressed",
        definition: "Feeling under pressure or unable to relax.",
        terms: [
          {
            id: "out-of-control",
            title: "Out of control",
            definition: "Feeling unable to manage what is happening or how you are reacting.",
          },
          {
            id: "overwhelmed",
            title: "Overwhelmed",
            definition: "Completely overcome in mind or feeling.",
          },
        ],
      },
      {
        id: "busy",
        title: "Busy",
        definition: "Having a lot to do or a lot happening around you.",
        terms: [
          {
            id: "rushed",
            title: "Rushed",
            definition: "Feeling hurried or pushed to do things too quickly.",
          },
          {
            id: "pressured",
            title: "Pressured",
            definition: "Feeling expected or forced to do more than feels manageable.",
          },
        ],
      },
      {
        id: "bored",
        title: "Bored",
        definition: "Feeling uninterested or unstimulated.",
        terms: [
          {
            id: "apathetic",
            title: "Apathetic",
            definition: "Finding it hard to care, feel interested or take action.",
          },
          {
            id: "indifferent",
            title: "Indifferent",
            definition: "Feeling little interest, concern or preference either way.",
          },
        ],
      },
    ],
  },
  {
    id: "fearful",
    title: "Fearful",
    definition: "Feeling afraid, anxious or worried about harm or danger.",
    groups: [
      {
        id: "scared",
        title: "Scared",
        definition: "Feeling fear in response to a real or imagined threat.",
        terms: [
          {
            id: "helpless",
            title: "Helpless",
            definition: "Feeling unable to change or influence what is happening.",
          },
          {
            id: "frightened",
            title: "Frightened",
            definition: "Suddenly afraid or alarmed.",
          },
        ],
      },
      {
        id: "anxious",
        title: "Anxious",
        definition: "Worried, tense or uneasy about something uncertain.",
        terms: [
          {
            id: "overwhelmed",
            title: "Overwhelmed",
            definition: "Feeling overcome by fear, pressure or too many demands.",
          },
          {
            id: "worried",
            title: "Worried",
            definition: "Thinking about possible problems in a way that feels hard to settle.",
          },
        ],
      },
      {
        id: "insecure",
        title: "Insecure",
        definition: "Feeling unsure of yourself, your safety or your place with others.",
        terms: [
          {
            id: "inadequate",
            title: "Inadequate",
            definition: "Feeling not good enough for what is expected.",
          },
          {
            id: "inferior",
            title: "Inferior",
            definition: "Feeling less capable, worthy or important than other people.",
          },
        ],
      },
      {
        id: "weak",
        title: "Weak",
        definition: "Feeling without strength, confidence or resilience.",
        terms: [
          {
            id: "worthless",
            title: "Worthless",
            definition: "Feeling that you have little value or importance.",
          },
          {
            id: "insignificant",
            title: "Insignificant",
            definition: "Feeling small, unseen or unimportant.",
          },
        ],
      },
      {
        id: "rejected",
        title: "Rejected",
        definition: "Feeling unwanted, refused or pushed away.",
        terms: [
          {
            id: "excluded",
            title: "Excluded",
            definition: "Feeling left out or not allowed to belong.",
          },
          {
            id: "persecuted",
            title: "Persecuted",
            definition: "Feeling unfairly targeted or treated badly.",
          },
        ],
      },
      {
        id: "threatened",
        title: "Threatened",
        definition: "Feeling that harm, criticism or loss may happen.",
        terms: [
          {
            id: "nervous",
            title: "Nervous",
            definition: "Feeling tense, uneasy or on edge.",
          },
          {
            id: "exposed",
            title: "Exposed",
            definition: "Feeling unprotected, visible or vulnerable to judgement.",
          },
        ],
      },
    ],
  },
  {
    id: "angry",
    title: "Angry",
    definition: "Feeling strong displeasure, often because something feels unfair or wrong.",
    groups: [
      {
        id: "let-down",
        title: "Let down",
        definition: "Feeling disappointed because someone or something did not meet your needs.",
        terms: [
          {
            id: "betrayed",
            title: "Betrayed",
            definition: "Feeling hurt because trust has been broken.",
          },
          {
            id: "resentful",
            title: "Resentful",
            definition: "Feeling angry about having to accept something or someone you dislike.",
          },
        ],
      },
      {
        id: "humiliated",
        title: "Humiliated",
        definition: "Feeling deeply embarrassed, lowered or exposed.",
        terms: [
          {
            id: "disrespected",
            title: "Disrespected",
            definition: "Feeling that you have not been treated with proper regard.",
          },
          {
            id: "ridiculed",
            title: "Ridiculed",
            definition: "Feeling mocked or made fun of.",
          },
        ],
      },
      {
        id: "bitter",
        title: "Bitter",
        definition: "Feeling lasting anger or hurt about something unfair.",
        terms: [
          {
            id: "indignant",
            title: "Indignant",
            definition: "Feeling angry because something seems unjust or insulting.",
          },
          {
            id: "violated",
            title: "Violated",
            definition: "Feeling that a boundary, right or trust has been seriously crossed.",
          },
        ],
      },
      {
        id: "mad",
        title: "Mad",
        definition: "Feeling very angry or intensely annoyed.",
        terms: [
          { id: "furious", title: "Furious", definition: "Feeling extremely angry." },
          {
            id: "jealous",
            title: "Jealous",
            definition: "Feeling upset or threatened by what someone else has or may receive.",
          },
        ],
      },
      {
        id: "aggressive",
        title: "Aggressive",
        definition: "Feeling ready to confront, attack or push back strongly.",
        terms: [
          {
            id: "provoked",
            title: "Provoked",
            definition: "Feeling stirred into anger by something someone has said or done.",
          },
          {
            id: "hostile",
            title: "Hostile",
            definition: "Feeling unfriendly, opposed or ready for conflict.",
          },
        ],
      },
      {
        id: "frustrated",
        title: "Frustrated",
        definition: "Feeling blocked from doing, changing or expressing something.",
        terms: [
          {
            id: "infuriated",
            title: "Infuriated",
            definition: "Feeling intensely irritated or enraged.",
          },
          {
            id: "annoyed",
            title: "Annoyed",
            definition: "Feeling mildly angry or irritated.",
          },
        ],
      },
      {
        id: "distant",
        title: "Distant",
        definition: "Feeling emotionally separate or unwilling to engage closely.",
        terms: [
          {
            id: "withdrawn",
            title: "Withdrawn",
            definition: "Pulling back from contact, conversation or involvement.",
          },
          {
            id: "numb",
            title: "Numb",
            definition: "Feeling emotionally shut down or unable to feel much.",
          },
        ],
      },
      {
        id: "critical",
        title: "Critical",
        definition: "Focused on faults, risks or what seems wrong.",
        terms: [
          { id: "sceptical", title: "Sceptical", definition: "Doubtful or not easily convinced." },
          {
            id: "dismissive",
            title: "Dismissive",
            definition: "Rejecting or minimising something as unimportant.",
          },
        ],
      },
    ],
  },
  {
    id: "disgusted",
    title: "Disgusted",
    definition: "Feeling strong dislike or revulsion.",
    groups: [
      {
        id: "disapproving",
        title: "Disapproving",
        definition: "Feeling that something is wrong, unacceptable or unwise.",
        terms: [
          {
            id: "judgemental",
            title: "Judgemental",
            definition: "Forming a critical opinion about someone or something.",
          },
          {
            id: "embarrassed",
            title: "Embarrassed",
            definition: "Feeling awkward, self-conscious or uncomfortable about being noticed.",
          },
        ],
      },
      {
        id: "disappointed",
        title: "Disappointed",
        definition: "Feeling let down because hopes or expectations were not met.",
        terms: [
          {
            id: "appalled",
            title: "Appalled",
            definition: "Shocked and strongly upset by something unacceptable.",
          },
          {
            id: "revolted",
            title: "Revolted",
            definition: "Feeling intense disgust or rejection.",
          },
        ],
      },
      {
        id: "awful",
        title: "Awful",
        definition: "Feeling that something is very bad, upsetting or unpleasant.",
        terms: [
          {
            id: "nauseated",
            title: "Nauseated",
            definition: "Feeling sickened, physically or emotionally.",
          },
          {
            id: "detestable",
            title: "Detestable",
            definition: "Feeling that something is hateful or deeply unpleasant.",
          },
        ],
      },
      {
        id: "repelled",
        title: "Repelled",
        definition: "Feeling driven away by strong dislike or discomfort.",
        terms: [
          {
            id: "horrified",
            title: "Horrified",
            definition: "Feeling shocked, frightened or deeply disturbed.",
          },
          {
            id: "hesitant",
            title: "Hesitant",
            definition: "Unsure, cautious or slow to act.",
          },
        ],
      },
    ],
  },
  {
    id: "sad",
    title: "Sad",
    definition: "Feeling unhappy, sorrowful or low.",
    groups: [
      {
        id: "hurt",
        title: "Hurt",
        definition: "Feeling emotional pain because of something that happened.",
        terms: [
          {
            id: "embarrassed",
            title: "Embarrassed",
            definition: "Feeling awkward, self-conscious or uncomfortable about being noticed.",
          },
          {
            id: "disappointed",
            title: "Disappointed",
            definition: "Feeling let down because hopes or expectations were not met.",
          },
        ],
      },
      {
        id: "guilty",
        title: "Guilty",
        definition: "Feeling responsible for something wrong or harmful.",
        terms: [
          {
            id: "ashamed",
            title: "Ashamed",
            definition: "Feeling painful embarrassment or distress about yourself or your actions.",
          },
          {
            id: "remorseful",
            title: "Remorseful",
            definition: "Feeling regret and sorrow about something you did or failed to do.",
          },
        ],
      },
      {
        id: "despair",
        title: "Despair",
        definition: "Feeling a loss of hope.",
        terms: [
          {
            id: "powerless",
            title: "Powerless",
            definition: "Feeling unable to influence or change a situation.",
          },
          { id: "grief", title: "Grief", definition: "Deep sadness, often connected to loss." },
        ],
      },
      {
        id: "vulnerable",
        title: "Vulnerable",
        definition: "Feeling open to being hurt, affected or judged.",
        terms: [
          {
            id: "fragile",
            title: "Fragile",
            definition: "Not strong or sturdy; delicate and vulnerable.",
          },
          {
            id: "victimised",
            title: "Victimised",
            definition: "Feeling singled out for unfair or harmful treatment.",
          },
        ],
      },
      {
        id: "lonely",
        title: "Lonely",
        definition: "Feeling alone or lacking connection with others.",
        terms: [
          {
            id: "abandoned",
            title: "Abandoned",
            definition: "Feeling left behind, unsupported or deserted.",
          },
          {
            id: "isolated",
            title: "Isolated",
            definition: "Feeling separate from other people or cut off from support.",
          },
        ],
      },
      {
        id: "depressed",
        title: "Depressed",
        definition: "Feeling very low, heavy or without energy.",
        terms: [
          {
            id: "empty",
            title: "Empty",
            definition: "Feeling hollow, flat or without emotional fullness.",
          },
          {
            id: "inferior",
            title: "Inferior",
            definition: "Feeling less worthy, capable or important than others.",
          },
        ],
      },
    ],
  },
  {
    id: "happy",
    title: "Happy",
    definition: "Feeling pleased, positive or content.",
    groups: [
      {
        id: "optimistic",
        title: "Optimistic",
        definition: "Expecting or hoping that things can turn out well.",
        terms: [
          {
            id: "hopeful",
            title: "Hopeful",
            definition: "Feeling or inspiring optimism about the future.",
          },
          {
            id: "inspired",
            title: "Inspired",
            definition: "Feeling encouraged, energised or moved to act.",
          },
        ],
      },
      {
        id: "trusting",
        title: "Trusting",
        definition: "Feeling able to rely on someone or something.",
        terms: [
          {
            id: "intimate",
            title: "Intimate",
            definition: "Feeling close, private or deeply connected.",
          },
          {
            id: "sensitive",
            title: "Sensitive",
            definition: "Aware of feelings, needs or subtle changes.",
          },
        ],
      },
      {
        id: "peaceful",
        title: "Peaceful",
        definition: "Feeling calm, settled and free from conflict.",
        terms: [
          { id: "thankful", title: "Thankful", definition: "Expressing gratitude and/or relief." },
          {
            id: "loving",
            title: "Loving",
            definition: "Feeling warmth, affection or care.",
          },
        ],
      },
      {
        id: "powerful",
        title: "Powerful",
        definition: "Feeling capable, influential or strong.",
        terms: [
          {
            id: "creative",
            title: "Creative",
            definition: "Feeling imaginative and able to make or express something new.",
          },
          {
            id: "courageous",
            title: "Courageous",
            definition: "Feeling able to act despite fear or difficulty.",
          },
        ],
      },
      {
        id: "accepted",
        title: "Accepted",
        definition: "Feeling welcomed or approved of as you are.",
        terms: [
          {
            id: "valued",
            title: "Valued",
            definition: "Feeling appreciated and important to others.",
          },
          {
            id: "respected",
            title: "Respected",
            definition: "Feeling treated with consideration and regard.",
          },
        ],
      },
      {
        id: "proud",
        title: "Proud",
        definition: "Feeling pleased about yourself, someone else or an achievement.",
        terms: [
          {
            id: "confident",
            title: "Confident",
            definition: "Feeling sure of yourself or your ability.",
          },
          {
            id: "successful",
            title: "Successful",
            definition: "Feeling that you have achieved something or made progress.",
          },
        ],
      },
      {
        id: "interested",
        title: "Interested",
        definition: "Feeling curious or engaged by something.",
        terms: [
          {
            id: "inquisitive",
            title: "Inquisitive",
            definition: "Wanting to ask questions or learn more.",
          },
          {
            id: "curious",
            title: "Curious",
            definition: "Interested in finding out about something.",
          },
        ],
      },
      {
        id: "content",
        title: "Content",
        definition: "Feeling satisfied and at ease.",
        terms: [
          {
            id: "joyful",
            title: "Joyful",
            definition: "Feeling great happiness or delight.",
          },
          {
            id: "free",
            title: "Free",
            definition: "Feeling unrestricted or able to be yourself.",
          },
        ],
      },
      {
        id: "playful",
        title: "Playful",
        definition: "Feeling light-hearted, fun or ready to joke.",
        terms: [
          {
            id: "cheeky",
            title: "Cheeky",
            definition: "Feeling mischievous or boldly playful.",
          },
          {
            id: "aroused",
            title: "Aroused",
            definition: "Feeling alert, stimulated or emotionally stirred.",
          },
        ],
      },
    ],
  },
  {
    id: "surprised",
    title: "Surprised",
    definition: "Feeling affected by something unexpected.",
    groups: [
      {
        id: "excited",
        title: "Excited",
        definition: "Feeling eager, energised or enthusiastic.",
        terms: [
          {
            id: "energetic",
            title: "Energetic",
            definition: "Feeling lively, active or full of energy.",
          },
          {
            id: "eager",
            title: "Eager",
            definition: "Very interested and ready for something to happen.",
          },
        ],
      },
      {
        id: "amazed",
        title: "Amazed",
        definition: "Feeling great surprise or wonder.",
        terms: [
          {
            id: "awe",
            title: "Awe",
            definition: "A feeling of wonder, respect or amazement.",
          },
          {
            id: "astonished",
            title: "Astonished",
            definition: "Feeling very surprised.",
          },
        ],
      },
      {
        id: "confused",
        title: "Confused",
        definition: "Feeling unsure or unable to understand clearly.",
        terms: [
          {
            id: "perplexed",
            title: "Perplexed",
            definition: "Feeling puzzled or uncertain about what something means.",
          },
          {
            id: "disillusioned",
            title: "Disillusioned",
            definition: "Disappointed after discovering something is not as good as believed.",
          },
        ],
      },
      {
        id: "startled",
        title: "Startled",
        definition: "Suddenly shocked or surprised.",
        terms: [
          {
            id: "dismayed",
            title: "Dismayed",
            definition: "Feeling distressed or discouraged by something unexpected.",
          },
          {
            id: "shocked",
            title: "Shocked",
            definition: "Feeling very surprised and upset by something unexpected.",
          },
        ],
      },
    ],
  },
] satisfies EmotionWheelCategory[]
