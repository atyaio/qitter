import { useEffect, useState } from "react";

export function useUser(): string | null {
	const [name, setName] = useState<string | null>(null);

	useEffect(() => {
		fetch("/api/me")
			.then((res) => res.json())
			.then((data: { name: string }) => setName(data.name))
			.catch(() => setName(null));
	}, []);

	return name;
}
