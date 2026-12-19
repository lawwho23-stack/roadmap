export type Language = "en" | "my";

export type LevelTranslation = {
  title: string;
  subtitle: string;
  estimatedTime: string;
  difficultyRange: string;
  dimensionLabel: string;
  description: string;
  experienceNote: string;
  whatIBuilt: string;
};

export type UiCopy = {
  nav: {
    level01: string;
    level02: string;
    level03: string;
    allResources: string;
    stepsLabel: string;
    contact: string;
    journey: string;
    resources: string;
    levelShort: [string, string, string];
  };
  hero: {
    eyebrow: string;
    headlineTop: string;
    headlineBottom: string;
    authorIntro: string;
    statLevels: string;
    statSources: string;
    statFree: string;
    statLocal: string;
    ctaPrimary: string;
    ctaSecondary: string;
    scrollCue: string;
  };
  privacy: {
    badge: string;
    short: string;
    full: string;
  };
  warp: {
    eyebrow: string;
    title: string;
    subtitle: string;
    progressLabel: string;
    altitudeLabel: string;
    zones: [string, string, string];
  };
  hud: {
    levelShort: [string, string, string];
    roadmapPath: string;
    allResources: string;
    completeLabel: string;
    stepsWord: string;
    reset: string;
  };
  level: {
    levelPrefix: string;
    completedOf: (completed: number, total: number) => string;
    myExperience: string;
    whatIBuilt: string;
  };
  step: {
    stepPrefix: string;
    free: string;
    whatYouLearn: string;
    authorNoteToggle: string;
    personalNoteHeading: string;
    whyThisSourceHeading: string;
    overviewHeading: string;
    openResource: string;
    save: string;
    saved: string;
    markComplete: string;
    completed: string;
    formats: Record<"video" | "article" | "documentation" | "course" | "website", string>;
    difficulties: Record<"beginner" | "intermediate" | "advanced", string>;
  };
  explorer: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    difficultyLabel: string;
    formatLabel: string;
    statusLabel: string;
    all: string;
    saved: string;
    incomplete: string;
    completed: string;
    showingCount: (shown: number, total: number) => string;
    clearFilters: string;
    clearSearch: string;
    emptyTitle: string;
    emptyDescription: string;
    levelStepTag: (levelCode: string, stepCode: string) => string;
  };
  menu: {
    open: string;
    close: string;
    title: string;
    description: string;
    navHeading: string;
    progressHeading: string;
    linksHeading: string;
  };
  journey: {
    eyebrow: string;
    title: string;
    subtitle: string;
    zones: [string, string, string];
    stepsCount: (count: number) => string;
    openChapter: string;
  };
  chapter: {
    label: string;
    zoneLabel: string;
    notesToggle: string;
    stepsHeading: string;
    progressLabel: string;
  };
  stepRow: {
    showDetails: (title: string) => string;
    saveStep: (title: string) => string;
    removeSaved: (title: string) => string;
  };
  festive: {
    toggleLabel: string;
    toggleOn: string;
    toggleOff: string;
    greeting: (year: number) => string;
    countdown: (days: number) => string;
    christmasDay: string;
    newYear: (year: number) => string;
    sleighHint: string;
    footer: string;
  };
  footer: {
    tagline: string;
    backToPortal: string;
    contactLabel: string;
    contactHandle: string;
    contactUrl: string;
    githubUrl: string;
    githubShort: string;
    starOnGithub: string;
  };
  levels: Record<string, LevelTranslation>;
};

export const UI_COPY: Record<Language, UiCopy> = {
  en: {
    nav: {
      level01: "Level 01",
      level02: "Level 02",
      level03: "Level 03",
      allResources: "All Resources",
      stepsLabel: "steps",
      contact: "Contact",
      journey: "Journey",
      resources: "Resources",
      levelShort: ["L1", "L2", "L3"],
    },
    hero: {
      eyebrow: "Agentic Coding Roadmap · Free & Open",
      headlineTop: "Less searching.",
      headlineBottom: "More building.",
      authorIntro:
        "This is my own personal learning roadmap and the exact docs, YouTube courses, and technical curricula I actually learned from. Every level is ordered the way I built my skills: first mastering coding agents properly, then strengthening real full-stack & system design engineering, and finally going deep into AI engineering and agentic architectures.",
      statLevels: "3 Structured Levels",
      statSources: "13 Curated Sources",
      statFree: "100% Free & Open",
      statLocal: "Saved On Device",
      ctaPrimary: "Enter Learning Dimension",
      ctaSecondary: "Browse All 13 Resources",
      scrollCue: "Scroll to rise through the aurora",
    },
    privacy: {
      badge: "Zero Tracking · Privacy First",
      short: "We don't collect your personal data.",
      full: "We don't collect your personal info or data — no sign-in, no tracking, no accounts. Your learning progress stays 100% locally on your device.",
    },
    warp: {
      eyebrow: "Aurora Passage · Rising into the Learning Realm",
      title: "3 Levels · 13 Steps · Structured Mastery",
      subtitle: "Follow each level step by step with personal notes and hand-picked sources.",
      progressLabel: "Ascent",
      altitudeLabel: "Altitude",
      zones: ["Troposphere", "Aurora zone · 100–300 km", "Orbit"],
    },
    hud: {
      levelShort: ["01 Foundations", "02 Stacks", "03 Agentic AI"],
      roadmapPath: "Roadmap Path",
      allResources: "All Resources",
      completeLabel: "complete",
      stepsWord: "steps",
      reset: "Reset",
    },
    level: {
      levelPrefix: "Level",
      completedOf: (completed, total) => `${completed} / ${total} completed`,
      myExperience: "My Experience",
      whatIBuilt: "What I Built",
    },
    step: {
      stepPrefix: "Step",
      free: "Free",
      whatYouLearn: "What you'll learn",
      authorNoteToggle: "Author's Note & Why This Source",
      personalNoteHeading: "Personal Note",
      whyThisSourceHeading: "Why This Source",
      overviewHeading: "Overview",
      openResource: "Open Resource",
      save: "Save",
      saved: "Saved",
      markComplete: "Mark complete",
      completed: "Completed",
      formats: {
        video: "Video",
        article: "Article",
        documentation: "Docs",
        course: "Course",
        website: "Website",
      },
      difficulties: {
        beginner: "Beginner",
        intermediate: "Intermediate",
        advanced: "Advanced",
      },
    },
    explorer: {
      eyebrow: "All 13 Curated Sources",
      title: "Resource Explorer",
      subtitle: "Search or filter every doc, video, and course across all three levels.",
      searchPlaceholder: "Search titles, tags, topics, or sources...",
      difficultyLabel: "Difficulty",
      formatLabel: "Format",
      statusLabel: "Status",
      all: "All",
      saved: "Saved",
      incomplete: "Incomplete",
      completed: "Completed",
      showingCount: (shown, total) => `Showing ${shown} of ${total} resources`,
      clearFilters: "Clear filters",
      clearSearch: "Clear search query",
      emptyTitle: "No resources match your filters",
      emptyDescription: "Try clearing your search query or switching filter pills.",
      levelStepTag: (levelCode, stepCode) => `Level ${levelCode} · Step ${stepCode}`,
    },
    menu: {
      open: "Open menu",
      close: "Close menu",
      title: "Menu",
      description: "Navigate the roadmap, check your progress, and find contact links.",
      navHeading: "Navigate",
      progressHeading: "Your progress",
      linksHeading: "Links",
    },
    journey: {
      eyebrow: "Journey · 3 chapters",
      title: "Your journey",
      subtitle: "Three chapters, thirteen steps. Pick a chapter to dive in — your progress is saved on this device.",
      zones: ["Glacier", "Ocean & Boreal", "Aurora Crystal"],
      stepsCount: count => `${count} steps`,
      openChapter: "Open chapter",
    },
    chapter: {
      label: "Chapter",
      zoneLabel: "zone",
      notesToggle: "Author's notes",
      stepsHeading: "Steps in this chapter",
      progressLabel: "Chapter progress",
    },
    stepRow: {
      showDetails: title => `Show details for ${title}`,
      saveStep: title => `Save ${title}`,
      removeSaved: title => `Remove ${title} from saved`,
    },
    festive: {
      toggleLabel: "Festive theme",
      toggleOn: "Turn festive theme off",
      toggleOff: "Turn festive theme on",
      greeting: year => `Merry Christmas & Happy New Year ${year}`,
      countdown: days => (days === 1 ? "1 day until Christmas" : `${days} days until Christmas`),
      christmasDay: "Merry Christmas!",
      newYear: year => `Happy New Year ${year}`,
      sleighHint: "Call Santa's sleigh across the sky",
      footer: "Merry Christmas & Happy New Year",
    },
    footer: {
      tagline: "AC · Agentic Coding Roadmap · Open Learning Dimension",
      backToPortal: "Back to the Sky",
      contactLabel: "Contact",
      contactHandle: "@lawwho26",
      contactUrl: "https://t.me/lawwho26",
      githubUrl: "https://github.com/lawwho23-stack/roadmap",
      githubShort: "Star",
      starOnGithub: "Star on GitHub",
    },
    levels: {
      "level-01-foundations": {
        title: "Basic and Foundations",
        subtitle: "Master coding agents, context hygiene, Skills, Hooks, MCP & UI craft.",
        estimatedTime: "1–2 weeks",
        difficultyRange: "Beginner",
        dimensionLabel: "Sector 01 · Glacier Foundations",
        description:
          "Master how modern coding agents actually work—reading official Claude Code documentation, learning context & rules hygiene, setting up skills/hooks/MCP, and building high-craft apps instead of AI slop.",
        experienceNote:
          "Starting with the official Claude Code docs plus hands-on crash courses saved me from bad prompting habits early. Once I understood Plan Mode, CLAUDE.md, verification checks, Skills, Hooks, and MCP as one connected workflow, my day-to-day velocity jumped immediately.",
        whatIBuilt:
          "Configured a complete Claude Code + VS Code workflow with project rules, custom skills, MCP integrations, and shipped polished web UIs using deterministic test/build checks.",
      },
      "level-02-stacks": {
        title: "Software, Web and Stacks",
        subtitle: "Build real full-stack, mobile, system design & production deployment depth.",
        estimatedTime: "3–4 weeks",
        difficultyRange: "Intermediate",
        dimensionLabel: "Sector 02 · Ocean of Stacks",
        description:
          "Build real software engineering depth behind your coding agents: full-stack Next.js & Supabase, production System Design, full-stack React Native with Neon & Drizzle, and Linux deployment/CI-CD security.",
        experienceNote:
          "Coding agents amplify whatever software engineering judgment you already have. Learning real full-stack stacks (Next.js, Supabase, Neon + Drizzle, React Native), System Design (APIs, scaling, caching, auth), and server deployment made me way better at planning architecture and catching bugs in agent-written code.",
        whatIBuilt:
          "Built and deployed full-stack web & mobile features combining Next.js, Postgres/Drizzle, authentication, payment flows, and automated CI/CD pipelines.",
      },
      "level-03-agentic-ai": {
        title: "Deep Technical and Agentic AI",
        subtitle: "Go under the hood of LLMs, engineering fundamentals & agentic design patterns.",
        estimatedTime: "4+ weeks (ongoing)",
        difficultyRange: "Intermediate → Advanced",
        dimensionLabel: "Sector 03 · Aurora Singularity",
        description:
          "Go deep under the hood—building AI & LLM fundamentals from scratch, understanding Transformer/agent loops, strengthening core engineering rigor, and mastering formal Agentic AI design patterns.",
        experienceNote:
          "Once you can ship apps with coding agents, the next leap is deeply understanding both software engineering fundamentals and how LLMs + agent architectures work internally. Combining first-principles engineering (The Odin Project & AI Engineering from Scratch) with Hugging Face and Andrew Ng's Agentic AI patterns bridges using agents to actually engineering them.",
        whatIBuilt:
          "Implemented core LLM/agent loops from first principles and applied reflection, tool use, planning, and multi-agent patterns inside real software projects.",
      },
    },
  },
  my: {
    nav: {
      level01: "အဆင့် ၀၁",
      level02: "အဆင့် ၀၂",
      level03: "အဆင့် ၀၃",
      allResources: "ရင်းမြစ်အားလုံး",
      stepsLabel: "အဆင့်",
      contact: "ဆက်သွယ်ရန်",
      journey: "ခရီးစဉ်",
      resources: "ရင်းမြစ်များ",
      levelShort: ["အဆင့် ၁", "အဆင့် ၂", "အဆင့် ၃"],
    },
    hero: {
      eyebrow: "Agentic Coding လမ်းညွှန် · အခမဲ့နှင့် ပွင့်လင်းသင်ယူမှု",
      headlineTop: "ရှာဖွေချိန်လျှော့ပြီး",
      headlineBottom: "တကယ်တည်ဆောက်မယ်။",
      authorIntro:
        "ဒါက ကျွန်တော်ကိုယ်တိုင် တကယ်လေ့လာခဲ့တဲ့ Agentic Coding လမ်းညွှန်နဲ့ တကယ်အသုံးဝင်တဲ့ docs၊ YouTube သင်ခန်းစာတွေနဲ့ technical curriculum တွေကို အဆင့်လိုက် စုစည်းထားတာပါ။ ပထမဆုံး coding agent တွေကို မှန်မှန်ကန်ကန် သုံးတတ်အောင်၊ နောက် full-stack နဲ့ system design အခြေခံခိုင်မာအောင်၊ နောက်ဆုံး AI engineering နဲ့ agentic architecture တွေကို နက်နက်ရှိုင်းရှိုင်း နားလည်အောင် စီစဉ်ထားပါတယ်။",
      statLevels: "အဆင့် ၃ ဆင့်",
      statSources: "ရွေးချယ်ထားသော ရင်းမြစ် ၁၃ ခု",
      statFree: "၁၀၀% အခမဲ့",
      statLocal: "သင့်စက်ထဲတွင်သာ သိမ်းသည်",
      ctaPrimary: "သင်ယူမှုကမ္ဘာထဲ ဝင်ရောက်မယ်",
      ctaSecondary: "ရင်းမြစ် ၁၃ ခုလုံး ကြည့်မယ်",
      scrollCue: "အောက်သို့ scroll ဆွဲပြီး သင်ယူမှုကမ္ဘာထဲ ဝင်ရောက်ပါ",
    },
    privacy: {
      badge: "ကိုယ်ရေးအချက်အလက် လုံခြုံမှု",
      short: "သင့်ရဲ့ ကိုယ်ရေးကိုယ်တာ အချက်အလက်တွေကို မသိမ်းဆည်းပါ။",
      full: "We don't collect your personal info data — အကောင့်ဖွင့်စရာမလို၊ tracking မရှိဘဲ သင့်ရဲ့ သင်ယူမှုတိုးတက်မှုကို သင့်စက်ထဲ (Local) မှာပဲ သိမ်းထားပေးပါတယ်။",
    },
    warp: {
      eyebrow: "Aurora Passage · သင်ယူမှုကမ္ဘာသို့ ကူးပြောင်းနေသည်",
      title: "အဆင့် ၃ ဆင့် · သင်ခန်းစာ ၁၃ ခု · စနစ်တကျ လေ့လာရန်",
      subtitle: "အဆင့်တစ်ခုချင်းစီကို ကိုယ်ပိုင်မှတ်စုများနှင့် ရွေးချယ်ထားသော ရင်းမြစ်များဖြင့် လေ့လာပါ။",
      progressLabel: "ကူးပြောင်းမှု",
      altitudeLabel: "အမြင့်",
      zones: ["Troposphere", "Aurora zone · 100–300 km", "Orbit"],
    },
    hud: {
      levelShort: ["၀၁ အခြေခံများ", "၀၂ Web & Stacks", "၀၃ Agentic AI"],
      roadmapPath: "လမ်းညွှန်အဆင့်လိုက်",
      allResources: "ရင်းမြစ်အားလုံး",
      completeLabel: "ပြီးစီးပြီး",
      stepsWord: "ခု",
      reset: "ပြန်စမယ်",
    },
    level: {
      levelPrefix: "အဆင့်",
      completedOf: (completed, total) => `${completed} / ${total} ပြီးစီးပြီး`,
      myExperience: "ကျွန်တော့်အတွေ့အကြုံ",
      whatIBuilt: "တည်ဆောက်ခဲ့တာတွေ",
    },
    step: {
      stepPrefix: "အဆင့်ခွဲ",
      free: "အခမဲ့",
      whatYouLearn: "သင်ယူရမည့် အဓိကအချက်များ",
      authorNoteToggle: "ရေးသားသူမှတ်စုနှင့် ဒီရင်းမြစ်ကို ရွေးရခြင်းအကြောင်း",
      personalNoteHeading: "ကိုယ်ပိုင်မှတ်စု",
      whyThisSourceHeading: "ဘာကြောင့် ဒီရင်းမြစ်ကို ရွေးတာလဲ",
      overviewHeading: "အကျဉ်းချုပ်",
      openResource: "ရင်းမြစ်ဖွင့်ကြည့်မယ်",
      save: "သိမ်းမယ်",
      saved: "သိမ်းပြီး",
      markComplete: "ပြီးစီးကြောင်းမှတ်မယ်",
      completed: "ပြီးစီးပြီး",
      formats: {
        video: "ဗီဒီယို",
        article: "ဆောင်းပါး",
        documentation: "Docs",
        course: "သင်တန်း",
        website: "ဝဘ်ဆိုက်",
      },
      difficulties: {
        beginner: "အခြေခံ",
        intermediate: "အလယ်အလတ်",
        advanced: "အဆင့်မြင့်",
      },
    },
    explorer: {
      eyebrow: "ရွေးချယ်ထားသော ရင်းမြစ် ၁၃ ခုလုံး",
      title: "ရင်းမြစ် ရှာဖွေရေး",
      subtitle: "အဆင့် ၃ ဆင့်လုံးရှိ docs၊ ဗီဒီယိုနှင့် သင်တန်းအားလုံးကို ရှာဖွေစစ်ထုတ်ပါ။",
      searchPlaceholder: "ခေါင်းစဉ်၊ tag သို့မဟုတ် ခေါင်းစဉ်ခွဲဖြင့် ရှာပါ...",
      difficultyLabel: "အဆင့်အတန်း",
      formatLabel: "အမျိုးအစား",
      statusLabel: "အခြေအနေ",
      all: "အားလုံး",
      saved: "သိမ်းထားသည်",
      incomplete: "မပြီးသေး",
      completed: "ပြီးစီးပြီး",
      showingCount: (shown, total) => `စုစုပေါင်း ${total} ခုထဲမှ ${shown} ခု ပြသနေသည်`,
      clearFilters: "စစ်ထုတ်မှု ရှင်းမယ်",
      clearSearch: "ရှာဖွေမှု ရှင်းမယ်",
      emptyTitle: "ကိုက်ညီသော ရင်းမြစ် မတွေ့ပါ",
      emptyDescription: "ရှာဖွေမှုစာသားကို ပြောင်းကြည့်ပါ သို့မဟုတ် filter များကို ရှင်းလင်းပါ။",
      levelStepTag: (levelCode, stepCode) => `အဆင့် ${levelCode} · အဆင့်ခွဲ ${stepCode}`,
    },
    menu: {
      open: "မီနူး ဖွင့်မယ်",
      close: "မီနူး ပိတ်မယ်",
      title: "မီနူး",
      description: "လမ်းညွှန်ကို သွားလာရန်၊ တိုးတက်မှုကို ကြည့်ရန်နှင့် ဆက်သွယ်ရန် link များ။",
      navHeading: "သွားရန်",
      progressHeading: "သင့်တိုးတက်မှု",
      linksHeading: "Link များ",
    },
    journey: {
      eyebrow: "ခရီးစဉ် · အခန်း ၃ ခန်း",
      title: "သင့်ရဲ့ သင်ယူမှုခရီး",
      subtitle: "အခန်း ၃ ခန်း၊ အဆင့် ၁၃ ဆင့်။ စတင်လိုသော အခန်းကို ရွေးပါ — သင့်တိုးတက်မှုကို ဒီစက်ထဲမှာပဲ သိမ်းထားပါတယ်။",
      zones: ["ရေခဲမြစ် · Glacier", "သမုဒ္ဒရာနှင့် တောအုပ် · Ocean & Boreal", "Aurora Crystal"],
      stepsCount: count => `အဆင့် ${count} ဆင့်`,
      openChapter: "အခန်းသို့ သွားမယ်",
    },
    chapter: {
      label: "အခန်း",
      zoneLabel: "ဇုန်",
      notesToggle: "စာရေးသူ၏ မှတ်စုများ",
      stepsHeading: "ဒီအခန်းရှိ အဆင့်များ",
      progressLabel: "အခန်း တိုးတက်မှု",
    },
    stepRow: {
      showDetails: title => `${title} အသေးစိတ် ကြည့်မယ်`,
      saveStep: title => `${title} ကို သိမ်းမယ်`,
      removeSaved: title => `${title} ကို သိမ်းထားမှုမှ ဖယ်မယ်`,
    },
    festive: {
      toggleLabel: "ပွဲတော် အပြင်အဆင်",
      toggleOn: "ပွဲတော် အပြင်အဆင်ကို ပိတ်မယ်",
      toggleOff: "ပွဲတော် အပြင်အဆင်ကို ဖွင့်မယ်",
      greeting: year => `ခရစ္စမတ်ပွဲတော်မှာ ပျော်ရွှင်ပါစေ — ${year} နှစ်သစ်ကူး မင်္ဂလာပါ`,
      countdown: days => `ခရစ္စမတ်ရောက်ဖို့ ${days} ရက် လိုပါသေးတယ်`,
      christmasDay: "ခရစ္စမတ်ပွဲတော်မှာ ပျော်ရွှင်ပါစေ!",
      newYear: year => `${year} နှစ်သစ်ကူး မင်္ဂလာပါ`,
      sleighHint: "ဆန်တာကလော့စ်ရဲ့ လှည်းကို ကောင်းကင်ပေါ် ခေါ်မယ်",
      footer: "ခရစ္စမတ်နှင့် နှစ်သစ်ကူး မင်္ဂလာပါ",
    },
    footer: {
      tagline: "AC · Agentic Coding လမ်းညွှန် · အခမဲ့ သင်ယူမှုကမ္ဘာ",
      backToPortal: "အပေါ်ဆုံးသို့ ပြန်သွားမယ်",
      contactLabel: "ဆက်သွယ်ရန်",
      contactHandle: "@lawwho26",
      contactUrl: "https://t.me/lawwho26",
      githubUrl: "https://github.com/lawwho23-stack/roadmap",
      githubShort: "Star",
      starOnGithub: "GitHub မှာ Star ပေးမယ်",
    },
    levels: {
      "level-01-foundations": {
        title: "အခြေခံနှင့် Coding Agent Foundations",
        subtitle: "Claude Code workflow၊ CLAUDE.md၊ Skills၊ Hooks၊ MCP နှင့် UI craft များကို ကျွမ်းကျင်စွာ အသုံးချခြင်း။",
        estimatedTime: "၁–၂ ပတ်",
        difficultyRange: "အခြေခံ",
        dimensionLabel: "ကဏ္ဍ ၀၁ · Glacier Foundations",
        description:
          "ခေတ်သစ် coding agent တွေ ဘယ်လိုအလုပ်လုပ်လဲဆိုတာကို Claude Code official docs တွေကနေ စတင်လေ့လာပြီး context & rules hygiene၊ Skills/Hooks/MCP တပ်ဆင်ပုံနဲ့ AI slop မဟုတ်တဲ့ အရည်အသွေးမြင့် app တွေ တည်ဆောက်ပုံကို လေ့လာရမှာပါ။",
        experienceNote:
          "Claude Code official docs နဲ့ hands-on crash course တွေကနေ စတင်ခဲ့တာကြောင့် prompting အမှားတွေကို အစကတည်းက ရှောင်နိုင်ခဲ့တယ်။ Plan Mode၊ CLAUDE.md၊ verification check တွေ၊ Skills၊ Hooks နဲ့ MCP ကို တစ်ဆက်တည်း နားလည်သွားတာနဲ့ အလုပ်လုပ်နှုန်း သိသိသာသာ မြန်လာတယ်။",
        whatIBuilt:
          "Project rules၊ custom skills၊ MCP integrations တွေနဲ့ ပြီးပြည့်စုံတဲ့ Claude Code + VS Code workflow ကို တည်ဆောက်ပြီး test/build စစ်ဆေးမှုတွေနဲ့ သပ်ရပ်တဲ့ web UI တွေ ဖန်တီးခဲ့တယ်။",
      },
      "level-02-stacks": {
        title: "Software, Web နှင့် Full-Stack နည်းပညာများ",
        subtitle: "Next.js + Supabase၊ System Design၊ React Native + Neon & Drizzle နှင့် Deployment / CI-CD များ။",
        estimatedTime: "၃–၄ ပတ်",
        difficultyRange: "အလယ်အလတ်",
        dimensionLabel: "ကဏ္ဍ ၀၂ · Ocean of Stacks",
        description:
          "Coding agent တွေရဲ့နောက်မှာ ခိုင်မာတဲ့ software engineering အခြေခံရှိဖို့ Next.js & Supabase full-stack၊ System Design၊ React Native (Neon + Drizzle) နဲ့ Linux server deployment/CI-CD လုံခြုံရေးတွေကို လေ့လာရမှာပါ။",
        experienceNote:
          "Coding agent တွေက ကိုယ့်မှာရှိပြီးသား engineering အတွေးအခေါ်ကို ပိုမြန်စေတာပါ။ Full-stack နည်းပညာတွေ၊ System Design (APIs, scaling, caching, auth) နဲ့ server deployment တွေကို တကယ်နားလည်လာတော့ architecture စီစဉ်တာနဲ့ agent ရေးတဲ့ bug တွေကို ရှာဖွေပြင်ဆင်ရာမှာ အများကြီး ပိုတိကျလာတယ်။",
        whatIBuilt:
          "Next.js၊ Postgres/Drizzle၊ authentication၊ payment flow တွေနဲ့ automated CI/CD pipeline တွေပါဝင်တဲ့ full-stack web နဲ့ mobile feature တွေကို တည်ဆောက် deploy လုပ်ခဲ့တယ်။",
      },
      "level-03-agentic-ai": {
        title: "နက်ရှိုင်းသော Technical နှင့် Agentic AI",
        subtitle: "LLM နှင့် AI engineering အခြေခံများ၊ core engineering rigor နှင့် Agentic AI design pattern များ။",
        estimatedTime: "၄ ပတ်နှင့်အထက်",
        difficultyRange: "အလယ်အလတ် → အဆင့်မြင့်",
        dimensionLabel: "ကဏ္ဍ ၀၃ · Aurora Singularity",
        description:
          "AI နဲ့ LLM တွေရဲ့ အတွင်းပိုင်း အလုပ်လုပ်ပုံကို from scratch တည်ဆောက်လေ့လာပြီး Transformer/agent loop တွေ၊ ခိုင်မာတဲ့ software engineering အခြေခံတွေနဲ့ Agentic AI design pattern တွေကို ကျွမ်းကျင်အောင် လေ့လာရမှာပါ။",
        experienceNote:
          "Coding agent တွေနဲ့ app တွေ ထုတ်နိုင်ပြီဆိုရင် နောက်တစ်ဆင့်က software engineering အခြေခံနဲ့ LLM + agent architecture တွေကို အတွင်းကျကျ နားလည်ဖို့ပါ။ First-principles လေ့လာမှုနဲ့ Hugging Face၊ Andrew Ng တို့ရဲ့ Agentic AI pattern တွေကို ပေါင်းစပ်လိုက်ရင် agent သုံးသူအဆင့်ကနေ ကိုယ်တိုင် agent engineer လုပ်နိုင်တဲ့အဆင့် ရောက်လာပါတယ်။",
        whatIBuilt:
          "LLM/agent loop တွေကို first principles ကနေ တည်ဆောက်ပြီး reflection၊ tool use၊ planning နဲ့ multi-agent pattern တွေကို တကယ့် software project တွေထဲမှာ အသုံးချခဲ့တယ်။",
      },
    },
  },
};
