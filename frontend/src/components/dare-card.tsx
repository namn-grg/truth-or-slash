"use client";

import type { Dare, DareSide } from "@/types/dare";
import { calcOdds, formatKsm, timeLeft } from "@/lib/utils";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { StakeModal } from "@/components/stake-modal";

interface DareCardProps {
  dare: Dare;
}

export function DareCard({ dare }: DareCardProps) {
  const [countdown, setCountdown] = useState(timeLeft(dare.deadline));
  const [modal, setModal] = useState<null | DareSide>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(timeLeft(dare.deadline));
    }, 30_000);
    return () => clearInterval(timer);
  }, [dare.deadline]);

  const odds = calcOdds(dare.believersPool, dare.doubtersPool, dare.creatorStake);
  const totalPot = dare.creatorStake + dare.believersPool + dare.doubtersPool;

  return (
    <article
      className="group rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 to-white/0 p-6 text-white backdrop-blur"
    >
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-white/60">
        <span>#{dare.id.toString().padStart(3, "0")}</span>
        <span>{dare.status === "open" ? countdown : dare.status.toUpperCase()}</span>
      </div>
      <h3 className="mt-3 text-xl font-semibold leading-tight">
        {dare.description}
      </h3>
      <p className="mt-2 text-sm text-white/70">
        Creator {dare.creator.slice(0, 8)}... staked {formatKsm(dare.creatorStake)}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
        <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4">
          <p className="text-xs uppercase tracking-wide text-emerald-200/80">
            Believers
          </p>
          <p className="mt-2 text-2xl font-semibold text-emerald-100">
            {odds.believersPct}%
          </p>
          <p className="text-xs text-emerald-100/70">{formatKsm(dare.believersPool)}</p>
        </div>
        <div className="rounded-2xl border border-rose-300/20 bg-rose-400/10 p-4">
          <p className="text-xs uppercase tracking-wide text-rose-200/80">
            Doubters
          </p>
          <p className="mt-2 text-2xl font-semibold text-rose-100">
            {odds.doubtersPct}%
          </p>
          <p className="text-xs text-rose-100/70">{formatKsm(dare.doubtersPool)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-white/70">Total pot</span>
        <span className="font-semibold">{formatKsm(totalPot)}</span>
      </div>
      <div className="mt-6 flex gap-3">
        <button
          className={clsx(
            "flex-1 rounded-2xl border px-4 py-2 text-sm font-semibold transition",
            dare.status === "open"
              ? "border-emerald-300/40 bg-emerald-400/15 hover:bg-emerald-400/25"
              : "cursor-not-allowed border-white/10 text-white/50"
          )}
          disabled={dare.status !== "open"}
          onClick={() => setModal("believer")}
        >
          Bet success
        </button>
        <button
          className={clsx(
            "flex-1 rounded-2xl border px-4 py-2 text-sm font-semibold transition",
            dare.status === "open"
              ? "border-rose-300/40 bg-rose-400/15 hover:bg-rose-400/25"
              : "cursor-not-allowed border-white/10 text-white/50"
          )}
          disabled={dare.status !== "open"}
          onClick={() => setModal("doubter")}
        >
          Bet fail
        </button>
      </div>
      {dare.evidenceLink && (
        <a
          className="mt-4 inline-flex items-center text-xs text-white/60 underline hover:text-white"
          href={dare.evidenceLink}
          target="_blank"
          rel="noreferrer"
        >
          Evidence ↗
        </a>
      )}
      {modal && (
        <StakeModal
          dare={dare}
          side={modal}
          open
          onClose={() => setModal(null)}
          onSubmit={async (amount) => {
            console.info("Stake", modal, dare.id, amount);
          }}
        />
      )}
    </article>
  );
}
