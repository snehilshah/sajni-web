import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { finance } from '@/api';
import { qk } from './keys';

// Finance reads. Heavy per-tab sets accept an `enabled` flag so FinancePage
// keeps the lazy-on-tab-activation behaviour while sharing one cache. Writes
// still run through the tab components + an invalidate of qk.finance.all, and
// the InvalidateBridge invalidates the same root on AI transaction_/biller_
// events — so every mounted finance view stays in sync.

export function useFinAccounts(enabled = true) {
  return useQuery({ queryKey: qk.finance.accounts(), queryFn: () => finance.listAccounts(), enabled });
}

export function useFinCategories(enabled = true) {
  return useQuery({ queryKey: qk.finance.categories(), queryFn: () => finance.listCategories(), enabled });
}

export function useFinTransactions(
  params: Parameters<typeof finance.listTransactions>[0] = { limit: 200 },
  enabled = true,
) {
  return useQuery({
    queryKey: qk.finance.transactions(params),
    queryFn: () => finance.listTransactions(params),
    enabled,
  });
}

export function useFinLends(enabled = true) {
  return useQuery({ queryKey: qk.finance.lends(), queryFn: () => finance.listLends(), enabled });
}

export function useFinLendPeople(enabled = true) {
  return useQuery({ queryKey: qk.finance.lendPeople(), queryFn: () => finance.listLendPeople(), enabled });
}

// Candidate pages (the refund picker's recent expenses): 30 rows at a time, keyset-paged on
// the server, so the ledger size never matters.
export function useLendCandidates(kind: 'paid_for' | 'settle', q: string, accountId: number, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: qk.finance.lendCandidates(kind, q, accountId),
    queryFn: ({ pageParam }) =>
      finance.lendCandidates(kind, { q, account_id: accountId || undefined, cursor: pageParam || undefined }),
    initialPageParam: '',
    getNextPageParam: (last) => last.next ?? undefined,
    enabled,
  });
}

// Budgets are discrete and never reset, so there is no history view to page
// through: every budget already carries the window it was created for.
export function useFinBudgets(enabled = true) {
  return useQuery({ queryKey: qk.finance.budgets(), queryFn: () => finance.listBudgets(), enabled });
}

// One cache entry for every slate, archived included. Not keyed on an
// "include archived" flag on purpose: that flag is a view preference, and
// keying on it made toggling it a cache miss — the list went undefined,
// `isSuccess` dropped, and every mounted tab reading slates re-rendered
// against an empty array.
export function useFinSlates(enabled = true) {
  return useQuery({
    queryKey: qk.finance.slates(),
    queryFn: () => finance.listSlates(),
    enabled,
  });
}

export function useFinInvestments(enabled = true) {
  return useQuery({ queryKey: qk.finance.investments(), queryFn: () => finance.listInvestments(), enabled });
}

export function useFinSavings(enabled = true) {
  return useQuery({ queryKey: qk.finance.savings(), queryFn: () => finance.listSavings(), enabled });
}

export function useFinCardBills(enabled = true) {
  return useQuery({ queryKey: qk.finance.cardBills(), queryFn: () => finance.cardBills(), enabled });
}

export function useFinBillers(includeArchived = false, enabled = true) {
  return useQuery({
    queryKey: qk.finance.billers(includeArchived),
    queryFn: () => finance.listBillers(includeArchived),
    enabled,
  });
}

// Payment history for the biller detail sheet; fetch only while it's open.
export function useBillerPayments(id: number, enabled = true) {
  return useQuery({
    queryKey: qk.finance.billerPayments(id),
    queryFn: () => finance.listBillerPayments(id),
    enabled: enabled && id > 0,
  });
}

export function useFinOverview(enabled = true) {
  return useQuery({
    queryKey: qk.finance.overview(),
    queryFn: () => finance.overview(),
    enabled,
  });
}

export function useFinAnalytics(month: string, enabled = true) {
  return useQuery({
    queryKey: qk.finance.analytics(month),
    queryFn: () => finance.analytics(month || undefined),
    enabled,
  });
}

export function useFinAnalyticsCategory(month: string, id: number | null) {
  return useQuery({
    queryKey: qk.finance.analyticsCategory(month, id ?? 0),
    queryFn: () => finance.analyticsCategory(id ?? 0, month || undefined),
    enabled: id !== null,
  });
}

export function useFinNetworthHistory(enabled = true) {
  return useQuery({
    queryKey: qk.finance.networthHistory(),
    queryFn: () => finance.networthHistory(),
    enabled,
  });
}
