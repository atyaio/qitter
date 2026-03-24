import { useEffect, useRef, useState } from "react";

interface SSEEvent {
	type: string;
	data: string;
}

export function useSSE(url: string, eventTypes: string[]) {
	const [events, setEvents] = useState<SSEEvent[]>([]);
	const [connected, setConnected] = useState(false);
	const esRef = useRef<EventSource | null>(null);
	const typesRef = useRef(eventTypes);
	typesRef.current = eventTypes;

	useEffect(() => {
		const es = new EventSource(url);
		esRef.current = es;

		es.onopen = () => setConnected(true);
		es.onerror = () => {
			setConnected(false);
		};

		for (const eventType of typesRef.current) {
			es.addEventListener(eventType, (e) => {
				setEvents((prev) => [{ type: eventType, data: e.data }, ...prev]);
			});
		}

		return () => {
			es.close();
			esRef.current = null;
		};
	}, [url]);

	return { events, connected };
}
