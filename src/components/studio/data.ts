export type DoorVariant =
  | "navy-glazed"
  | "sage-classic"
  | "yellow-knocker"
  | "crimson-panel"
  | "plank-window";

export interface ProjectDoor {
  id: string;
  title: string;
  statusTag: string;
  summary: string;
  plainDescription: string;
  door: string;
  variant: DoorVariant;
  tech: string[];
  points: string[];
  live?: string;
  liveLabel?: string;
  code?: string;
}

export interface Chapter {
  year: string;
  range: string;
  title: string;
  where: string;
  tint: string;
  points: string[];
}

export const profile = {
  name: "Rajbin Karki",
  first: "Rajbin",
  role: "Software & Systems Developer",
  org: "Grade 10, Triyog High School",
  also: {
    role: "President, Business & Enterprise Club",
    org: "Kathmandu, Nepal",
  },
  place: "Kathmandu, Nepal",
  timeZone: "Asia/Kathmandu",
  email: "rajbinkarki23@gmail.com",
  secondaryEmail: "rajbinkarki22@gmail.com",
  portraitSrc: "/assets/aistudio/IMG_20261212_193607_2ce06f0a.jpg",
  links: [
    { label: "GitHub", display: "github.com/Rajbin-1", href: "https://github.com/Rajbin-1" },
    {
      label: "LinkedIn",
      display: "linkedin.com/in/rajbin-karki",
      href: "https://www.linkedin.com/in/rajbin-karki-45b5a8378",
    },
  ],
};

export const flipWords = [
  "Local Systems",
  "Offline Tools",
  "Web Products",
  "Voice Apps",
];

export const rooms: ProjectDoor[] = [
  {
    id: "white-base",
    title: "White Base",
    statusTag: "Active Build · In Progress",
    summary: "Modular local system that runs focused models on everyday hardware without cloud APIs.",
    plainDescription:
      "White Base breaks complex requests into small, specialized local tasks so your computer can handle them offline without sending data to cloud APIs or needing expensive servers.",
    door: "#1f2e52",
    variant: "navy-glazed",
    tech: ["Python", "JavaScript", "Local Inference", "Task Routing", "Modular Runtime"],
    code: "https://github.com/Rajbin-1/WhiteBase",
    points: [
      "Splits large problems into smaller, faster local subtasks.",
      "Built to run reliably on ordinary student laptops and consumer hardware.",
      "Zero external cloud API calls required for core execution.",
    ],
  },
  {
    id: "aethernode",
    title: "AetherNode",
    statusTag: "Active Build · In Progress",
    summary: "Local inference gateway and model registry layer for unified offline execution.",
    plainDescription:
      "AetherNode acts as a central control layer for local models—tracking which runtimes are available, routing prompts to the right local module, and running cleanly offline.",
    door: "#73927b",
    variant: "sage-classic",
    tech: ["Python", "JavaScript", "TypeScript", "Model Registry", "Inference Gateway"],
    code: "https://github.com/Rajbin-1/AetherNode",
    points: [
      "Unifies multiple local runtimes behind one clean gateway layer.",
      "Manages model registries, routing rules, and local capability checks.",
      "Designed for dependable offline workflows when internet is unreliable.",
    ],
  },
  {
    id: "swaroop",
    title: "Swaroop",
    statusTag: "Active Build · In Progress",
    summary: "Nepali teen skincare planner adapting routines to local UV, AQI, and NPR pricing.",
    plainDescription:
      "Swaroop helps teenagers in Nepal build practical daily routines matched to Kathmandu's UV index, air quality (AQI), humidity, and commute conditions—with clear local NPR prices.",
    door: "#ebd074",
    variant: "yellow-knocker",
    tech: ["JavaScript", "TypeScript", "React", "Supabase", "Tailwind CSS"],
    live: "https://swaroopnp.vercel.app",
    liveLabel: "Visit swaroopnp.vercel.app",
    points: [
      "Adjusts daily routine steps using local UV, AQI, and humidity conditions.",
      "Lists locally available products with transparent NPR pricing.",
      "Fast, lightweight web app tailored for mobile connections in Nepal.",
    ],
  },
  {
    id: "offline-ride-nepal",
    title: "Offline Ride Nepal",
    statusTag: "Active Build · In Progress",
    summary: "Offline-first Nepal transit and ride utility built for low-connectivity routes.",
    plainDescription:
      "Offline Ride Nepal helps commuters look up transit corridors, estimate fair fares, and coordinate rides even when mobile data drops out mid-journey.",
    door: "#ab3420",
    variant: "crimson-panel",
    tech: ["Python", "JavaScript", "Offline-First Sync", "Local Cache", "Fare Estimation"],
    points: [
      "Keeps route lookup and fare calculation working without live mobile data.",
      "Structured around real Nepal commuter corridors and low-bandwidth sync.",
      "Recovers and syncs local state cleanly once signal returns.",
    ],
  },
  {
    id: "kancha",
    title: "KANCHA",
    statusTag: "Active Build · Social Project",
    summary: "On-screen voice assistant helping elders navigate smartphones without complex menus.",
    plainDescription:
      "KANCHA is a social accessibility project that turns confusing multi-step phone menus into calm, direct voice commands so elders can make calls, send messages, and use phones independently.",
    door: "#c75776",
    variant: "plank-window",
    tech: ["Python", "JavaScript", "Voice Commands", "Accessibility UI", "Social Impact"],
    points: [
      "Replaces deep nested menus with simple spoken action prompts.",
      "High-contrast, low-friction on-screen guidance built with elders in mind.",
      "Focuses on everyday essentials like calls, messages, and key settings.",
    ],
  },
];

export const story: Chapter[] = [
  {
    year: "2026",
    range: "Present · Grade 10",
    title: "Business & Enterprise Club",
    where: "President · Triyog High School",
    tint: "#5f7461",
    points: [
      "Lead student business leagues and club operations.",
      "Guide student teams from idea pitch to execution.",
    ],
  },
  {
    year: "2026",
    range: "School Initiative",
    title: "CodeGreen Coding Contest",
    where: "Co-Organizer · Kathmandu",
    tint: "#24324f",
    points: [
      "Run an inter-grade coding contest focused on the environment.",
      "Coordinate event logistics, sponsors, and student prizes.",
    ],
  },
  {
    year: "2025",
    range: "Core Systems",
    title: "Local & Offline Tools",
    where: "White Base · AetherNode · Offline Ride",
    tint: "#3d2c3a",
    points: [
      "Build fast local software that runs without cloud APIs.",
      "Design offline transit routing for weak mobile signals.",
    ],
  },
  {
    year: "2025",
    range: "Web & Social",
    title: "Swaroop & KANCHA",
    where: "Product & Accessibility Builds",
    tint: "#8b4a33",
    points: [
      "Built Swaroop around local UV, AQI, and NPR pricing.",
      "Started KANCHA for voice-guided phone navigation for elders.",
    ],
  },
  {
    year: "2024",
    range: "STEM Fests",
    title: "Science & Tech Competitions",
    where: "Inter-School Exhibitions",
    tint: "#24324f",
    points: [
      "1st place at KMC Techno Fest 5.0 project demonstration.",
      "3rd place at Southwestern Inter-School Science Exhibition.",
    ],
  },
  {
    year: "2024",
    range: "Scholars & Sports",
    title: "Debate, Academics & Chess",
    where: "World Scholar's Cup & School",
    tint: "#7a6855",
    points: [
      "Earned 25 World Scholar's Cup medals (40+ total medals).",
      "Top 3 academic rank, 1st in Chess, and 3rd in Badminton.",
    ],
  },
  {
    year: "2023",
    range: "First Builds",
    title: "Starting with Python & JS",
    where: "Self-Taught Builder",
    tint: "#5f7461",
    points: [
      "Began writing small Python utilities and web interfaces.",
      "Focused on solving practical school and local problems.",
    ],
  },
];
