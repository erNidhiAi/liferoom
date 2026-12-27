import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Coffee, ShoppingBag, Utensils, Train, Home } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SoftModal } from '../components/ui/Primitives';
import { filterTransactionsForMonth } from '../utils/plannerLogic';
import { finance_jars } from '../assets/illustrations';

export function FinancePage() {
  const { state, today, addTransaction, deleteTransaction, contributeJar } = usePlanner();
  const [addOpen, setAddOpen] = useState(false);
  const [receiptScope, setReceiptScope] = useState<'month' | 'all'>('month');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState('Coffee & Treats');

  const cur = state.preferences.currency;
  const quickChips =
    cur === '₹'
      ? [
          { label: 'Chai & snack', amount: 120, category: 'Coffee & Treats' },
          { label: 'Groceries', amount: 850, category: 'Groceries' },
          { label: 'Takeaway', amount: 350, category: 'Dining' },
          { label: 'Metro / auto', amount: 80, category: 'Transit' },
          { label: 'Small gift', amount: 500, category: 'Home' },
        ]
      : cur === '¥'
        ? [
            { label: 'Matcha latte', amount: 550, category: 'Coffee & Treats' },
            { label: 'Groceries', amount: 3200, category: 'Groceries' },
            { label: 'Ramen night', amount: 1200, category: 'Dining' },
            { label: 'Train card', amount: 600, category: 'Transit' },
            { label: 'Small gift', amount: 2500, category: 'Home' },
          ]
        : [
            { label: 'Oat latte', amount: 6, category: 'Coffee & Treats' },
            { label: 'Groceries', amount: 54, category: 'Groceries' },
            { label: 'Takeaway, again', amount: 28, category: 'Dining' },
            { label: 'Train home', amount: 22, category: 'Transit' },
            { label: "Sofia’s present", amount: 35, category: 'Home' },
          ];
  const monthTransactions = filterTransactionsForMonth(state.transactions, today);
  const totalExpenses = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const receiptExpenses = (receiptScope === 'month' ? monthTransactions : state.transactions).filter(
    (t) => t.type === 'expense'
  );
  const receiptTotal = receiptExpenses.reduce((acc, t) => acc + t.amount, 0);
  const remaining = Math.round(state.preferences.monthlyBudget - totalExpenses);
  const spendPct = Math.min(100, (totalExpenses / Math.max(1, state.preferences.monthlyBudget)) * 100);

  const quickTap = (label: string, amt: number, cat: string) => {
    addTransaction({
      title: label,
      amount: amt,
      type: 'expense',
      category: cat,
      date: today,
      time: new Date().toTimeString().slice(0, 5),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || Number.isNaN(num) || num <= 0) return;
    addTransaction({
      title: title.trim(),
      amount: num,
      type,
      category,
      date: today,
      time: new Date().toTimeString().slice(0, 5),
    });
    setTitle('');
    setAmount('');
    setAddOpen(false);
  };

  const catIcon = (cat: string) => {
    if (/coffee/i.test(cat)) return <Coffee className="h-3.5 w-3.5" />;
    if (/grocer/i.test(cat)) return <ShoppingBag className="h-3.5 w-3.5" />;
    if (/dining/i.test(cat)) return <Utensils className="h-3.5 w-3.5" />;
    if (/transit/i.test(cat)) return <Train className="h-3.5 w-3.5" />;
    return <Home className="h-3.5 w-3.5" />;
  };

  return (
    <div className="space-y-6">
      {/* Header + Big Calm Remaining Number */}
      <header className="soft-card relative overflow-hidden p-6 md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="font-hand text-[22px] text-[var(--accent)]">Payday was last week. Where did it go?</p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="tabular font-display text-[48px] leading-none text-[var(--ink)] md:text-[62px]">
                {cur}{remaining}
              </span>
              <span className="text-[16px] text-[var(--ink-2)]">left this month</span>
            </div>
            <p className="mt-1.5 text-[14.5px] text-[var(--ink-2)]">
              {remaining > (cur === '₹' ? 3500 : cur === '¥' ? 10000 : 150)
                ? 'Plenty of breathing room. Dinner out is fine.'
                : 'A calm week of home-cooked dinners will feel good.'}
            </p>
            <div className="mt-4 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-[var(--line)]">
              <motion.div
                className="h-full rounded-full"
                style={{ background: spendPct > 85 ? 'var(--warn)' : '#5cb085' }}
                animate={{ width: `${spendPct}%` }}
                transition={{ duration: 0.7 }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {quickChips.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => quickTap(c.label, c.amount, c.category)}
                  className="cursor-pointer rounded-xl bg-[#1d284b] px-3 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-[#2c3c6e] active:scale-95"
                >
                  {c.label} {cur}{c.amount}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="btn-lit inline-flex cursor-pointer items-center gap-1 px-3.5 py-1.5 text-[12.5px]"
              >
                <Plus className="h-3.5 w-3.5" /> Custom
              </button>
            </div>
          </div>

          <img
            src={finance_jars}
            alt=""
            className="art-blend art-vignette hidden h-40 w-auto object-contain md:block"
          />
        </div>
      </header>

      {/* Main Layout: Iconic Serrated Paper Receipt + Savings Jars & Category Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Serrated Paper Receipt (5 cols) */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="w-full max-w-[360px] receipt-paper rounded-t-md px-6 pt-7">
            <div className="border-b border-dashed border-[#c8bfb0] pb-3 text-center">
              <p className="font-serif text-[26px] leading-none text-[#2b2723]">Soft Ledger</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[#7c7368]">
                {receiptScope === 'month'
                  ? `${
                      [
                        'January',
                        'February',
                        'March',
                        'April',
                        'May',
                        'June',
                        'July',
                        'August',
                        'September',
                        'October',
                        'November',
                        'December',
                      ][Math.max(0, Math.min(11, Number(today.slice(5, 7)) - 1))]
                    } ${today.slice(0, 4)}`
                  : 'All recorded months'}
              </p>
              <div className="mt-2.5 inline-flex rounded-full bg-[#efe7da] p-0.5 text-[11px] font-semibold">
                {(['month', 'all'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setReceiptScope(sc)}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 transition ${
                      receiptScope === sc ? 'bg-white text-[#2b2723] shadow-xs' : 'text-[#7c7368]'
                    }`}
                  >
                    {sc === 'month' ? 'This month' : 'All time'}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-dashed divide-[#e0d8c9] py-2 max-h-[380px] overflow-y-auto">
              <AnimatePresence initial={false}>
                {receiptExpenses.map((tx) => (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="group flex items-center justify-between gap-2 py-2.5 text-[13px]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f0e8da] text-[#6d6052]">
                        {catIcon(tx.category)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#2b2723]">{tx.title}</p>
                        <p className="text-[11px] text-[#83796d]">
                          {tx.category} · {tx.date.slice(5)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="tabular font-semibold text-[#2b2723]">
                        {cur}{tx.amount.toFixed(0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`Remove ${tx.title}`}
                        className="cursor-pointer text-[#a89e90] opacity-0 transition hover:text-[#c95c5c] group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="mt-2 border-t border-dashed border-[#c8bfb0] pt-3 flex justify-between text-[14px] font-bold text-[#2b2723]">
              <span>{receiptScope === 'month' ? 'THIS MONTH' : 'TOTAL SPENT'}</span>
              <span className="tabular">{cur}{receiptTotal.toFixed(0)}</span>
            </div>
          </div>
        </section>

        {/* Savings Jars & Budgets (7 cols) */}
        <div className="space-y-5 lg:col-span-7">
          <section className="soft-card p-5 md:p-6">
            <h2 className="font-serif text-[26px] leading-tight text-[var(--ink)]">Savings jars</h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-2)]">
              Quiet corners growing toward things you actually want.
            </p>
            {state.savingsJars.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface-solid)] p-5 text-center text-[13.5px] text-[var(--ink-2)]">
                No savings jars yet — restore sample jars in Settings or track spending on your receipt first.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {state.savingsJars.map((jar) => {
                  const pct = Math.min(100, Math.round((jar.current / Math.max(1, jar.goal)) * 100));
                  const jarStep = cur === '₹' ? 500 : cur === '¥' ? 2000 : 25;
                  return (
                    <div
                      key={jar.id}
                      className="flex flex-col items-center rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-4 text-center"
                    >
                      {/* Visual Glass Jar */}
                      <div className="relative mb-3 h-[92px] w-[66px] overflow-hidden rounded-b-[18px] rounded-t-[10px] border-2 border-[var(--line-strong)] bg-white/60">
                        <motion.div
                          className="absolute inset-x-0 bottom-0 opacity-85"
                          style={{ background: jar.color }}
                          animate={{ height: `${Math.max(8, pct)}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 16 }}
                        />
                        <span className="tabular relative z-10 flex h-full items-center justify-center text-[13px] font-bold text-[var(--ink)] drop-shadow-xs">
                          {pct}%
                        </span>
                      </div>
                      <h3 className="font-serif text-[20px] leading-tight text-[var(--ink)]">{jar.name}</h3>
                      <p className="tabular mt-0.5 text-[12px] text-[var(--ink-2)]">
                        {cur}{jar.current} / {cur}{jar.goal}
                      </p>
                      <button
                        type="button"
                        onClick={() => contributeJar(jar.id, jarStep)}
                        className="mt-3 w-full cursor-pointer rounded-xl bg-[var(--accent-soft)] py-1.5 text-[12px] font-semibold text-[var(--accent)] transition hover:opacity-90"
                      >
                        + Add {cur}{jarStep}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="soft-card p-5 md:p-6">
            <h2 className="font-serif text-[26px] leading-tight text-[var(--ink)]">Soft budgets (this month)</h2>
            <div className="mt-4 space-y-3.5">
              {state.budgetCategories.map((bc) => {
                const spent = monthTransactions
                  .filter((t) => t.type === 'expense' && t.category === bc.category)
                  .reduce((acc, t) => acc + t.amount, 0);
                const pct = Math.min(100, (spent / Math.max(1, bc.limit)) * 100);
                return (
                  <div key={bc.category}>
                    <div className="mb-1 flex justify-between text-[13px] font-semibold text-[var(--ink)]">
                      <span>{bc.category}</span>
                      <span className="tabular text-[var(--ink-2)]">
                        {cur}{spent} / {cur}{bc.limit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: bc.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <SoftModal open={addOpen} onClose={() => setAddOpen(false)} title="Add to your ledger">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex gap-2">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 cursor-pointer rounded-xl py-2 text-[13px] font-semibold capitalize ${
                  type === t ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'bg-[var(--surface-2)] text-[var(--ink-2)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Matcha, groceries, rent…"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Amount (${cur})`}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--ink)]"
            >
              {state.budgetCategories.map((c) => (
                <option key={c.category} value={c.category}>{c.category}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-lit w-full cursor-pointer py-2.5 text-[14px]">
            Print on receipt
          </button>
        </form>
      </SoftModal>
    </div>
  );
}
