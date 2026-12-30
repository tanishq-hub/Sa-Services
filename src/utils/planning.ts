export function monthlyBudget(income: number, essential: number, flexible: number, debt: number) {
  const spent = essential + flexible + debt;
  return { spent, surplus: income - spent, savingsRate: income ? (income - spent) * 100 / income : 0 };
}

export function reservePlan(essential: number, months: number, saved: number, monthly: number) {
  const target = essential * months;
  const gap = Math.max(0, target - saved);
  return { target, gap, monthsNeeded: !gap ? 0 : monthly ? Math.ceil(gap / monthly) : null };
}

// End-of-month deposits with a constant nominal annual rate compounded monthly.
export function goalPlan(target: number, saved: number, years: number, rate: number) {
  const r = rate / 1200;
  const months = years * 12;
  const growth = (n: number) => Math.expm1(n * Math.log1p(r));
  const factor = (n: number) => r ? growth(n) / r : n;
  const monthly = Math.max(0, (target - saved * (1 + growth(months))) / factor(months));
  const points = Array.from({ length: years + 1 }, (_, i) => {
    const n = i * 12;
    return [saved + monthly * n, saved * (1 + growth(n)) + monthly * factor(n)];
  });
  return { monthly, points, total: points[years][1], contributed: points[years][0] };
}

// A user-defined self-check, with each goal contributing one third of the score.
export function healthScore(income: number, costs: number, debt: number, saved: number,
  targetRate: number, debtLimit: number, reserveMonths: number) {
  const surplus = income - costs - debt;
  const parts = [
    Math.min(1, Math.max(0, surplus) * 100 / (income * targetRate)),
    debt ? Math.min(1, income * debtLimit / (100 * debt)) : 1,
    costs + debt ? Math.min(1, saved / ((costs + debt) * reserveMonths)) : 1,
  ];
  return { parts, score: Math.round(parts.reduce((a, b) => a + b) * 100 / parts.length) };
}
