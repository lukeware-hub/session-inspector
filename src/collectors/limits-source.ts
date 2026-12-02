let hasAccountLimits = false

// True once the account usage endpoint has answered: its windows then win over the ones a response reports, which
// lag behind and miss usage from other sessions and devices.
export function usesAccountLimits(): boolean {
  return hasAccountLimits
}

export function markAccountLimits(): void {
  hasAccountLimits = true
}

// A new session start goes back to the responses' windows until the endpoint answers again.
export function resetAccountLimits(): void {
  hasAccountLimits = false
}
