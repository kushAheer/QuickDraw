import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { HomePage } from "./pages/HomePage";
import { PracticePage } from "./pages/PracticePage";
import { ProfilePage } from "./pages/ProfilePage";
import { SolvePage } from "./pages/SolvePage";
import { CreateQuestionPage } from "./pages/CreateQuestionPage";

function LandingRoute() {
	const navigate = useNavigate();
	return (
		<LandingPage
			onGetStarted={() => navigate("/register")}
			onSignIn={() => navigate("/login")}
		/>
	);
}

function DashboardRoute() {
	const { state } = useLocation();
	const name = (state as { name?: string } | null)?.name;
	return <HomePage name={name} />;
}

export default function App() {
	return (
		<Routes>
			<Route path="/" element={<LandingRoute />} />
			<Route path="/login" element={<AuthPage />} />
			<Route path="/register" element={<AuthPage />} />
			<Route element={<AppLayout />}>
				<Route path="/dashboard" element={<DashboardRoute />} />
				<Route path="/practice" element={<PracticePage />} />
				<Route path="/profile" element={<ProfilePage />} />
				<Route path="/questions/new" element={<CreateQuestionPage />} />
				<Route path="/solve" element={<SolvePage />} />
				<Route path="/solve/:slug" element={<SolvePage />} />
			</Route>
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
	);
}
