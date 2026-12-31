"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { skillsFor, TAXONOMY, type Section } from "@/lib/taxonomy";

export type QResult = { ok: boolean; error?: string };

const LETTERS = ["A", "B", "C", "D"];

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

function validateTags(section: string, domain: string, skill: string): string | null {
  const doms = TAXONOMY[section as Section] as Record<string, readonly string[]> | undefined;
  if (!doms) return "Invalid section.";
  if (!doms[domain]) return "Invalid domain for section.";
  if (!skillsFor(section, domain).includes(skill)) return "Invalid skill for domain.";
  return null;
}

export async function setQuestionStatusAction(id: string, status: "draft" | "approved" | "archived"): Promise<QResult> {
  await requireAdmin();
  await sql`update questions set status = ${status}, updated_at = now() where id = ${id}`;
  revalidatePath("/admin/questions");
  return { ok: true };
}

/** Shared save logic for create + edit. Returns error string or null. */
async function saveQuestion(fd: FormData, id?: string): Promise<QResult> {
  const section = str(fd, "section");
  const domain = str(fd, "domain");
  const skill = str(fd, "skill");
  const tagErr = validateTags(section, domain, skill);
  if (tagErr) return { ok: false, error: tagErr };

  const difficulty = parseInt(str(fd, "difficulty"), 10);
  if (![1, 2, 3].includes(difficulty)) return { ok: false, error: "Difficulty must be 1, 2, or 3." };

  const answerType = str(fd, "answer_type");
  if (!["mc", "spr"].includes(answerType)) return { ok: false, error: "Invalid answer type." };

  const stimulusType = str(fd, "stimulus_type") || "none";
  const stem = str(fd, "stem");
  const correct = str(fd, "correct_answer").toUpperCase();
  if (!stem) return { ok: false, error: "Stem is required." };

  let stimulus: unknown = null;
  const stimBody = str(fd, "stimulus_body");
  const stimJson = str(fd, "stimulus_json");
  if (stimulusType === "text" && stimBody) {
    stimulus = { body: stimBody };
  } else if (stimJson) {
    try {
      stimulus = JSON.parse(stimJson);
    } catch {
      return { ok: false, error: "Stimulus JSON is invalid." };
    }
  }

  let choices: string[] | null = null;
  let accepted: string[] | null = null;
  let explanation: Record<string, unknown>;

  const solution = str(fd, "explanation_solution");

  if (answerType === "mc") {
    const letters = ["A", "B", "C", "D"].map((l) => str(fd, `choice_${l}`).trim());
    if (letters.some((c) => !c)) return { ok: false, error: "All four choices are required." };
    if (!LETTERS.includes(correct)) return { ok: false, error: "Correct answer must be A–D." };
    choices = letters;
    const wrong: Record<string, string> = {};
    for (const l of LETTERS) {
      if (l !== correct) {
        const r = str(fd, `wrong_${l}`);
        if (r) wrong[l] = r;
      }
    }
    explanation = { solution, wrong };
  } else {
    const acc = str(fd, "accepted_answers")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!acc.length) return { ok: false, error: "SPR needs at least one accepted answer." };
    accepted = acc;
    if (!correct) return { ok: false, error: "Correct answer is required." };
    explanation = { solution };
  }

  if (id) {
    await sql`
      update questions set
        section=${section}, domain=${domain}, skill=${skill}, difficulty=${difficulty},
        stimulus_type=${stimulusType}, stimulus=${stimulus ? sql.json(stimulus as object) : null},
        stem=${stem}, answer_type=${answerType}, choices=${choices ? sql.json(choices) : null},
        correct_answer=${correct}, accepted_answers=${accepted ? sql.json(accepted) : null},
        explanation=${sql.json(explanation)}, status=${str(fd, "status") || "draft"},
        updated_at=now()
      where id=${id}
    `;
  } else {
    await sql`
      insert into questions
        (section, domain, skill, difficulty, stimulus_type, stimulus, stem, answer_type,
         choices, correct_answer, accepted_answers, explanation, status)
      values
        (${section}, ${domain}, ${skill}, ${difficulty}, ${stimulusType},
         ${stimulus ? sql.json(stimulus as object) : null}, ${stem}, ${answerType},
         ${choices ? sql.json(choices) : null}, ${correct},
         ${accepted ? sql.json(accepted) : null}, ${sql.json(explanation)},
         ${str(fd, "status") || "draft"})
    `;
  }
  return { ok: true };
}

export async function createQuestionAction(_prev: QResult | null, fd: FormData): Promise<QResult> {
  await requireAdmin();
  const res = await saveQuestion(fd);
  if (res.ok) {
    revalidatePath("/admin/questions");
    revalidatePath("/admin/questions/new");
  }
  return res;
}

export async function updateQuestionAction(id: string, _prev: QResult | null, fd: FormData): Promise<QResult> {
  await requireAdmin();
  const res = await saveQuestion(fd, id);
  if (res.ok) {
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${id}`);
  }
  return res;
}

export async function importQuestionsAction(_prev: QResult | null, fd: FormData): Promise<QResult> {
  await requireAdmin();
  const raw = str(fd, "json");
  if (!raw) return { ok: false, error: "Paste JSON first." };
  let list: Record<string, unknown>[];
  try {
    const parsed = JSON.parse(raw);
    list = Array.isArray(parsed) ? parsed : parsed.questions;
    if (!Array.isArray(list)) throw new Error("bad shape");
  } catch {
    return { ok: false, error: "Invalid JSON — expected an array of question objects." };
  }
  let count = 0;
  for (const q of list) {
    const f = new FormData();
    for (const [k, v] of Object.entries(q)) {
      if (v === null || v === undefined) continue;
      if (k === "stimulus") {
        f.set("stimulus_json", JSON.stringify(v));
        f.set("stimulus_type", String(q.stimulus_type ?? "text"));
      } else if (k === "choices" && Array.isArray(v)) {
        v.forEach((c, i) => f.set(`choice_${LETTERS[i]}`, String(c)));
      } else if (k === "explanation" && typeof v === "object") {
        const ex = v as { solution?: string; wrong?: Record<string, string> };
        if (ex.solution) f.set("explanation_solution", ex.solution);
        for (const [l, r] of Object.entries(ex.wrong ?? {})) f.set(`wrong_${l}`, r);
      } else if (k === "accepted_answers" && Array.isArray(v)) {
        f.set("accepted_answers", v.join(","));
      } else {
        f.set(k, String(v));
      }
    }
    f.set("section", String(q.section));
    f.set("domain", String(q.domain));
    f.set("skill", String(q.skill));
    f.set("difficulty", String(q.difficulty));
    f.set("answer_type", String(q.answer_type));
    f.set("stem", String(q.stem));
    f.set("correct_answer", String(q.correct_answer));
    f.set("status", "approved");
    const res = await saveQuestion(f);
    if (res.ok) count++;
    else return { ok: false, error: `Item ${count + 1} failed: ${res.error}` };
  }
  revalidatePath("/admin/questions");
  return { ok: true, error: undefined };
}
