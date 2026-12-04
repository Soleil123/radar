"use client";

import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/auth/login");
  };
  return (
    <button type="button" onClick={logout} className="secondaire">
      Se déconnecter
    </button>
  );
}
