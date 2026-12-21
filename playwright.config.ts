import { defineConfig } from "@playwright/test"

const baseURL = process.env.PARK_URL || "http://127.0.0.1:3348"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL },
  timeout: 60000,
  workers: 2,
  webServer: process.env.PARK_URL
    ? undefined
    : {
        command: "npm run dev -- --hostname 127.0.0.1 --port 3348",
        url: baseURL,
        reuseExistingServer: true,
      },
  projects: [
    { name: "desktop", use: { viewport: { width: 1360, height: 900 } } },
    {
      name: "phone",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
})
