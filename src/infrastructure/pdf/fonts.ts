import "server-only";
import { join } from "node:path";

// Liberation Sans ships with pdfjs-dist and covers Romanian letters (ș, ț) that the PDF standard fonts cannot encode.
// shortcut: resolved from the project root (works for next dev/start and vitest); move the font into the repo if the app is deployed from another directory.
export const SANS_FONT_PATH = join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf");
export const STANDARD_FONTS_DIR = join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/");
