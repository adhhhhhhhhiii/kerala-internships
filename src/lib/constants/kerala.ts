// Kerala geography used by filters and dropdowns.
// Hardcoded on purpose: a fixed list needs no admin UI and is instant.

export const DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
] as const;

export type District = (typeof DISTRICTS)[number];

/** Tech parks grouped by the district they sit in. Empty = none yet. */
export const TECH_PARKS: Record<District, readonly string[]> = {
  Thiruvananthapuram: ["Technopark"],
  Kollam: [],
  Pathanamthitta: [],
  Alappuzha: [],
  Kottayam: [],
  Idukki: [],
  Ernakulam: ["Infopark", "StartUp Village"],
  Thrissur: [],
  Palakkad: [],
  Malappuram: [],
  Kozhikode: ["Cyberpark", "KINFRA Park"],
  Wayanad: [],
  Kannur: [],
  Kasaragod: [],
};

/** Flat list for the "any tech park" case. */
export const ALL_TECH_PARKS: readonly string[] = [
  ...new Set(Object.values(TECH_PARKS).flat()),
];

/** Skill input suggestions (datalist). Free text is still allowed. */
export const SKILL_SUGGESTIONS = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Python",
  "Java",
  "SQL",
  "PostgreSQL",
  "Tailwind CSS",
  "Git",
  "Figma",
  "AWS",
  "Docker",
  "Linux",
  "Machine Learning",
  "Android",
  "Kotlin",
] as const;
