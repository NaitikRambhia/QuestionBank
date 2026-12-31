import { requireAdmin } from "@/lib/auth";
import ImportForm from "./ImportForm";
import { importQuestionsAction } from "../actions";

export const metadata = { title: "Import questions — Admin" };

export default async function ImportPage() {
  await requireAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Import questions</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Paste a JSON array of question objects (same format as <code>content/samples-batch-01.json</code>).
        Everything imports as <strong>draft</strong> — approve individually afterwards.
      </p>
      <div className="mt-6">
        <ImportForm action={importQuestionsAction} />
      </div>
    </main>
  );
}
