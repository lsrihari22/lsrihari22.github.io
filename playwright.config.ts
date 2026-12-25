import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 4,
  use: { baseURL: "http://localhost:4180", launchOptions: { args: ["--disable-3d-apis"] } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "reduced-motion", use: { ...devices["Desktop Chrome"], contextOptions: { reducedMotion: "reduce" } } },
  ],
  webServer: { command: "npx vite preview --port 4180 --strictPort", url: "http://localhost:4180", reuseExistingServer: true },
});
