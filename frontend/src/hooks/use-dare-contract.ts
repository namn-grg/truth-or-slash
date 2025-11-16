"use client";

import { useEffect, useState } from "react";
import type { ApiPromise } from "@polkadot/api";
import type { Abi, ContractPromise } from "@polkadot/api-contract";
import { CONTRACT_ADDRESS, CONTRACT_METADATA_PATH, PASEO_ENDPOINT } from "@/lib/config";

interface UseDareContractResult {
  status: "idle" | "loading" | "ready" | "error";
  contract?: ContractPromise;
  api?: ApiPromise;
  error?: string;
}

export function useDareContract(): UseDareContractResult {
  const [state, setState] = useState<UseDareContractResult>({ status: "idle" });

  const [metadata, setMetadata] = useState<Abi | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadMetadata = async () => {
      try {
        const response = await fetch(CONTRACT_METADATA_PATH);
        if (!response.ok) {
          throw new Error("Failed to load contract metadata");
        }
        const json = (await response.json()) as Abi;
        if (mounted) {
          setMetadata(json);
        }
      } catch (error) {
        console.error(error);
        if (mounted) {
          setState({ status: "error", error: (error as Error).message });
        }
      }
    };
    loadMetadata();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (typeof window === "undefined" || !metadata) {
        return;
      }
      setState({ status: "loading" });
      try {
        const [{ ApiPromise, WsProvider }, { ContractPromise }] = await Promise.all([
          import("@polkadot/api"),
          import("@polkadot/api-contract"),
        ]);
        const provider = new WsProvider(PASEO_ENDPOINT);
        const api = await ApiPromise.create({ provider });
        const contract = new ContractPromise(api, metadata, CONTRACT_ADDRESS);
        if (!mounted) {
          await api.disconnect();
          return;
        }
        setState({ status: "ready", api, contract });
      } catch (error) {
        console.error(error);
        setState({ status: "error", error: (error as Error).message });
      }
    })();

    return () => {
      mounted = false;
      setState({ status: "idle" });
    };
  }, [metadata]);

  return state;
}
