export function getCurrentParentPlan(user) {
  const profile = user?.parentProfile ?? user?.ParentProfile;
  const plan = profile?.subscriptionPlan ?? profile?.SubscriptionPlan;
  return {
    id: profile?.subscriptionPlanId ?? profile?.SubscriptionPlanId ?? plan?.id ?? plan?.Id ?? null,
    name: plan?.name ?? plan?.Name ?? profile?.currentPlan ?? profile?.CurrentPlan ?? null,
    price: plan?.price ?? plan?.Price ?? profile?.currentPlanPrice ?? profile?.CurrentPlanPrice ?? null,
  };
}

function knownPlanTier(plan) {
  const labels = [plan?.code, plan?.name, typeof plan === "string" ? plan : null]
    .filter(Boolean)
    .map((label) => String(label).trim().toLowerCase());
  if (labels.some((label) => /(^|[^a-z])free([^a-z]|$)/.test(label))) return 0;
  if (labels.some((label) => /(^|[^a-z])plus([^a-z]|$)/.test(label))) return 1;
  if (labels.some((label) => /(^|[^a-z])pro([^a-z]|$)/.test(label))) return 2;
  return null;
}

export function isPlanDowngrade(candidatePlan, currentPlan) {
  if (!candidatePlan || !currentPlan) return false;

  const candidateTier = knownPlanTier(candidatePlan);
  const currentTier = knownPlanTier(currentPlan);
  if (candidateTier !== null && currentTier !== null) {
    return candidateTier < currentTier;
  }

  const candidatePrice = candidatePlan.price;
  const currentPrice = currentPlan.price;
  return candidatePrice !== null
    && candidatePrice !== undefined
    && currentPrice !== null
    && currentPrice !== undefined
    && Number.isFinite(Number(candidatePrice))
    && Number.isFinite(Number(currentPrice))
    && Number(candidatePrice) < Number(currentPrice);
}

export function hasProPlan(user) {
  const { name } = getCurrentParentPlan(user);
  return String(name ?? "").trim().toLowerCase() === "pro";
}
