"use client";

import { CreateDareForm } from "@/components/create-dare-form";
import { WalletButton } from "@/components/wallet-button";
import { DareCard } from "@/components/dare-card";
import { PASEO_ENDPOINT, CONTRACT_ADDRESS } from "@/lib/config";
import { useDares } from "@/hooks/use-dares";

export default function Home() {
  const { dares, status } = useDares();
  const openDares = dares.filter((dare) => dare.status === "open");
  const totalPot = dares.reduce(
    (acc, dare) => acc + dare.believersPool + dare.doubtersPool + dare.creatorStake,
    0
  );

  return (
    <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col gap-12 px-6 pb-16 pt-24 text-white md:px-10">
      <section className="flex flex-col gap-8 rounded-3xl border border-white/15 bg-white/5 p-8 shadow-xl backdrop-blur">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-white/60">
              Truth or Slash
            </p>
            <h1 className="mt-2 text-4xl font-semibold leading-tight md:text-5xl">
              Stake on dares. Cheer on chaos.
            </h1>
            <p className="mt-3 max-w-2xl text-base text-white/70">
              Built for Kusama demos: creators lock native tokens, believers back
              completion, doubters fade the dare, and a privileged oracle settles the
              truth on-chain. Winners split the pot instantly.
            </p>
          </div>
          <div className="w-full max-w-sm">
            <WalletButton />
          </div>
        </div>
        <div className="grid gap-4 rounded-2xl border border-white/10 bg-black/40 p-6 sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/50">Open dares</p>
            <p className="mt-2 text-3xl font-semibold">{openDares.length}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-white/50">Total staked</p>
            <p className="mt-2 text-3xl font-semibold">{totalPot.toFixed(2)} KSM</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-white/50">Paseo endpoint</p>
            <p className="mt-2 text-sm text-white/80">{PASEO_ENDPOINT}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs uppercase tracking-widest text-white/60">
          <span className="rounded-full border border-white/10 px-4 py-1">
            Contract: {CONTRACT_ADDRESS}
          </span>
          <span className="rounded-full border border-white/10 px-4 py-1">
            Oracle settled MVP
          </span>
          <span className="rounded-full border border-white/10 px-4 py-1">
            Wallet: Polkadot Extension
          </span>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <header className="flex flex-col gap-2">
            <p className="text-sm uppercase tracking-[0.3em] text-white/50">
              Active dare feed
            </p>
            <h2 className="text-3xl font-semibold">Live markets</h2>
            <p className="text-sm text-white/60">
              This mocked feed will be swapped with live contract reads once the Paseo
              deployment goes live.
            </p>
          </header>
          <div className="grid gap-6 md:grid-cols-2">
            {dares.map((dare) => (
              <DareCard key={dare.id} dare={dare} />
            ))}
            {status === "loading" && (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 p-6 text-white/60">
                Connecting to contract...
              </div>
            )}
          </div>
        </div>
        <div className="space-y-6">
          <CreateDareForm
            onSubmit={async (payload) => {
              console.info("Create dare payload", payload);
            }}
          />
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 text-sm text-white/70">
            <p className="text-xs uppercase tracking-widest text-white/60">
              Coming soon
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Contract metadata loader + auto-generated typings.</li>
              <li>Believer/doubter modals with stake slider + unit conversion.</li>
              <li>My Positions tab pulling from Mapping data.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
