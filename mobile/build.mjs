import { build } from "esbuild";
await build({
    entryPoints: ["src/app.js"], bundle: true, minify: true, format: "esm", target: "es2020",
    outfile: "www/bundle.js", loader: { ".png": "dataurl" }, legalComments: "none"
});
