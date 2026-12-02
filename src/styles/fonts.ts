/**
 * The self-hosted typefaces, bundled into the build so the console never
 * requests a font from the network (docs/console/visual-reference.md,
 * "Typography"; decisions 65 and 589): Source Sans 3 (no monospace since decision 846 of
 * proposals/visual-v3.md), and Stack Sans Text
 * in its one bold weight for the "Biofor Motion" wordmark (decision 98).
 * Latin subset only: it covers Brazilian Portuguese and English, the
 * console's two languages.
 */
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-500.css';
import '@fontsource/source-sans-3/latin-600.css';
import '@fontsource/source-sans-3/latin-700.css';
import '@fontsource/stack-sans-text/latin-700.css';
