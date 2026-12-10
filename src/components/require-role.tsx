import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { getUser, type Role } from "@/lib/auth";

/** Protege uma rota: sem login vai para /login; com perfil errado vai para a casa dele. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const navigate = useNavigate();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const u = getUser();
    if (!u) {
      navigate({ to: "/login" });
    } else if (u.role !== role) {
      navigate({ to: u.role === "motorista" ? "/motorista" : "/" });
    } else {
      setOk(true);
    }
  }, [navigate, role]);

  if (!ok) return null;
  return <>{children}</>;
}
