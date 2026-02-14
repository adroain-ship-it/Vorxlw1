/**
 * Throughput calculations for Total Bandwidth Available (proxy aggregators).
 * Market standard: 5 Mbps per active node.
 */

const MBPS_PER_NODE = 5
const SECONDS_PER_DAY = 86400
/** Bits per byte for megabit → GB: (Mbps * s) / 8000 = GB (since 8 Mbit = 1 MB, 8000 Mbit·s = 1000 MB·s ≈ GB·s for capacity) */
const CAPACITY_DIVISOR = 8000

export interface ThroughputResult {
  total_bandwidth_mbps: number
  total_bandwidth_gbps: number
  daily_capacity_gb: number
  daily_capacity_tb: number
}

/**
 * Computes total bandwidth and daily data capacity from active node count.
 * @param activeNodes - Number of nodes with is_active = true
 */
export function computeThroughput(activeNodes: number): ThroughputResult {
  const total_bandwidth_mbps = activeNodes * MBPS_PER_NODE
  const total_bandwidth_gbps = total_bandwidth_mbps / 1000
  const daily_capacity_gb = (activeNodes * MBPS_PER_NODE * SECONDS_PER_DAY) / CAPACITY_DIVISOR
  const daily_capacity_tb = daily_capacity_gb / 1000
  return {
    total_bandwidth_mbps,
    total_bandwidth_gbps,
    daily_capacity_gb,
    daily_capacity_tb,
  }
}
