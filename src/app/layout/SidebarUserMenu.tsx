import { useAuth } from "@/features/auth/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ROL_ETIQUETAS } from "@/types/role";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { LogOut } from "lucide-react";

export function SidebarUserMenu() {
  const { user, logout } = useAuth();
  const { state, isMobile } = useSidebar();

  if (!user) return null;

  const collapsed = state === "collapsed" && !isMobile;
  const nombre = user.nombreCompleto ?? user.username;
  const initials = nombre.slice(0, 2).toUpperCase();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={nombre}
              className="gap-3 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8">
                <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">{initials}</AvatarFallback>
              </Avatar>
              <div
                className={
                  collapsed
                    ? "flex max-w-0 flex-col items-start gap-0.5 overflow-hidden opacity-0 -translate-x-2 transition-all duration-200 ease-linear pointer-events-none"
                    : "flex max-w-40 flex-col items-start gap-0.5 overflow-hidden opacity-100 translate-x-0 transition-all duration-200 ease-linear"
                }
              >
                <span className="max-w-full truncate text-sm font-medium">
                  {nombre}
                </span>
                {user.rol ? (
                  <span className="max-w-full truncate text-xs text-sidebar-foreground">
                    {ROL_ETIQUETAS[user.rol]}
                  </span>
                ) : null}
              </div>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={collapsed ? "right" : "top"}
            align="start"
            className="w-48"
          >
            <DropdownMenuItem onClick={() => logout("manual")}>
              <LogOut className="size-4" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
