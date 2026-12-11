const API_BASE = "/api";

export function getAccessToken(): string | null {
  return localStorage.getItem("zema_access_token");
}

export function setAuthTokens(access: string, refresh: string) {
  localStorage.setItem("zema_access_token", access);
  localStorage.setItem("zema_refresh_token", refresh);
}

export function clearAuthTokens() {
  localStorage.removeItem("zema_access_token");
  localStorage.removeItem("zema_refresh_token");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data === "string") {
        message = data;
      } else if (data?.detail) {
        message = data.detail;
      } else if (data?.non_field_errors?.[0]) {
        message = data.non_field_errors[0];
      } else {
        const firstVal = Object.values(data)[0];
        if (Array.isArray(firstVal) && firstVal[0]) {
          message = String(firstVal[0]);
        }
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export function extractList<T>(data: { results?: T[] } | T[]): T[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

export function formatMoney(amount: number | string | undefined, currency = "ETB"): string {
  const val = Number(amount ?? 0);
  return `${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}
