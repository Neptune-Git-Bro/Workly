"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function MyProfileRoute() {
  const router = useRouter();
  const [message, setMessage] = useState("Opening your profile…");

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok || !data.user?.id) throw new Error(data.error || "Your profile could not be opened.");
        if (active) router.replace("/people/" + data.user.id);
      })
      .catch(error => {
        if (active) setMessage(error instanceof Error ? error.message : "Your profile could not be opened.");
      });
    return () => { active = false; };
  }, [router]);

  return <main className="my-profile-route"><p>{message}</p></main>;
}
