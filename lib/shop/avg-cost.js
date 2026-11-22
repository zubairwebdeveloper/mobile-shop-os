// Weighted average cost: naya maal aane par purani aur nayi cost ka wazni ausat.
export function weightedAvgCost(stock, avgCost, qty, unitCost) {
  const have = Math.max(0, stock || 0);
  const total = have + qty;
  if (total <= 0) return 0;
  return Math.round((have * (avgCost || 0) + qty * unitCost) / total);
}
