import React from "react";
import ChatPlatform from "./components/ChatPlatform";
import { useTheme } from "./hooks/useTheme";
import { Sun, Moon } from "lucide-react";

export default function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="h-screen">
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="fixed right-4 top-4 z-50 p-2 rounded-md shadow-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
        title="Toggle light/dark"
      >
        {theme === "light" ? <Moon className="w-5 h-5 text-gray-700" /> : <Sun className="w-5 h-5 text-yellow-300" />}
      </button>
      <ChatPlatform />
    </div>
  );
}
