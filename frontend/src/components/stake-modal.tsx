"use client";

import { useState } from "react";
import clsx from "clsx";
import type { Dare, DareSide } from "@/types/dare";
import { formatKsm } from "@/lib/utils";

interface StakeModalProps {
  dare: Dare;
  side: DareSide;
  open: boolean;
  onClose: () => void;
  onSubmit?: (amount: number) => Promise<void> | void;
}

export function StakeModal({ dare, side, open, onClose, onSubmit }: StakeModalProps) {
  const [amount, setAmount] = useState("0.5");
  const [status, setStatus] = useState<"idle" | "pending">("idle");

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("pending");
    try {
      await onSubmit?.(Number(amount));
      setStatus("idle");
      onClose();
    } catch (error) {
      console.error(error);
      setStatus("idle");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-black/80 p-6 text-white">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/50">Stake</p>
            <h3 className="text-2xl font-semibold">{dare.description}</h3>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white">
            ✕
          </button>
        </header>
        <p className="mt-3 text-sm text-white/70">
          You are staking <strong>{side === "believer" ? "Success" : "Fail"}</strong>. Winners split the pot
          proportionally. Creator stake counts on the believers side.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="flex flex-col text-xs uppercase tracking-widest text-white/60">
            Amount (KSM)
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-2 rounded-2xl border border-white/20 bg-black/40 p-3 text-white"
            />
          </label>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">
            <p>
              Current pot: {formatKsm(dare.creatorStake + dare.believersPool + dare.doubtersPool)}
            </p>
            <p>
              Odds: {side === "believer" ? "Believers" : "Doubters"} share ~
              {side === "believer" ? "60%" : "40%"} currently (mocked estimate).
            </p>
          </div>
          <button
            type="submit"
            className={clsx(
              "w-full rounded-full px-6 py-3 text-sm font-semibold",
              side === "believer"
                ? "bg-emerald-400 text-black hover:bg-emerald-300"
                : "bg-rose-400 text-black hover:bg-rose-300"
            )}
            disabled={status === "pending"}
          >
            {status === "pending" ? "Submitting..." : "Confirm stake"}
          </button>
        </form>
      </div>
    </div>
  );
}
