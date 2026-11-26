export type Plan = 'free' | 'pro';

// The header's sign-in link on any page that resumes the session: Sign in, or Account with the caller's plan.
// Header.astro writes both states into data attributes, so this needs no strings of its own.
export function renderNav(signedIn: boolean, plan?: Plan, accountHref?: string) {
  const link = document.querySelector<HTMLAnchorElement>('.nav-sign-in');
  const label = link?.querySelector('.nav-label');
  const chip = link?.querySelector<HTMLElement>('.nav-plan');
  if (!link || !label || !chip) return;
  const data = link.dataset;
  const chipPlan = signedIn ? plan : undefined;
  const planLabels: Record<Plan, string | undefined> = { free: data.planFree, pro: data.planPro };
  link.setAttribute('href', signedIn ? (accountHref ?? data.accountHref ?? '') : (data.signInHref ?? ''));
  label.textContent = (signedIn ? data.accountLabel : data.signInLabel) ?? '';
  link.toggleAttribute('data-signed-in', signedIn);
  chip.hidden = !chipPlan;
  chip.textContent = chipPlan ? (planLabels[chipPlan] ?? '') : '';
  chip.classList.toggle('pro', chipPlan === 'pro');
  if (chipPlan) link.setAttribute('aria-label', `${data.accountLabel}, ${chip.textContent}`);
  else link.removeAttribute('aria-label');
}
