import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { puede } from "@/app/permissions";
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
      const user = setSession(data);
      navigate(destinoTrasLogin(location.state, user?.username, puede(user?.roles, "carne")), { replace: true });
    },
  });
}
