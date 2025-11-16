"use client";

import { useWalletStore } from "@/stores/wallet";
import { useTransition } from "react";
import clsx from "clsx";

export function WalletButton() {
  const { connect, accounts, selected, selectAccount, status, error } =
    useWalletStore();
  const [isPending, startTransition] = useTransition();

  const handleConnect = () => {
    startTransition(async () => {
      await connect();
    });
  };

  const connected = status === "connected" && selected;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleConnect}
        className={clsx(
          "w-full rounded-full px-4 py-2 text-sm font-semibold transition",
          connected
            ? "bg-emerald-400/10 text-emerald-200 border border-emerald-400/40"
            : "bg-white/10 text-white border border-white/30 hover:bg-white/20"
        )}
        disabled={isPending}
      >
        {connected
          ? `Connected: ${selected.meta.name || selected.address.slice(0, 6)}...`
          : isPending || status === "connecting"
          ? "Connecting..."
          : "Connect Wallet"}
      </button>
      {connected && accounts.length > 1 && (
        <select
          className="w-full rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-sm"
          value={selected.address}
          onChange={(event) => selectAccount(event.target.value)}
        >
          {accounts.map((account) => (
            <option key={account.address} value={account.address}>
              {account.meta.name || account.address.slice(0, 12)}
            </option>
          ))}
        </select>
      )}
      {status === "error" && error && (
        <p className="text-sm text-rose-300">{error}</p>
      )}
    </div>
  );
}
