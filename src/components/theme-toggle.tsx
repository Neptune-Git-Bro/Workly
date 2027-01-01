"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <button className="icon-button" aria-label="Choose appearance" disabled><Monitor size={17} /></button>;
  }

  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <div className="theme-control" aria-label="Theme preference">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          className={`theme-option ${theme === value ? "is-active" : ""}`}
          onClick={() => setTheme(value)}
          aria-label={`${label} theme`}
          aria-pressed={theme === value}
          title={label}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}
