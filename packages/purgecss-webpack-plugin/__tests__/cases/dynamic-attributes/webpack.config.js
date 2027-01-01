import path from "path";
import glob from "fast-glob";
import MiniCssExtractPlugin from "mini-css-extract-plugin";
import { PurgeCSSPlugin } from "../../../src/";

const PATHS = {
  src: path.join(__dirname, "src"),
};

export default {
  mode: "development",
  devtool: false,
  entry: "./src/index.js",
  module: {
    rules: [
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, "css-loader"],
      },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: "[name].css",
    }),
    new PurgeCSSPlugin({
      paths: glob.sync(`${PATHS.src}/*`),
      dynamicAttributes: ["aria-selected"],
    }),
  ],
};
