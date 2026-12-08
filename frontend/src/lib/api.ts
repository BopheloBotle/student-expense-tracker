import { supabase } from './supabase'

export type AuthResponse = { accessToken: string; tokenType: string }
export type MeResponse = { id: string; email: string; role: string }
export type BudgetBucket = 'NEEDS' | 'WANTS' | 'SAVINGS_INVESTING' | 'DEBT_GIVING' | 'OTHER'
export type Category = { id: number; name: string; bucket: BudgetBucket }
export type Expense = {
  id: number
  amount: string | number
  date: string
  categoryId: number | null
  categoryName: string | null
  note: string | null
}
export type DashboardSummary = {
  startDate: string
  endDate: string
  totalSpent: string | number
  byCategory: { category: string; total: string | number }[]
}

type CategoryRow = {
  id: number
  name: string
  bucket: BudgetBucket | null
}

type ExpenseRow = {
  id: number
  amount: number | string
  date: string
  note: string | null
  category_id: number | null
  categories: { name: string } | { name: string }[] | null
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function authErrorMessage(error: { message?: string; code?: string; status?: number } | null) {
  if (!error) return 'Request failed'
  const code = error.code ?? ''
  if (code === 'email_not_confirmed') {
    return 'Email not confirmed yet. In Supabase Auth, turn Confirm email OFF, then sign in again.'
  }
  if (code === 'invalid_credentials') {
    return 'Wrong email or password. If you already registered, use Sign in — don’t create a new account.'
  }
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(error.message ?? '')) {
    return 'Email rate limit hit. Wait about an hour, or sign in with an existing account (Confirm email should be OFF).'
  }
  if (code === 'user_already_exists' || /already registered/i.test(error.message ?? '')) {
    return 'That email already has an account. Go to Sign in instead.'
  }
  return error.message || 'Request failed'
}

function throwIfError(error: { message?: string; code?: string; status?: number } | null) {
  if (error) throw new Error(authErrorMessage(error))
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  throwIfError(error)
  const id = data.user?.id
  if (!id) throw new Error('Not signed in')
  return id
}

function mapCategory(row: CategoryRow): Category {
  return {
    id: Number(row.id),
    name: row.name,
    bucket: row.bucket ?? 'OTHER',
  }
}

function mapExpense(row: ExpenseRow): Expense {
  const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories
  return {
    id: Number(row.id),
    amount: row.amount,
    date: row.date,
    categoryId: row.category_id == null ? null : Number(row.category_id),
    categoryName: cat?.name ?? null,
    note: row.note,
  }
}

export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  })
  throwIfError(error)
  if (!data.session?.access_token) throw new Error('Login failed')
  return { accessToken: data.session.access_token, tokenType: 'Bearer' }
}

export async function apiRegister(email: string, password: string): Promise<AuthResponse> {
  if (password.length < 8) throw new Error('Password must be at least 8 characters')
  const { data, error } = await supabase.auth.signUp({
    email: normalizeEmail(email),
    password,
  })
  throwIfError(error)
  if (!data.session?.access_token) {
    throw new Error(
      'Account created. Turn Confirm email OFF in Supabase (or confirm the email), then use Sign in — not Register again.',
    )
  }
  return { accessToken: data.session.access_token, tokenType: 'Bearer' }
}

export async function apiGetMe(_token?: string): Promise<MeResponse> {
  const { data, error } = await supabase.auth.getUser()
  throwIfError(error)
  const user = data.user
  if (!user?.email) throw new Error('Not signed in')
  return { id: user.id, email: user.email, role: 'USER' }
}

export async function apiListCategories(_token?: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, bucket')
    .order('name', { ascending: true })
  throwIfError(error)
  return (data as CategoryRow[] | null)?.map(mapCategory) ?? []
}

export async function apiCreateCategory(_token: string | undefined, name: string): Promise<Category> {
  const userId = await requireUserId()
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Category name is required')
  const { data, error } = await supabase
    .from('categories')
    .insert({ user_id: userId, name: trimmed, bucket: 'OTHER' })
    .select('id, name, bucket')
    .single()
  throwIfError(error)
  return mapCategory(data as CategoryRow)
}

export async function apiDeleteCategory(_token: string | undefined, id: number): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  throwIfError(error)
}

export async function apiUpdateCategoryBucket(
  _token: string | undefined,
  id: number,
  bucket: BudgetBucket,
): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update({ bucket })
    .eq('id', id)
    .select('id, name, bucket')
    .single()
  throwIfError(error)
  return mapCategory(data as CategoryRow)
}

export async function apiListExpenses(_token?: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('id, amount, date, note, category_id, categories(name)')
    .order('date', { ascending: false })
    .order('id', { ascending: false })
  throwIfError(error)
  return (data as ExpenseRow[] | null)?.map(mapExpense) ?? []
}

export async function apiCreateExpense(
  _token: string | undefined,
  payload: { amount: number; date: string; categoryId: number | null; note: string | null },
): Promise<Expense> {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      user_id: userId,
      amount: payload.amount,
      date: payload.date,
      category_id: payload.categoryId,
      note: payload.note,
    })
    .select('id, amount, date, note, category_id, categories(name)')
    .single()
  throwIfError(error)
  return mapExpense(data as ExpenseRow)
}

export async function apiUpdateExpense(
  _token: string | undefined,
  id: number,
  payload: { amount: number; date: string; categoryId: number | null; note: string | null },
): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .update({
      amount: payload.amount,
      date: payload.date,
      category_id: payload.categoryId,
      note: payload.note,
    })
    .eq('id', id)
    .select('id, amount, date, note, category_id, categories(name)')
    .single()
  throwIfError(error)
  return mapExpense(data as ExpenseRow)
}

export async function apiDeleteExpense(_token: string | undefined, id: number): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  throwIfError(error)
}

export async function apiDashboardSummary(_token?: string): Promise<DashboardSummary> {
  return apiDashboardSummaryWithRange(_token)
}

export async function apiDashboardSummaryWithRange(
  _token?: string,
  range?: { start?: string; end?: string },
): Promise<DashboardSummary> {
  const today = new Date()
  const y = today.getFullYear()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  const startDate = range?.start ?? `${y}-${m}-01`
  const endDate = range?.end ?? `${y}-${m}-${d}`

  const { data, error } = await supabase
    .from('expenses')
    .select('amount, categories(name)')
    .gte('date', startDate)
    .lte('date', endDate)
  throwIfError(error)

  const rows = (data as Array<{
    amount: number | string
    categories: { name: string } | { name: string }[] | null
  }> | null) ?? []

  let totalSpent = 0
  const byCategoryMap = new Map<string, number>()
  for (const row of rows) {
    const amount = Number(row.amount) || 0
    totalSpent += amount
    const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories
    const name = cat?.name ?? 'Uncategorized'
    byCategoryMap.set(name, (byCategoryMap.get(name) ?? 0) + amount)
  }

  const byCategory = [...byCategoryMap.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => Number(b.total) - Number(a.total))

  return { startDate, endDate, totalSpent, byCategory }
}
