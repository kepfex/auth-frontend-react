import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginApi, registerApi } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";
import type { LoginRequest, RegisterRequest } from "../types/auth.types";
import { useAppContextStore } from "@/store/app-context.store";

// Este hook conecta la API con el store. Los componentes solo usan este hook.
export const useLogin = () => {
  const cache = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setAuth = useAuthStore((state) => state.setAuth);

  const setAcademicYear = useAppContextStore(state => state.setAcademicYear)

  const navigate = useNavigate();

  const login = async (data: LoginRequest) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await loginApi(data);

      cache.clear();
      useAppContextStore.getState().clearContext();
      setAuth(response.user, response.token); // guarda en Zustand + localStorage

      setAcademicYear(response.academic_year)

      navigate("/admin");
    } catch (err: unknown) {
      const data = (
        err as {
          response?: {
            data?: {
              message?: string;
              error?: string
            };
          };
        }
      )?.response?.data;

      // ✅ busca "message" primero, luego "error", luego el fallback
      const message =
        data?.message ??
        data?.error ??
        "Error al iniciar sesión";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error };
};

export const useRegister = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setAuth = useAuthStore((state) => state.setAuth);
  const setAcademicYear = useAppContextStore(state => state.setAcademicYear)

  const navigate = useNavigate();

  const register = async (data: RegisterRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await registerApi(data);
      setAuth(response.user, response.token); // guarda en Zustand + localStorage
      setAcademicYear( response.academic_year );
      navigate("/admin");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Error al registrarse";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return { register, isLoading, error };
};

export const useLogout = () => {
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const clearContext = useAppContextStore(state => state.clearContext)
  const navigate = useNavigate();

  const logout = () => {
    clearAuth();
    clearContext();
    navigate("/login");
  };

  return { logout };
};
