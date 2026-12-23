import { Banknote, Receipt } from 'lucide-react';
import { CURRENCIES, CURRENCY_LOCALES, formatCurrency, type Currency } from '@esperia/shared';
import { EmptyState, FullPageSpinner, PageHeader, StatCard } from '@esperia/shared-ux';

import { useEmployees } from '@/lib/use-employees';
import { useCompensation } from '../use-compensation';

const CURRENCY_NAMES: Record<Currency, string> = { USD: 'US payroll', INR: 'India payroll' };

export default function FinanceDashboardPage() {
  const { employees, loading: loadingEmployees } = useEmployees();
  const { records, loading: loadingPay, error } = useCompensation();
  if (loadingEmployees || loadingPay) return <FullPageSpinner />;
  if (error) return <EmptyState title="Could not load payroll" description={error.message} />;

  const onPayroll = new Set(employees.filter((e) => e.status !== 'terminated').map((e) => e.id));

  // Separate totals per currency: no exchange rates, so nothing goes stale.
  const totals = new Map<Currency, { annual: number; people: number }>();
  for (const r of records) {
    if (!onPayroll.has(r.employeeId)) continue;
    const t = totals.get(r.currency) ?? { annual: 0, people: 0 };
    t.annual += r.salary;
    t.people += 1;
    totals.set(r.currency, t);
  }
  const currencies = CURRENCIES.filter((c) => totals.has(c));

  return (
    <>
      <PageHeader
        title="Finance"
        description="Payroll, expenses and budgets. Totals are shown per currency."
      />
      {currencies.length === 0 ? (
        <EmptyState icon={<Banknote />} title="No payroll data yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {currencies.map((c) => {
            const t = totals.get(c)!;
            const fmt = (n: number) => formatCurrency(n, c, CURRENCY_LOCALES[c]);
            return (
              <StatCard
                key={c}
                label={`${CURRENCY_NAMES[c]} (${c})`}
                value={fmt(t.annual)}
                hint={`${fmt(t.annual / 12)} per month · ${t.people} ${t.people === 1 ? 'person' : 'people'}`}
                icon={<Banknote />}
              />
            );
          })}
        </div>
      )}
      <EmptyState
        className="mt-6"
        icon={<Receipt />}
        title="Expenses and budgets"
        description="Build expense tracking and budget pages here, under src/modules/finance."
      />
    </>
  );
}
