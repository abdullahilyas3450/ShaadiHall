"use client";

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from "react";
import { User } from "@/types";
import { clearTokens } from "@/lib/auth";

import api from "@/lib/api";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

type AuthAction =
  | { type: "LOGIN"; payload: User }
  | { type: "LOGOUT" }
  | { type: "SET_LOADING"; payload: boolean };

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case "LOGIN":
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
      };
    case "LOGOUT":
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      };
    default:
      return state;
  }
};

interface AuthContextType extends AuthState {
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const controller = new AbortController();
    if (localStorage.getItem("access_token")) {
      api.get<User>("/auth/me", { signal: controller.signal, timeout: 10000 })
        .then(({ data }) => {
          if (!controller.signal.aborted) dispatch({ type: "LOGIN", payload: data });
        })
        .catch(() => {
          if (!controller.signal.aborted) dispatch({ type: "LOGOUT" });
        });
    } else {
      dispatch({ type: "LOGOUT" });
    }
    return () => controller.abort();
  }, []);

  const login = (user: User) => dispatch({ type: "LOGIN", payload: user });
  const logout = () => {
    clearTokens();
    dispatch({ type: "LOGOUT" });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};
