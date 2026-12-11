import { io } from "socket.io-client";
import { getAuthToken } from "./lib/authToken";

const API = import.meta.env.VITE_BACKEND_URL || "";

export const socket = io(API, {
  withCredentials: true,
  autoConnect: Boolean(getAuthToken()),
  auth: (cb) => {
    cb({ token: getAuthToken() || "" });
  },
});

export const refreshSocketAuth = (): void => {
  const token = getAuthToken();
  if (socket.connected) {
    socket.disconnect();
  }
  if (token) {
    socket.connect();
  }
};
