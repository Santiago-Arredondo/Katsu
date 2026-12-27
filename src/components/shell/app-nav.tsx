import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/dal";
import { can } from "@/domain/permissions";
import { ROLE_LABEL } from "@/domain/labels";
import { logoutAction } from "@/server/actions/auth";
import { LogoutIcon, UserIcon } from "../icons";
import { NAV_ITEMS } from "./nav-items";
import { BottomLinks, SidebarLinks } from "./nav-links";

async function visibleItems() {
  const user = await getCurrentUser();
  if (!user) return { user: null, items: [] };
  const items = NAV_ITEMS.filter((i) => can(user.role, i.permission)).map(
    ({ key, href, label }) => ({ key, href, label }),
  );
  return { user, items };
}

export async function SidebarNav() {
  const { user, items } = await visibleItems();
  if (!user) return null;
  return (
    <>
      <nav aria-label="Principal" className="flex-1">
        <SidebarLinks items={items} />
      </nav>
      <div className="border-t border-white/10 pt-4">
        <Link
          href="/perfil"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-white/80 hover:bg-white/5"
        >
          <span className="grid size-9 place-items-center rounded-full bg-white/10">
            <UserIcon className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{user.name}</span>
            <span className="block text-xs text-white/60">{ROLE_LABEL[user.role]}</span>
          </span>
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/65 hover:bg-white/5 hover:text-white"
          >
            <LogoutIcon className="size-5" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );
}

export async function BottomNav() {
  const { items } = await visibleItems();
  // Máximo 5 accesos: "Equipo" se ofrece desde el perfil y, si aún sobran,
  // "Inicio" queda en el logo de la cabecera.
  let bottom = items.filter((i) => i.key !== "users");
  if (bottom.length > 5) bottom = bottom.filter((i) => i.key !== "home");
  return <BottomLinks items={bottom.slice(0, 5)} />;
}

export async function MobileUserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <Link
      href="/perfil"
      aria-label={`Perfil de ${user.name}`}
      className="grid size-10 place-items-center rounded-full bg-white/10 text-white"
    >
      <UserIcon className="size-5" />
    </Link>
  );
}
