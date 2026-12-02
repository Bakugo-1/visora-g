import fs from "node:fs";
import sharp from "sharp";

const source = "apps/web/public/assets/images/visora.png";
const outputDirectory = "apps/web/public/icons";

fs.mkdirSync(outputDirectory, { recursive: true });

await Promise.all([192, 512].map((size) =>
  sharp(source)
    .resize(size, size, { fit: "contain", background: "#123145" })
    .png()
    .toFile(`${outputDirectory}/icon-${size}.png`)
));

console.log("PWA icons generated");
