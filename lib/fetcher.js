export async function fetcher(url) {
  const res = await fetch(url);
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
}

export const swrConfig = {
  revalidateOnFocus: false,
  dedupingInterval: 10000,
  keepPreviousData: true,
};
