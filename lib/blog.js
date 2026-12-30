export const BLOG_POSTS = [
  {
    slug: "open-source-ai-coding-agents",
    title: "Open Source AI Coding Agents: How to Pick the Right One",
    excerpt:
      "Compare terminal-first, IDE-integrated, and self-hosted coding agents by license, local model support, and workflow fit.",
    date: "2026-12-20",
    displayDate: "Dec 20, 2026",
    readTime: "7 min read",
    category: "AI",
    tint: "#15803D",
    sections: [
      {
        heading: "Start with where you already work",
        paragraphs: [
          "The best open-source coding agent is rarely the one with the longest feature list. It is the one that fits cleanly into the editor, shell, and review loop your team already uses.",
          "Terminal-native agents excel at refactors, test runs, and git workflows, while editor extensions are faster for inline completions and quick edits.",
        ],
      },
      {
        heading: "Check licensing and model flexibility",
        paragraphs: [
          "Before adopting an agent across a team, verify its license (MIT, Apache-2.0, or copyleft) and whether it lets you swap between hosted APIs and local models without lock-in.",
          "Support for bring-your-own API keys and local inference servers ensures costs stay predictable as usage grows.",
        ],
      },
      {
        heading: "Evaluate permissions and sandboxing",
        paragraphs: [
          "Look for clear approval prompts before shell commands run, easy diffs before file writes, and clean support for running inside containers or isolated dev environments.",
        ],
      },
    ],
  },
  {
    slug: "self-hosted-password-managers",
    title: "Self-Hosted Password Managers Worth Running in 2026",
    excerpt:
      "A practical look at modern open-source password vaults, backup strategies, browser extension quality, and team sharing.",
    date: "2026-12-12",
    displayDate: "Dec 12, 2026",
    readTime: "6 min read",
    category: "Security",
    tint: "#dc2626",
    sections: [
      {
        heading: "Why teams self-host their vault",
        paragraphs: [
          "Self-hosting gives you full control over backups, retention, network exposure, and compliance boundaries while keeping the client experience fast and familiar.",
        ],
      },
      {
        heading: "Client apps matter as much as the server",
        paragraphs: [
          "A password manager only sticks if autofill works reliably on desktop and mobile. Prioritize projects with active browser extensions, passkey support, and encrypted exports.",
        ],
      },
      {
        heading: "Plan automated backups from day one",
        paragraphs: [
          "Pair your deployment with scheduled encrypted backups stored off-host, and test a restore once before migrating critical team credentials.",
        ],
      },
    ],
  },
  {
    slug: "run-llms-locally",
    title: "Running LLMs Locally: Choosing the Right Stack",
    excerpt:
      "An overview of local inference engines, desktop wrappers, and quantization tradeoffs for everyday developer hardware.",
    date: "2026-12-03",
    displayDate: "Dec 3, 2026",
    readTime: "8 min read",
    category: "Dev",
    tint: "#3178C6",
    sections: [
      {
        heading: "Match model size to available memory",
        paragraphs: [
          "Memory bandwidth and VRAM dictate token speed far more than raw CPU core count. Pick a quantized model that fits comfortably in memory with room left over for your IDE and browser.",
        ],
      },
      {
        heading: "Separate the runner from the UI",
        paragraphs: [
          "Running an OpenAI-compatible local server lets you connect chat interfaces, CLI scripts, and editor plugins to the same model weights without duplicating downloads.",
        ],
      },
    ],
  },
  {
    slug: "github-alternatives-self-hosted",
    title: "Self-Hosted Git Forges: Lightweight to Full DevOps",
    excerpt:
      "Compare minimal single-binary Git servers with full CI/CD platforms so you can pick the right footprint for your repos.",
    date: "2026-11-24",
    displayDate: "Nov 24, 2026",
    readTime: "7 min read",
    category: "Infra",
    tint: "#10b981",
    sections: [
      {
        heading: "Start lightweight if you just need code and reviews",
        paragraphs: [
          "Not every team needs an enterprise suite consuming gigabytes of RAM. Single-binary forges handle repositories, pull requests, issues, and container registries with minimal maintenance.",
        ],
      },
      {
        heading: "Think about runner isolation early",
        paragraphs: [
          "Keep CI runners separated from the primary Git server and use pinned base images so builds remain fast, reproducible, and secure.",
        ],
      },
    ],
  },
  {
    slug: "open-source-analytics-for-developers",
    title: "Privacy-Friendly Web Analytics You Can Self-Host",
    excerpt:
      "Lightweight, cookie-free analytics tools that give you clean traffic insights without slowing down your pages.",
    date: "2026-11-11",
    displayDate: "Nov 11, 2026",
    readTime: "5 min read",
    category: "Web",
    tint: "#f59e0b",
    sections: [
      {
        heading: "Less script weight, cleaner data",
        paragraphs: [
          "Modern open-source analytics scripts are often under a few kilobytes and focus on the metrics you actually check: referrers, top pages, events, and geography.",
        ],
      },
      {
        heading: "Own your historical trends",
        paragraphs: [
          "Self-hosting means no sudden pricing tiers or retention cutoffs. You keep full access to your SQL database for custom queries and reporting.",
        ],
      },
    ],
  },
  {
    slug: "how-open-source-projects-stay-sustainable",
    title: "How Modern Open-Source Tools Stay Sustainable",
    excerpt:
      "Six practical models maintainers use to fund full-time development—from managed hosting and enterprise features to sponsorships.",
    date: "2026-10-29",
    displayDate: "Oct 29, 2026",
    readTime: "6 min read",
    category: "Productivity",
    tint: "#0ea5e9",
    sections: [
      {
        heading: "Managed cloud next to self-hosting",
        paragraphs: [
          "Many teams love evaluating an open-source tool locally, then happily pay for hosted backups, uptime, and single-sign-on when it becomes mission-critical.",
        ],
      },
      {
        heading: "Transparent sponsorships and support",
        paragraphs: [
          "Clear sponsorship tiers, priority support SLAs, and commercial licenses allow independent maintainers to ship reliably without compromising the open-source core.",
        ],
      },
    ],
  },
];

export function getBlogPost(slug) {
  return BLOG_POSTS.find((post) => post.slug === slug) || null;
}
