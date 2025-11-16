"use client";

import { useEffect, useState } from "react";
import { useDareContract } from "@/hooks/use-dare-contract";
import type { Dare, DareStatus } from "@/types/dare";
import { mockDares } from "@/data/mockDares";
import { CONTRACT_ADDRESS } from "@/lib/config";
import { useWalletStore } from "@/stores/wallet";
import type { ContractOptions } from "@polkadot/api-contract/types";
import type { WeightV2 } from "@polkadot/types/interfaces";

interface UseDaresResult {
  dares: Dare[];
  status: "loading" | "ready" | "error";
  error?: string;
}

export function useDares(): UseDaresResult {
  const { status: contractStatus, contract } = useDareContract();
  const { selected } = useWalletStore();
  const [state, setState] = useState<UseDaresResult>({
    dares: mockDares,
    status: "loading",
  });

  const canQuery =
    contractStatus === "ready" &&
    contract &&
    CONTRACT_ADDRESS &&
    !CONTRACT_ADDRESS.toLowerCase().includes("placeholder");

  useEffect(() => {
    let cancelled = false;
    const fetchDares = async () => {
      if (!canQuery || !contract || !contract.api) {
        if (!cancelled) {
          setState({
            dares: mockDares,
            status: contractStatus === "error" ? "error" : "loading",
          });
        }
        return;
      }
      try {
        const gasLimit = contract.api.registry.createType("WeightV2", {
          refTime: 1_000_000_000,
          proofSize: 1_000_000_000,
        }) as WeightV2;
        const callOptions: ContractOptions = {
          value: 0,
          storageDepositLimit: null,
          gasLimit,
        };
        const caller = selected?.address ?? contract.address;
        const nextIdQuery = await contract.query.getNextDareId(caller, callOptions);
        if (nextIdQuery.result.isErr || !nextIdQuery.output) {
          throw new Error(nextIdQuery.result.asErr?.toString() || "Failed to read dare count");
        }
        const nextIdPrimitive = nextIdQuery.output.toPrimitive() as number | string;
        const nextId = Number(nextIdPrimitive ?? 0);
        const fetched: Dare[] = [];
        for (let id = 0; id < nextId; id += 1) {
          const dareQuery = await contract.query.getDare(caller, callOptions, id);
          if (dareQuery.result.isErr || !dareQuery.output) {
            continue;
          }
          const decoded = decodeDare(id, dareQuery.output.toPrimitive());
          if (decoded) {
            fetched.push(decoded);
          }
        }
        if (!cancelled) {
          setState({ dares: fetched.length ? fetched : mockDares, status: "ready" });
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setState({
            dares: mockDares,
            status: "error",
            error: (error as Error).message,
          });
        }
      }
    };

    fetchDares();

    return () => {
      cancelled = true;
    };
  }, [canQuery, contractStatus, contract, selected?.address]);

  return state;
}

const PLANCK = BigInt("1000000000000");

function balanceToKsm(value: unknown): number {
  try {
    const normalized =
      typeof value === "string" || typeof value === "number" || typeof value === "bigint"
        ? value
        : 0;
    const big = BigInt(normalized);
    return Number(big) / Number(PLANCK);
  } catch {
    return 0;
  }
}

function parseStatus(status: Record<string, unknown> | undefined): DareStatus {
  if (status?.Open !== undefined) return "open";
  if (status?.ClosedPendingPayout !== undefined) return "locked";
  if (status?.Resolved !== undefined) return "resolved";
  return "open";
}

function parseOptionBool(value: unknown): boolean | undefined {
  if (value == null) return undefined;
  if (typeof value === "boolean") return value;
  if (typeof value === "object" && "Some" in (value as Record<string, unknown>)) {
    const inner = (value as { Some?: unknown }).Some;
    if (typeof inner === "boolean") {
      return inner;
    }
    if (inner != null) {
      return Boolean(inner);
    }
  }
  return undefined;
}

function decodeDare(id: number, primitive: unknown): Dare | null {
  if (!primitive || typeof primitive !== "object") {
    return null;
  }
  const option = primitive as { Some?: Record<string, unknown> | null };
  if (!("Some" in option) || option.Some == null) {
    return null;
  }
  const source = option.Some as Record<string, unknown>;
  return {
    id,
    creator: String(source.creator ?? ""),
    description: String(source.description ?? ""),
    evidenceLink: source["evidence_link"] ? String(source["evidence_link"]) : undefined,
    deadline: new Date(Number(source.deadline ?? 0)).toISOString(),
    believersPool: balanceToKsm(source.believers_pool),
    doubtersPool: balanceToKsm(source.doubters_pool),
    creatorStake: balanceToKsm(source.creator_stake),
    status: parseStatus(source.status as Record<string, unknown> | undefined),
    result: parseOptionBool(source.result),
  };
}
