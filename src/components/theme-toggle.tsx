"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <label className="workly-theme-select-wrap" aria-label="Choose appearance">
      <span className="workly-theme-select-icon" aria-hidden="true">
        {theme === "dark" ? <Moon size={16} /> : theme === "light" ? <Sun size={16} /> : <Monitor size={16} />}
      </span>
      <select
        className="workly-theme-select"
        aria-label="Theme"
        value={mounted ? (theme || "system") : "system"}
        onChange={(event) => setTheme(event.target.value)}
        disabled={!mounted}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
