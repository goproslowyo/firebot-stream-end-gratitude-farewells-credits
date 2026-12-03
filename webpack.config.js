const path = require("node:path");
const packageJson = require("./package.json");

module.exports = {
  target: "node",
  mode: "production",
  entry: "./src/main.ts",
  // Firebot injects the plugin API at runtime by intercepting this require; the npm package is a
  // types-only shim that throws when loaded, so it must never be bundled.
  externals: {
    "@crowbartools/firebot-types": "commonjs2 @crowbartools/firebot-types",
  },
  output: {
    // Firebot loads a single CommonJS file whose module.exports is the plugin object.
    libraryTarget: "commonjs2",
    libraryExport: "default",
    path: path.resolve(__dirname, "dist"),
    filename: `${packageJson.scriptOutputName}.js`,
  },
  resolve: {
    extensions: [".ts", ".js"],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: "ts-loader",
        exclude: /node_modules/,
      },
    ],
  },
  optimization: {
    // Keep output readable; Firebot does not require minification.
    minimize: false,
  },
};
