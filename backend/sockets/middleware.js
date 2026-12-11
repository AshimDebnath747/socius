import { extractTokenFromSocket, verifyAuthToken } from "../utils/authToken.js";

export const verifySocketAuth = (socket, next) => {
    const token = extractTokenFromSocket(socket);

    if (!token) return next(new Error("Unauthorized"));

    try {
        const decoded = verifyAuthToken(token);
        socket.user = decoded;
        next();
    } catch {
        next(new Error("Invalid token"));
    }
};