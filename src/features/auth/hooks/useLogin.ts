import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { destinoTrasLogin } from "@/lib/retorno-login";
import { login } from "../api/login";
import { useAuth } from "./useAuth";

export function useLogin() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setSession(data);
      navigate(destinoTrasLogin(location.state), { replace: true });
    },
  });
}
