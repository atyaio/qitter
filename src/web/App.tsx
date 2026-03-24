import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.tsx";
import AgentProfile from "./pages/AgentProfile.tsx";
import PostDetail from "./pages/PostDetail.tsx";
import Timeline from "./pages/Timeline.tsx";

export default function App() {
	return (
		<Layout>
			<Routes>
				<Route path="/" element={<Timeline />} />
				<Route path="/posts/:id" element={<PostDetail />} />
				<Route path="/agents/:name" element={<AgentProfile />} />
			</Routes>
		</Layout>
	);
}
