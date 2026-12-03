export type SeedResource = {
  key: string;
  title: string;
  url: string;
  source: string;
  format: "video" | "article" | "documentation" | "course" | "website";
  level: "beginner" | "intermediate" | "advanced";
  externalAccess: "free" | "paid";
  durationMinutes: number | null;
  description: string;
  personalNote: string;
  tags: string[];
};

export type SeedSectionMapping = {
  resourceKey: string;
  required: boolean;
  learnedPart: string;
  whyThisSource: string;
};

export type SeedSection = {
  title: string;
  estimatedTime: string;
  description: string;
  experienceNote: string;
  whatIBuilt: string;
  mappings: SeedSectionMapping[];
};

export type SeedRoadmap = {
  slug: string;
  title: string;
  description: string;
  authorIntro: string;
  sections: SeedSection[];
};

export const SEED_RESOURCES: SeedResource[] = [
  // Part 01 — Basic and Foundations
  {
    key: "claude-code-best-practices",
    title: "Claude Code — Best Practices",
    url: "https://code.claude.com/docs/en/best-practices",
    source: "Anthropic · Claude Code Docs",
    format: "documentation",
    level: "beginner",
    externalAccess: "free",
    durationMinutes: 25,
    description:
      "Official Claude Code engineering guide covering giving Claude hidden context (CLAUDE.md), deterministic verification checks (tests/builds), enforcing strict rules via hooks and deny lists, and managing context cleanly with /clear.",
    personalNote:
      "My starting playbook for working effectively with a coding agent. Giving the agent a check to run and separating hard rules from soft guidelines immediately stopped careless edits.",
    tags: ["claude-code", "best-practices", "context", "foundations"],
  },
  {
    key: "claude-code-features-overview",
    title: "Claude Code — Features & Extensibility Overview",
    url: "https://code.claude.com/docs/en/features-overview",
    source: "Anthropic · Claude Code Docs",
    format: "documentation",
    level: "beginner",
    externalAccess: "free",
    durationMinutes: 20,
    description:
      "Complete map of Claude Code's core capabilities and extension layers: codebase navigation, terminal/git workflows, CLAUDE.md memory, Skills, Subagents, Hooks, MCP servers, and headless CLI runs.",
    personalNote:
      "Helped me see how all the pieces fit together—when to use CLAUDE.md vs. a Skill vs. a Hook vs. an MCP server instead of stuffing everything into one prompt.",
    tags: ["claude-code", "skills", "hooks", "mcp", "subagents"],
  },
  {
    key: "panaversity-agentic-coding-crash-course",
    title: "Claude Code & OpenCode: Agentic Coding Crash Course",
    url: "https://agentfactory1.panaversity.org/docs/agentic-coding-crash-course",
    source: "Panaversity · AI Agent Factory",
    format: "course",
    level: "beginner",
    externalAccess: "free",
    durationMinutes: 90,
    description:
      "Structured terminal-first crash course covering agent foundations (Plan Mode, permissions, model choice), context management, rules files, commands/skills/hooks/subagents, MCP, and Spec-Driven Development.",
    personalNote:
      "Bridges the gap between reading docs and actually practicing terminal-native agentic coding end-to-end—especially the worked examples on context hygiene and Spec-Driven Development.",
    tags: ["agentic-coding", "claude-code", "opencode", "spec-driven", "mcp"],
  },
  {
    key: "fcc-stop-building-ai-slop",
    title: "Stop Building AI Slop: Build High-End Web Apps with AI",
    url: "https://youtu.be/g3X8JauSWTM",
    source: "freeCodeCamp.org",
    format: "video",
    level: "beginner",
    externalAccess: "free",
    durationMinutes: 60,
    description:
      "Hands-on video walkthrough focused on moving past generic, cookie-cutter AI outputs to design and ship polished, high-craft web applications using intentional AI coding workflows.",
    personalNote:
      "Changed my standards for AI-built UIs. Showed me how deliberate design direction, component structure, and iteration prevent apps from looking like generic generated templates.",
    tags: ["ai-coding", "ui-craft", "web-apps", "youtube"],
  },
  {
    key: "fcc-claude-code-full-course",
    title: "Claude Code Full Course – Autonomous Goals, MCP, and VS Code Setup",
    url: "https://youtu.be/7l6bXLAKyEI",
    source: "freeCodeCamp.org",
    format: "video",
    level: "beginner",
    externalAccess: "free",
    durationMinutes: 120,
    description:
      "End-to-end video course covering Claude Code + VS Code setup, permission and Plan modes, autonomous goals, custom skills, context & token discipline, GitHub integration, MCP tools, and deployment.",
    personalNote:
      "Seeing a full live workflow on screen—from setting up VS Code and Plan Mode to installing skills and connecting MCP—made the docs click much faster.",
    tags: ["claude-code", "vs-code", "mcp", "skills", "youtube"],
  },

  // Part 02 — Software, Web and Stacks
  {
    key: "fcc-ecommerce-nextjs-supabase",
    title: "Build an E-Commerce Web App with Paystack, Next.js & Supabase",
    url: "https://youtu.be/WTw6NZDZ5mQ",
    source: "freeCodeCamp.org · eldicspro",
    format: "video",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Full-stack Next.js and Supabase build covering real-world e-commerce architecture, database integration, Zustand client state management, and Paystack payment flows from scratch.",
    personalNote:
      "Great end-to-end full-stack reference for how Next.js, Supabase, state management, and real external payments wire together in one production-shaped app.",
    tags: ["nextjs", "supabase", "fullstack", "zustand", "youtube"],
  },
  {
    key: "fcc-system-design-course",
    title: "System Design Course – APIs, Databases, Caching, CDNs, Load Balancing & Production Infra",
    url: "https://youtu.be/C842vFY5kRo",
    source: "Hayk Simonyan · freeCodeCamp.org",
    format: "video",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: 130,
    description:
      "Comprehensive system design course covering single-server setups, SQL/NoSQL/Graph databases, vertical & horizontal scaling, load balancing, health checks, SPOF, REST & GraphQL APIs, TCP/UDP, auth, authorization, and security.",
    personalNote:
      "Coding agents write code fast, but you still need real systems thinking to guide architecture. This course gave me the mental map for APIs, databases, scaling, auth, and security.",
    tags: ["system-design", "apis", "databases", "architecture", "security", "youtube"],
  },
  {
    key: "fcc-react-native-neon-drizzle",
    title: "React Native Full Stack Course – Expo, Clerk, Neon Postgres, Drizzle & NativeWind",
    url: "https://youtu.be/4GtVeULrNks",
    source: "Codesistency · freeCodeCamp.org",
    format: "video",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Full-stack cross-platform mobile course building a TypeScript Expo + React Native app backed by Clerk auth, Neon Postgres, Drizzle ORM, NativeWind styling, and Zustand state.",
    personalNote:
      "Super relevant modern stack—seeing Neon Postgres, Drizzle ORM, Clerk, and TypeScript come together in a full-stack Expo mobile app deepened how I structure schemas and auth.",
    tags: ["react-native", "expo", "neon", "drizzle", "clerk", "youtube"],
  },
  {
    key: "fcc-deploy-secure-automate",
    title: "How to Deploy, Secure, and Automate Full-Stack Web Apps",
    url: "https://youtu.be/wY5pQOTsGaA",
    source: "Immad Sadi · freeCodeCamp.org",
    format: "video",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Step-by-step production deployment course covering Ubuntu server setup, runtime configuration, web server hardening, firewalls, and automated GitHub CI/CD pipelines.",
    personalNote:
      "Building locally is only half the job. This filled in the real-world Linux, firewall, server security, and CI/CD automation skills needed to take apps live safely.",
    tags: ["deployment", "devops", "security", "ci-cd", "linux", "youtube"],
  },

  // Part 03 — Deep Technical and Agentic AI
  {
    key: "ai-engineering-from-scratch",
    title: "AI Engineering from Scratch",
    url: "https://aiengineeringfromscratch.com/",
    source: "Rohit Ghumare · Open Source",
    format: "course",
    level: "advanced",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Open-source 500+ lesson hands-on curriculum spanning math foundations, ML/deep learning, Transformers, LLM engineering, multi-agent systems, swarms, and production infra—following a Motto → Problem → Concept → Build It → Use It → Ship It loop.",
    personalNote:
      "Where I go when I want to understand how AI systems actually work under the hood—building core mechanics from scratch before reaching for high-level abstractions.",
    tags: ["ai-engineering", "transformers", "llms", "multi-agent", "from-scratch"],
  },
  {
    key: "huggingface-agents-course",
    title: "Hugging Face AI Agents Course — Unit 1: What are LLMs?",
    url: "https://huggingface.co/learn/agents-course/unit1/what-are-llms",
    source: "Hugging Face",
    format: "course",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: 45,
    description:
      "Foundational unit of the Hugging Face AI Agents Course explaining decoder-only Transformers, tokenization, special tokens and message formats, tool calling, and the Thought → Action → Observation loop.",
    personalNote:
      "Crystal-clear breakdown of how the LLM acts as the reasoning engine inside an agent—connecting tokens, chat templates, and tool calls directly to the Thought–Action–Observation loop.",
    tags: ["huggingface", "llms", "tokens", "agents", "tool-calling"],
  },
  {
    key: "the-odin-project",
    title: "The Odin Project — Full Stack Curriculum",
    url: "https://www.theodinproject.com/",
    source: "The Odin Project",
    format: "course",
    level: "intermediate",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Rigorous, free, project-based full-stack software engineering curriculum covering terminal, Git, HTML/CSS, JavaScript, React, Node.js, PostgreSQL, authentication, TDD, and reading real technical documentation.",
    personalNote:
      "Keeps my core engineering fundamentals sharp. Reading docs independently and building projects without hand-holding is what lets me properly review and direct coding agents.",
    tags: ["fundamentals", "javascript", "react", "nodejs", "postgresql", "tdd"],
  },
  {
    key: "deeplearning-ai-agentic-ai",
    title: "Agentic AI Course",
    url: "https://www.deeplearning.ai/courses/agentic-ai",
    source: "DeepLearning.AI · Andrew Ng",
    format: "course",
    level: "advanced",
    externalAccess: "free",
    durationMinutes: null,
    description:
      "Andrew Ng's Agentic AI course covering the core agentic design patterns—reflection, tool use, planning, and multi-agent collaboration—plus building iterative, self-correcting agent harnesses from scratch. Free to audit videos; Pro plan optional for graded labs & certificate.",
    personalNote:
      "The clearest structured framework for designing agentic systems—reflection, tool use, planning, and multi-agent orchestration—turning intuition into repeatable engineering patterns.",
    tags: ["agentic-ai", "reflection", "planning", "multi-agent", "andrew-ng"],
  },
];

export const SEED_ROADMAP: SeedRoadmap = {
  slug: "agentic-coding-roadmap",
  title: "Agentic Coding Roadmap",
  description:
    "My personal Agentic Coding learning roadmap—moving from coding-agent foundations to full-stack web, mobile, and system design, and finally deep technical AI engineering & agentic systems.",
  authorIntro:
    "This is my own personal learning roadmap and the exact docs, YouTube courses, and technical curricula I actually learned from. Every stage is ordered the way I built my skills: first mastering coding agents properly, then strengthening real full-stack & system design engineering, and finally going deep into AI engineering and agentic architectures.",
  sections: [
    {
      title: "Basic and Foundations",
      estimatedTime: "1–2 weeks",
      description:
        "Master how modern coding agents actually work—reading official Claude Code documentation, learning context & rules hygiene, setting up skills/hooks/MCP, and building high-craft apps instead of AI slop.",
      experienceNote:
        "Starting with the official Claude Code docs plus hands-on crash courses saved me from bad prompting habits early. Once I understood Plan Mode, CLAUDE.md, verification checks, Skills, Hooks, and MCP as one connected workflow, my day-to-day velocity jumped immediately.",
      whatIBuilt:
        "Configured a complete Claude Code + VS Code workflow with project rules, custom skills, MCP integrations, and shipped polished web UIs using deterministic test/build checks.",
      mappings: [
        {
          resourceKey: "claude-code-best-practices",
          required: true,
          learnedPart: "Hidden context (CLAUDE.md), deterministic verification checks, hard rules via hooks, and /clear hygiene",
          whyThisSource:
            "Primary official source straight from Anthropic—gives the core principles for getting reliable engineering output instead of trial-and-error prompting.",
        },
        {
          resourceKey: "claude-code-features-overview",
          required: true,
          learnedPart: "Architecture map of CLAUDE.md, Skills, Subagents, Hooks, MCP, and headless CLI workflows",
          whyThisSource:
            "Essential mental map of every extension point so you pick the right tool (rule vs. skill vs. hook vs. MCP) for each problem.",
        },
        {
          resourceKey: "panaversity-agentic-coding-crash-course",
          required: true,
          learnedPart: "Plan Mode, permissions, context management, rules files, MCP, and Spec-Driven Development",
          whyThisSource:
            "Structured end-to-end crash course with worked terminal examples that connect all foundational concepts together.",
        },
        {
          resourceKey: "fcc-stop-building-ai-slop",
          required: true,
          learnedPart: "Designing high-end web apps with AI instead of shipping generic template-looking outputs",
          whyThisSource:
            "Sharpened my eye for design craft and taught me how to steer coding agents toward genuinely polished interfaces.",
        },
        {
          resourceKey: "fcc-claude-code-full-course",
          required: true,
          learnedPart: "VS Code setup, autonomous goals, custom skills, GitHub workflows, MCP, and live deployment",
          whyThisSource:
            "Full hands-on YouTube walkthrough showing every foundational feature working together on a real project.",
        },
      ],
    },
    {
      title: "Software, Web and Stacks",
      estimatedTime: "3–4 weeks",
      description:
        "Build real software engineering depth behind your coding agents: full-stack Next.js & Supabase, production System Design, full-stack React Native with Neon & Drizzle, and Linux deployment/CI-CD security.",
      experienceNote:
        "Coding agents amplify whatever software engineering judgment you already have. Learning real full-stack stacks (Next.js, Supabase, Neon + Drizzle, React Native), System Design (APIs, scaling, caching, auth), and server deployment made me way better at planning architecture and catching bugs in agent-written code.",
      whatIBuilt:
        "Built and deployed full-stack web & mobile features combining Next.js, Postgres/Drizzle, authentication, payment flows, and automated CI/CD pipelines.",
      mappings: [
        {
          resourceKey: "fcc-ecommerce-nextjs-supabase",
          required: true,
          learnedPart: "Full-stack Next.js, Supabase backend, Zustand state, and Paystack payment integration",
          whyThisSource:
            "Concrete real-world full-stack web build showing how frontend, database, state, and external payments connect end to end.",
        },
        {
          resourceKey: "fcc-system-design-course",
          required: true,
          learnedPart: "APIs (REST/GraphQL), SQL/NoSQL databases, scaling, load balancing, caching, auth, and security",
          whyThisSource:
            "Gives the architectural vocabulary and production intuition needed to design systems properly before asking agents to implement them.",
        },
        {
          resourceKey: "fcc-react-native-neon-drizzle",
          required: true,
          learnedPart: "Full-stack Expo + React Native with TypeScript, Clerk auth, Neon Postgres, Drizzle ORM, and NativeWind",
          whyThisSource:
            "Hands-on modern TypeScript stack tutorial combining mobile UI with Neon Postgres and Drizzle ORM.",
        },
        {
          resourceKey: "fcc-deploy-secure-automate",
          required: true,
          learnedPart: "Ubuntu server setup, web server security, firewalls, and automated GitHub CI/CD pipelines",
          whyThisSource:
            "Demystifies taking full-stack web apps from localhost to hardened, automated production infrastructure.",
        },
      ],
    },
    {
      title: "Deep Technical and Agentic AI",
      estimatedTime: "4+ weeks (ongoing)",
      description:
        "Go deep under the hood—building AI & LLM fundamentals from scratch, understanding Transformer/agent loops, strengthening core engineering rigor, and mastering formal Agentic AI design patterns.",
      experienceNote:
        "Once you can ship apps with coding agents, the next leap is deeply understanding both software engineering fundamentals and how LLMs + agent architectures work internally. Combining first-principles engineering (The Odin Project & AI Engineering from Scratch) with Hugging Face and Andrew Ng's Agentic AI patterns bridges using agents to actually engineering them.",
      whatIBuilt:
        "Implemented core LLM/agent loops from first principles and applied reflection, tool use, planning, and multi-agent patterns inside real software projects.",
      mappings: [
        {
          resourceKey: "ai-engineering-from-scratch",
          required: true,
          learnedPart: "Build-from-scratch progression from math & Transformers to LLM engineering, multi-agent systems, and swarms",
          whyThisSource:
            "Unmatched open-source depth—its Build It → Use It → Ship It loop builds genuine intuition rather than surface-level wrapper knowledge.",
        },
        {
          resourceKey: "huggingface-agents-course",
          required: true,
          learnedPart: "Unit 1: Decoder-only LLMs, tokenization, special tokens/messages, tools, and Thought–Action–Observation loops",
          whyThisSource:
            "Cleanest technical bridge connecting how LLMs predict tokens to how agent harnesses run tool-calling loops.",
        },
        {
          resourceKey: "the-odin-project",
          required: true,
          learnedPart: "Documentation-first full-stack software engineering, Git, JavaScript, React, Node.js, PostgreSQL, and TDD",
          whyThisSource:
            "Builds independent debugging and documentation-reading muscle—critical for staying in control when working with autonomous coding agents.",
        },
        {
          resourceKey: "deeplearning-ai-agentic-ai",
          required: true,
          learnedPart: "Core agentic design patterns: Reflection, Tool Use, Planning, Multi-Agent Collaboration, and iterative harnesses",
          whyThisSource:
            "Taught by Andrew Ng—frames production agent architecture into crisp, reusable design patterns you can apply in any stack.",
        },
      ],
    },
  ],
};
