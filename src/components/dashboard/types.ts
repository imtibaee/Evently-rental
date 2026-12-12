export type DashboardData = Record<string, any>;
export type Action = (url: string, method?: string, body?: unknown, successMessage?: string) => Promise<any>;
