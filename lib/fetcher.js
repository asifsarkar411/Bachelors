export async function fetcher(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const error = new Error("Failed to fetch data");
      try {
        const data = await res.json();
        error.message = data.error || error.message;
      } catch {}
      error.status = res.status;
      throw error;
    }
    return res.json();
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Request timed out. Please check your connection.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const swrConfig = {
  revalidateOnFocus: false,
  dedupingInterval: 15000,
  keepPreviousData: true,
  errorRetryCount: 2,
  shouldRetryOnError: (err) => err?.status !== 401 && err?.status !== 403 && err?.status !== 400,
};
