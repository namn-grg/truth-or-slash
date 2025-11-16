"use client";

import { useState } from "react";

interface Props {
  onSubmit?: (payload: {
    description: string;
    evidenceLink?: string;
    deadline: string;
    stake: number;
  }) => Promise<void> | void;
}

const defaultDeadline = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);

export function CreateDareForm({ onSubmit }: Props) {
  const [description, setDescription] = useState("");
  const [evidenceLink, setEvidenceLink] = useState("");
  const [deadline, setDeadline] = useState(defaultDeadline());
  const [stake, setStake] = useState("1");
  const [status, setStatus] = useState<"idle" | "pending" | "done">("idle");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("pending");
    try {
      await onSubmit?.({
        description,
        evidenceLink,
        deadline: new Date(deadline).toISOString(),
        stake: Number(stake || 0),
      });
      setDescription("");
      setEvidenceLink("");
      setDeadline(defaultDeadline());
      setStake("1");
      setStatus("done");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (error) {
      console.error(error);
      setStatus("idle");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-white/10 bg-black/30 p-6 text-white shadow-2xl backdrop-blur"
    >
      <p className="text-sm uppercase tracking-wide text-white/60">Create Dare</p>
      <textarea
        required
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Describe the challenge..."
        className="mt-4 w-full rounded-2xl border border-white/10 bg-black/20 p-4 text-sm focus:border-white/40"
        rows={3}
      />
      <label className="mt-4 flex flex-col text-xs uppercase tracking-wide text-white/60">
        Evidence link
        <input
          value={evidenceLink}
          onChange={(event) => setEvidenceLink(event.target.value)}
          placeholder="https://"
          className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm"
        />
      </label>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-xs uppercase tracking-wide text-white/60">
          Deadline
          <input
            type="datetime-local"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
            className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs uppercase tracking-wide text-white/60">
          Creator stake (KSM)
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={stake}
            onChange={(event) => setStake(event.target.value)}
            className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm"
          />
        </label>
      </div>
      <button
        type="submit"
        className="mt-6 w-full rounded-full bg-white px-6 py-3 text-center text-sm font-semibold text-black transition hover:bg-white/80"
        disabled={status === "pending"}
      >
        {status === "pending" ? "Submitting..." : "Launch dare"}
      </button>
      {status === "done" && (
        <p className="mt-3 text-center text-sm text-emerald-200">
          Dare submitted. Pending confirmation...
        </p>
      )}
    </form>
  );
}
