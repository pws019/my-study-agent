import { Button } from "@my-study-agent/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@my-study-agent/ui/components/dropdown-menu";
import { Check, Moon, Sun } from "lucide-react";

import { useTheme } from "@/components/theme-provider";

const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

export function ModeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="rounded-full" />}>
        <Sun className="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <Moon className="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
        <span className="sr-only">Toggle theme</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        className="rounded-md border border-border/70 p-1 shadow-sm"
      >
        {THEME_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            className="rounded-sm px-2 py-1.5 pr-7 data-[active]:bg-accent data-[active]:text-accent-foreground"
            data-active={theme === option.value ? "" : undefined}
            onClick={() => setTheme(option.value)}
          >
            {option.label}
            {theme === option.value && <Check className="ml-auto h-3.5 w-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
