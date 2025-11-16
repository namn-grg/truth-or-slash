export type DareStatus = "open" | "locked" | "resolved";

export type DareSide = "believer" | "doubter";

export interface Dare {
  id: number;
  creator: string;
  description: string;
  evidenceLink?: string;
  deadline: string;
  believersPool: number;
  doubtersPool: number;
  creatorStake: number;
  status: DareStatus;
  result?: boolean;
}
