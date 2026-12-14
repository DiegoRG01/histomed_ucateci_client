import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { LeyendaObligatorios } from "@/components/shared/LeyendaObligatorios";
import { useLogin } from "../hooks/useLogin";
import { getErrorMessage } from "@/lib/form-errors";
import { isApiError, MENSAJES_ERROR } from "@/lib/api-client";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Escriba su nombre de usuario."),
  password: z.string().min(1, "Escriba su contraseña."),
});
type LoginFormValues = z.infer<typeof loginSchema>;

/**
 * Mensaje del intento fallido (RNF-08, C3): dice qué pasó y cómo seguir.
 * - 401: el del servidor (credenciales incorrectas o cuenta desactivada), que ya dice cómo corregir.
 * - Sin respuesta (status 0) o 5xx: los textos del cliente para conexión y servidor.
 */
function mensajeDeLogin(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 0) return MENSAJES_ERROR.red;
    if (error.status >= 500) return MENSAJES_ERROR.servidor;
    if (error.status === 401) return error.message.trim() || MENSAJES_ERROR.credenciales;
  }
  return getErrorMessage(error);
}

export function LoginForm() {
  const mutation = useLogin();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const errorLogin = mutation.error ? mensajeDeLogin(mutation.error) : null;

  function onSubmit(values: LoginFormValues) {
    mutation.mutate(values);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <LeyendaObligatorios />
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Nombre de usuario</FormLabel>
              <FormControl>
                <Input autoComplete="username" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Contraseña</FormLabel>
              <FormControl>
                {/* B5: la contraseña nunca se muestra en pantalla; no hay botón para revelarla. */}
                <Input type="password" autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {errorLogin && (
          <p role="alert" className="text-sm text-destructive">
            {errorLogin}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending && (
            <Loader2 className="mr-2 size-4 animate-spin" />
          )}
          Iniciar sesión
        </Button>
      </form>
    </Form>
  );
}
