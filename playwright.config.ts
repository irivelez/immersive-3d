import { defineConfig } from '@playwright/test'

// Each software GL context can occupy every available core. Keep the isolated
// capability probe independent, and serialize it with visits to the hall.
export default defineConfig({
  testDir:'./tests',
  workers:1,
  use:{headless:true,serviceWorkers:'block'},
})
