import { requireAdmin } from "@/lib/auth";
import QuestionForm from "../QuestionForm";
import { createQuestionAction } from "../actions";

export const metadata = { title: "New question — Admin" };

export default async function NewQuestionPage() {
  await requireAdmin();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">New question</h1>
      <p className="mt-1 text-sm text-zinc-500">Saved as draft until you approve it.</p>
      <div className="mt-6">
        <QuestionForm action={createQuestionAction} submitLabel="Create draft" />
      </div>
    </main>
  );
}
