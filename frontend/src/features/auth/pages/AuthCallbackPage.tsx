import { useEffect } from "react";
import Loader from "../../../components/loader";
import { setAuthToken } from "../../../lib/authToken";
import { refreshSocketAuth } from "../../../socket";

const AuthCallbackPage = () => {
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = hashParams.get("token");

    if (token) {
      setAuthToken(token);
      refreshSocketAuth();
      window.location.replace("/");
      return;
    }

    window.location.replace("/login");
  }, []);

  return <Loader />;
};

export default AuthCallbackPage;
