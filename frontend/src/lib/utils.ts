export function formatKsm(value: number): string {
  if (value >= 1) {
    return `${value.toFixed(2)} KSM`;
  }
  return `${(value * 1000).toFixed(0)} mKSM`;
}

export function calcOdds(believers: number, doubters: number, creatorStake = 0) {
  const total = believers + doubters + creatorStake;
  if (!total) {
    return { believersPct: 50, doubtersPct: 50 };
  }
  return {
    believersPct: Math.round(((believers + creatorStake) / total) * 100),
    doubtersPct: Math.round((doubters / total) * 100),
  };
}

export function timeLeft(deadline: string) {
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}
