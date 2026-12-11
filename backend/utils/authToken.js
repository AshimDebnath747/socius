import jwt from "jsonwebtoken";

const TOKEN_COOKIE_NAME = "token";

export const signAuthToken = (payload, expiresIn = "7d") => {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

export const verifyAuthToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

export const extractBearerToken = (authorizationHeader) => {
    if (typeof authorizationHeader !== "string") return null;
    const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
    return match ? match[1].trim() : null;
};

export const extractCookieToken = (cookieHeader, cookieName = TOKEN_COOKIE_NAME) => {
    if (typeof cookieHeader !== "string") return null;
    const prefix = `${cookieName}=`;
    const match = cookieHeader
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix));
    if (!match) return null;
    const value = match.slice(prefix.length).trim();
    return value ? decodeURIComponent(value) : null;
};

export const extractTokenFromRequest = (req) => {
    return (
        extractBearerToken(req?.headers?.authorization) ||
        req?.cookies?.[TOKEN_COOKIE_NAME] ||
        null
    );
};

export const extractTokenFromSocket = (socket) => {
    const authToken = socket?.handshake?.auth?.token;
    if (typeof authToken === "string" && authToken.trim()) {
        return authToken.trim();
    }

    return (
        extractBearerToken(socket?.handshake?.headers?.authorization) ||
        extractCookieToken(socket?.handshake?.headers?.cookie) ||
        null
    );
};
