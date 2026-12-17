import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { tokenStorage } from "../services/api.js";
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
} from "../services/authService.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while we check whether a saved token is still valid
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  // On first load: if a token is saved, ask the server who it belongs to
  useEffect(() => {
    if (!tokenStorage.get()) return;

    fetchCurrentUser()
      .then(setUser)
      .catch(() => tokenStorage.clear()) // expired or invalid token
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    tokenStorage.set(data.token);
    setUser(data.user);
  }, []);

  const register = useCallback(async (details) => {
    const data = await registerUser(details);
    tokenStorage.set(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}