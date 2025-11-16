"use client";

import { create } from "zustand";
import type { InjectedAccountWithMeta } from "@polkadot/extension-inject/types";

interface WalletState {
  accounts: InjectedAccountWithMeta[];
  selected?: InjectedAccountWithMeta;
  status: "idle" | "connecting" | "connected" | "error";
  error?: string;
  connect: () => Promise<void>;
  selectAccount: (address: string) => void;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  accounts: [],
  status: "idle",
  async connect() {
    try {
      set({ status: "connecting", error: undefined });
      if (typeof window === "undefined") {
        throw new Error("Wallet only available in browser environment");
      }
      const { web3Enable, web3Accounts } = await import("@polkadot/extension-dapp");
      await web3Enable("Truth or Slash");
      const accounts = await web3Accounts();
      if (!accounts.length) {
        set({
          status: "error",
          error: "No accounts detected. Approve the extension and try again.",
        });
        return;
      }
      set({
        accounts,
        selected: accounts[0],
        status: "connected",
      });
    } catch (error) {
      console.error(error);
      set({ status: "error", error: (error as Error).message });
    }
  },
  selectAccount(address) {
    const { accounts } = get();
    const selected = accounts.find((acc) => acc.address === address);
    if (selected) {
      set({ selected });
    }
  },
}));
