import api from "../lib/axios";
import { clearAuthToken, setAuthToken } from "../lib/authToken";
import { clearAllUserCaches } from "../lib/userCache";
import { refreshSocketAuth, socket } from "../socket";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

export const fetchCurrentUser = async () => {
  const res = await api.get("/api/auth/me");
  return res.data;
};

export const loginWithEmail = async (payload: LoginPayload) => {
  const res = await api.post("/api/auth/login", payload);
  if (res.data?.token) {
    setAuthToken(res.data.token);
  }
  if (res.data?.data) {
    localStorage.setItem("user", JSON.stringify(res.data.data));
  }
  refreshSocketAuth();
  return res.data;
};

export const signupWithEmail = async (payload: SignupPayload) => {
  const res = await api.post("/api/auth/signup", payload);
  if (res.data?.data) {
    localStorage.setItem("user", JSON.stringify(res.data.data));
  }
  return res.data;
};

export const logoutUser = async () => {
  try {
    socket.disconnect();
    await api.post("/api/auth/logout");
  } finally {
    clearAuthToken();
    localStorage.removeItem("user");
    clearAllUserCaches();
  }
};

export const getGoogleAuthUrl = (): string => {
  const baseUrl = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
  return `${baseUrl}/api/auth/google-auth`;
};
