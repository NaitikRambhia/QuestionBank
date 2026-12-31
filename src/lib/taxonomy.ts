export const TAXONOMY = {
  rw: {
    "Information and Ideas": [
      "Central Ideas and Details",
      "Command of Evidence (Textual)",
      "Command of Evidence (Quantitative)",
      "Inferences",
    ],
    "Craft and Structure": [
      "Words in Context",
      "Text Structure and Purpose",
      "Cross-Text Connections",
    ],
    "Expression of Ideas": ["Rhetorical Synthesis", "Transitions"],
    "Standard English Conventions": [
      "Boundaries",
      "Form, Structure, and Sense",
    ],
  },
  math: {
    Algebra: [
      "Linear equations in 1 variable",
      "Linear equations in 2 variables",
      "Linear functions",
      "Systems of 2 linear equations in 2 variables",
      "Linear inequalities in 1 or 2 variables",
    ],
    "Advanced Math": [
      "Equivalent expressions",
      "Nonlinear equations in 1 variable and systems of equations in 2 variables",
      "Nonlinear functions",
    ],
    "Problem-Solving and Data Analysis": [
      "Ratios, rates, proportional relationships, and units",
      "Percentages",
      "One-variable data: Distributions and measures of center and spread",
      "Two-variable data: Models and scatterplots",
      "Probability and conditional probability",
      "Inference from sample statistics and margin of error",
      "Evaluating statistical claims: Observational studies and experiments",
    ],
    "Geometry and Trigonometry": [
      "Area and volume",
      "Lines, angles, and triangles",
      "Right triangles and trigonometry",
      "Circles",
    ],
  },
} as const;

export type Section = keyof typeof TAXONOMY;
export const SECTIONS: Section[] = ["rw", "math"];
export const DIFFICULTIES = [1, 2, 3] as const;
export const STATUSES = ["draft", "approved", "archived"] as const;
export const STIMULUS_TYPES = ["none", "text", "table", "graph", "svg"] as const;

export function skillsFor(section: string, domain: string): readonly string[] {
  const doms = TAXONOMY[section as Section] as Record<string, readonly string[]> | undefined;
  return doms?.[domain] ?? [];
}
