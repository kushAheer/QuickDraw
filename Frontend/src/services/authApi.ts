import { apiClient } from "../utils/apiClient";
import type {
	AuthResponse,
	LoginPayload,
	RegisterPayload,
	User,
} from "../types/auth";

export const authApi = {
	login: (payload: LoginPayload) =>
		apiClient<AuthResponse>("/api/auth/login", {
			method: "POST",
			body: JSON.stringify(payload),
		}),
	register: (payload: RegisterPayload) =>
		apiClient<AuthResponse>("/api/auth/register", {
			method: "POST",
			body: JSON.stringify(payload),
		}),
	getCurrentUser: () => apiClient<{ user: User }>("/api/auth/me"),
	logout: () =>
		apiClient<{ message: string }>("/api/auth/logout", { method: "POST" }),
};
