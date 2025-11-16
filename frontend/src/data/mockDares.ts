import type { Dare } from "@/types/dare";

export const mockDares: Dare[] = [
  {
    id: 0,
    creator: "5DareCreator11111111111111111111111111111111",
    description: "Publish a 10-minute live stream of the ice plunge in Kusama merch",
    evidenceLink: "https://ipfs.truthorslash.xyz/plunge",
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
    believersPool: 4.5,
    doubtersPool: 2.1,
    creatorStake: 1,
    status: "open",
  },
  {
    id: 1,
    creator: "5FunkyOracle88888888888888888888888888888888",
    description: "Convince Gavin Wood to wear VR goggles for a full presentation",
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString(),
    believersPool: 6.2,
    doubtersPool: 5.4,
    creatorStake: 1.5,
    status: "locked",
  },
  {
    id: 2,
    creator: "5WinningLegend222222222222222222222222222222",
    description: "Deploy a community NFT drop with 500 mints in 48h",
    evidenceLink: "https://truthorslash.xyz/nft",
    deadline: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    believersPool: 5,
    doubtersPool: 2,
    creatorStake: 1,
    status: "resolved",
    result: true,
  },
];
