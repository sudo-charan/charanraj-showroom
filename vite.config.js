import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rolldownOptions: {
      input: ["index.html", "admin.html", "case.html", "pages.html", "museum.html", "gallery.html"],
    },
  },
});
