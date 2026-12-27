import { defineConfig } from "vite";
import { readFile } from "node:fs/promises";

export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/data/imagery/**",
      ],
    },
  },
  build: { target: "es2022", license: { fileName: "third-party-licenses.md" } },
  plugins: [
    {
      name: "invicta-local-references",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use("/__refs", (req, res) => {
          const file = req.url?.slice(1) ?? "";
          if (
            !["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(
              req.socket.remoteAddress ?? "",
            ) ||
            !/^(?:(?:catalog|missing)\.json|commons-\d+\.webp|ortho-(?:-256|0)-(?:0|256)-(?:256|512|1024)\.webp)$/.test(
              file,
            )
          ) {
            res.statusCode = 404;
            res.end();
            return;
          }
          readFile("data/imagery/" + file)
            .then((data) => {
              res.setHeader(
                "Content-Type",
                file.endsWith("json") ? "application/json" : "image/webp",
              );
              res.setHeader("Cache-Control", "private,no-store");
              res.end(data);
            })
            .catch(() => {
              res.statusCode = 404;
              res.end();
            });
        });
      },
    },
  ],
});
