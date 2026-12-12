import { useCallback, useEffect, useState } from "react";
import { ReactLenis } from "lenis/react";
import { Loader } from "./components/studio/Loader";
import { Header } from "./components/studio/Header";
import { PullCord } from "./components/studio/PullCord";
import { Hero } from "./components/studio/Hero";
import { Rooms } from "./components/studio/Rooms";
import { Story } from "./components/studio/Story";
import { Contact } from "./components/studio/Contact";
import { BackToTop, Reveals } from "./components/studio/Chrome";

const THEME_KEY = "rajbin-studio-theme";

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");

    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", theme === "dark" ? "#121110" : "#E7E3DD");

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        duration: 1.5,
        smoothWheel: true,
        anchors: { offset: -72 },
        syncTouch: false,
      }}
    >
      <Loader />
      <Header />
      <PullCord theme={theme} onToggleTheme={toggleTheme} />
      <main>
        <Hero />
        <Rooms />
        <Story />
        <Contact />
      </main>
      <BackToTop />
      <Reveals />
    </ReactLenis>
  );
}
