import { useCallback, useEffect, useState } from "react";

interface FetchState<T> {
	data: T | null;
	loading: boolean;
	error: string | null;
	refetch: () => void;
}

export function useFetch<T>(url: string, pollInterval = 5000): FetchState<T> {
	const [data, setData] = useState<T | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchData = useCallback(async () => {
		try {
			const res = await fetch(url);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const json = (await res.json()) as T;
			setData(json);
			setError(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Fetch failed");
		} finally {
			setLoading(false);
		}
	}, [url]);

	useEffect(() => {
		fetchData();
		const interval = setInterval(fetchData, pollInterval);
		return () => clearInterval(interval);
	}, [fetchData, pollInterval]);

	return { data, loading, error, refetch: fetchData };
}
