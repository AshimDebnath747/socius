import { Routes, Route } from "react-router-dom";
import { Box } from "@mui/material";
import { useEffect, useState } from "react";
import { Snackbar, Alert, Button } from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import { socket } from "../socket";
import FeedPage from "../features/posts/pages/FeedPage";
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import AuthCallbackPage from "../features/auth/pages/AuthCallbackPage";
import ChatPage from "../features/chat/ChatPage";
import HelpRequestForm from "../features/helpRequest/HelpRequestForm";
import PostPage from "../features/posts/pages/HelpRequestPage";
import CommunityPage from "../features/communities/communityPage";
import ExploreCommunities from "../features/communities/pages/explorecommunites";
import Loader from "../components/loader";
import CommunityInfo from "../features/communities/pages/communityInfo";
import UserProfile from "../features/profile/UserProfile";
import MeetingPage from "../features/meeting/MeetingPage";
import IncomingCallDialog from "../features/meeting/IncomingCallDialog";
import { ringtone } from "../lib/ringtone";
import { clearAuthToken } from "../lib/authToken";
import { fetchCurrentUser } from "../services/auth.service";

const App = () => {
  const [isAuth, setIsAuth] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isMeetingPage = location.pathname.startsWith("/meeting/");

  const [notification, setNotification] = useState<{
    open: boolean;
    type: "session" | "community" | "meeting" | null;
    sessionId: number | null;
    communityId: number | null;
    message: string;
  }>({
    open: false,
    type: null,
    sessionId: null,
    communityId: null,
    message: "",
  });

  const [incomingCall, setIncomingCall] = useState<{
    sessionId: number;
    callerId: number | string;
    callerName: string;
    callerAvatar: string | null;
    callMode: "voice" | "video";
  } | null>(null);

  useEffect(() => {
    const handleSessionNotification = (data: {
      messageId: number;
      sessionId: number;
      senderName: string;
      preview: string;
    }) => {
      console.log("notification received!");
      const preview = (data.preview || "Sent a message").trim();
      const notificationText = preview.toLowerCase().startsWith("sent")
        ? `${data.senderName} ${preview.toLowerCase()}`
        : `${data.senderName}: ${preview}`;

      setNotification({
        open: true,
        type: "session",
        sessionId: data.sessionId,
        communityId: null,
        message: notificationText,
      });

      // Acknowledge delivery
      socket.emit("message-delivered", {
        messageId: data.messageId,
      });
    };

    socket.on("session-notification", handleSessionNotification);

    return () => {
      socket.off("session-notification", handleSessionNotification);
    };
  }, []);

  useEffect(() => {
    const handleCommunityNotification = (data: {
      messageId: number;
      communityId: number;
      communityName: string;
      senderName: string;
    }) => {
      console.log("COMMUNITY NOTIFICATION RECEIVED", data);
      setNotification({
        open: true,
        type: "community",
        sessionId: null,
        communityId: data.communityId,
        message: `${data.senderName} sent a message in ${data.communityName}`,
      });

      // Acknowledge delivery of the notification
      socket.emit("message-delivered", {
        messageId: data.messageId,
      });
    };

    socket.on("community-notification", handleCommunityNotification);

    return () => {
      socket.off(
        "community-notification",
        handleCommunityNotification
      );
    };
  }, []);
  useEffect(() => {
    const handleNewChat = (data: { sessionId: number }) => {
      setNotification({
        open: true,
        type: "session",
        sessionId: data.sessionId,
        communityId: null,
        message: "Your help request was accepted!",
      });
    };

    socket.on("new-chat", handleNewChat);

    return () => {
      socket.off("new-chat", handleNewChat);
    };
  }, []);
  useEffect(() => {
    const handleIncomingMeeting = (data: {
      sessionId: number;
      callerId: number | string;
      callerName?: string;
      callerAvatar?: string | null;
      callMode?: "voice" | "video";
    }) => {
      if (location.pathname === `/meeting/${data.sessionId}`) return;

      ringtone.start();
      setIncomingCall({
        sessionId: data.sessionId,
        callerId: data.callerId,
        callerName: data.callerName || "Help Partner",
        callerAvatar: data.callerAvatar || null,
        callMode: data.callMode || "video",
      });
    };

    const handleCallEnded = ({ sessionId }: { sessionId: number }) => {
      setIncomingCall((prev) => {
        if (prev && Number(prev.sessionId) === Number(sessionId)) {
          ringtone.stop();
          return null;
        }
        return prev;
      });
    };

    socket.on("incoming-meeting", handleIncomingMeeting);
    socket.on("call-ended", handleCallEnded);

    return () => {
      socket.off("incoming-meeting", handleIncomingMeeting);
      socket.off("call-ended", handleCallEnded);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!incomingCall) return;
    const timer = setTimeout(() => {
      ringtone.stop();
      socket.emit("reject-meeting", {
        sessionId: incomingCall.sessionId,
        reason: "timeout",
      });
      setIncomingCall(null);
    }, 35000);
    return () => clearTimeout(timer);
  }, [incomingCall]);

  const handleAnswerCall = () => {
    if (!incomingCall) return;
    ringtone.stop();
    const { sessionId, callMode, callerName, callerAvatar } = incomingCall;
    setIncomingCall(null);
    const query = new URLSearchParams({
      mode: callMode,
      ...(callerName ? { peerName: callerName } : {}),
      ...(callerAvatar ? { peerAvatar: callerAvatar } : {}),
    }).toString();
    navigate(`/meeting/${sessionId}?${query}`, {
      state: { peerName: callerName, peerAvatar: callerAvatar, callMode },
    });
  };

  const handleRejectCall = () => {
    if (!incomingCall) return;
    ringtone.stop();
    socket.emit("reject-meeting", { sessionId: incomingCall.sessionId });
    setIncomingCall(null);
  };
  useEffect(() => {
    const onConnect = () => {
      console.log("Connected:", socket.id);
    };

    const onDisconnect = (reason: string) => {
      console.log("Disconnected:", reason);
    };

    const onConnectError = (err: Error) => {
      console.log("Connection error:", err.message);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
    };
  }, []);
  useEffect(() => {
    if (location.pathname === "/auth/callback") {
      setIsAuth(false);
      return;
    }

    const checkAuth = async () => {
      try {
        const res = await fetchCurrentUser();

        if (res.success && res.data?.user) {
          localStorage.setItem(
            "user",
            JSON.stringify(res.data.user)
          );
          if (!socket.connected) {
            socket.connect();
          }
          setIsAuth(true);
        } else {
          clearAuthToken();
          localStorage.removeItem("user");
          socket.disconnect();
          setIsAuth(false);
        }
      } catch {
        clearAuthToken();
        localStorage.removeItem("user");
        socket.disconnect();
        setIsAuth(false);
      }
    };

    checkAuth();
  }, [location.pathname]);

  if (isAuth === null) {
    return <Loader />
  }

  return (
    <>
      <IncomingCallDialog
        open={Boolean(incomingCall)}
        callerName={incomingCall?.callerName || "Help Partner"}
        callerAvatar={incomingCall?.callerAvatar || null}
        callMode={incomingCall?.callMode || "video"}
        onAnswer={handleAnswerCall}
        onReject={handleRejectCall}
      />
      <Snackbar
        open={notification.open}
        autoHideDuration={10000}
        onClose={() =>
          setNotification((prev) => ({
            ...prev,
            open: false,
          }))
        }
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          severity={notification.type === "meeting" ? "info" : "success"}
          sx={{
            width: { xs: "calc(100vw - 32px)", sm: 500 },
            maxWidth: "calc(100vw - 32px)",
            fontSize: "1rem",
            py: 1.5,
            px: 2,
            "& .MuiAlert-message": {
              fontSize: "1rem",
            },
          }}
          action={
            <Button
              color="inherit"
              onClick={() => {
                if (notification.sessionId) {
                  navigate(notification.type === "meeting" ? `/meeting/${notification.sessionId}` : `/chat`);
                }
                setNotification((prev) => ({ ...prev, open: false }));
              }}
            >
              {notification.type === "meeting" ? "Join call" : notification.message}
            </Button>
          }
        >
          {notification.type === "meeting"
            ? "Meeting invite"
            : notification.type === "session"
            ? "New message"
            : "Community update"}
        </Alert>
      </Snackbar>
      <Navbar
        checkAuth={isAuth}
        setCheckAuth={setIsAuth}
      />
      <Box sx={{ minHeight: "calc(100vh - 64px)", pb: { xs: isMeetingPage ? 0 : "calc(70px + env(safe-area-inset-bottom))", md: 0 }, bgcolor: "background.default", color: "text.primary", transition: "background-color 160ms ease" }}>
        <Routes>
          <Route
            path="/"
            element={isAuth ? <FeedPage /> : <RegisterPage />}
          />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          {/* Protected example */}
          <Route
            path="/feed"
            element={isAuth ? <FeedPage /> : <LoginPage />}
          />

          <Route
            path="/create-community"
            element={isAuth ? <CommunityPage /> : <LoginPage />}
          />

          <Route
            // path="/chat/:session-id"
            path="/chat"
            element={isAuth ? <ChatPage /> : <LoginPage />}
          />
          <Route
            // path="/chat/:session-id"
            path="/helprequest"
            element={isAuth ? <HelpRequestForm /> : <LoginPage />}
          />
          <Route
            // path="/chat/:session-id"
            path="/help-request/:id"
            element={isAuth ? <PostPage /> : <LoginPage />}
          />
          <Route
            // path="/chat/:session-id"
            path="/explorecommunities"
            element={isAuth ? <ExploreCommunities /> : <LoginPage />}

          />
          <Route path="/profile" element={isAuth ? <UserProfile /> : <LoginPage />} />
          <Route
            // path="/chat/:session-id"
            path="/explorecommunities/:slug"
            element={isAuth ? <CommunityInfo /> : <LoginPage />}
          />
          <Route
    path="/meeting/:roomId"
    element={isAuth ? <MeetingPage /> : <LoginPage />}
/>
        </Routes>

      </Box>
    </>
  );
};

export default App;
