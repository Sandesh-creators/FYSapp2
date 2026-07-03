"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Textarea, Card } from "@/components/ui";
import { CategoryPicker } from "./Badges";
import type { Category } from "@/types";

export function CreateTicketForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [category, setCategory] = useState<Category>("GENERAL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, shortDescription, fullDescription, category }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Could not create ticket.");
      return;
    }
    router.push("/tickets");
    router.refresh();
  }

  return (
    <Card className="p-5">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Category">
          <CategoryPicker value={category} onChange={setCategory} />
        </Field>
        <Field label="Title" htmlFor="title" hint="A short headline for the issue.">
          <Input
            id="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Kitchen faucet won't stop dripping"
          />
        </Field>
        <Field
          label="Short summary"
          htmlFor="short"
          hint="One line shown in the ticket list."
        >
          <Input
            id="short"
            required
            maxLength={120}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="e.g. Constant drip from the bathroom faucet"
          />
        </Field>
        <Field
          label="Full description"
          htmlFor="full"
          hint="Symptoms, when it started, anything you've tried, model numbers."
        >
          <Textarea
            id="full"
            required
            rows={5}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Describe the problem in detail…"
          />
        </Field>

        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Creating…" : "Submit ticket"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
