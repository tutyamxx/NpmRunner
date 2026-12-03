// --| Fenced blocks (``` or ~~~) with their info-string language tag
const FENCED_BLOCK_REGEX = /(`{3,}|~{3,})[ \t]*([\w+-]*)[^\n]*\n([\s\S]*?)\1/g;

// --| Fence tags treated as JS/TS; untagged fences are included and filtered by their content
const JS_TS_TAGS = new Set(['', 'js', 'javascript', 'jsx', 'mjs', 'cjs', 'node', 'ts', 'typescript', 'tsx', 'mts', 'cts']);

// --| Markdown indented code: a tab or 4 spaces at the start of each line
const INDENT_REGEX = /^(?:\t| {4})/gm;

// --| Start of text or a blank line, then indented non-empty lines (blank lines allowed between them)
const INDENTED_BLOCK_REGEX = /(?:^|\n[ \t]*\n)((?:(?:\t| {4})[ \t]*\S.*(?:\n|$)|[ \t]*\n)+)/g;

// --| `import x from 'y'`, `import { a, b } from 'y'` (multi-line too), `import type { T } from 'y'`
const IMPORT_REGEX = /\bimport\s+[\w$*{}\s,]+?\s+from\s+['"][^'"]+['"]/;
const REQUIRE_REGEX = /\brequire\s*\(\s*['"][^'"]+['"]\s*\)/;

/**
 * Collects JS/TS fenced code blocks, in order of appearance.
 *
 * @param   {string}   markdown - Normalized README markdown
 * @returns {string[]}          Trimmed code of each JS/TS fenced block
 */
const extractFencedBlocks = (markdown) => {
    const blocks = [];

    for (const [, , tag, code] of (markdown ?? '').matchAll(FENCED_BLOCK_REGEX)) {
        if (JS_TS_TAGS.has(tag?.toLowerCase() ?? '')) {
            blocks.push(code?.trim() ?? '');
        }
    }

    return blocks;
};

/**
 * Collects indented code blocks (a blank line, then lines indented by a tab or 4 spaces), as used by older READMEs.
 * Fenced blocks must be removed first, so their content is not picked up twice.
 *
 * @param   {string}   markdown - Normalized README markdown without fenced blocks
 * @returns {string[]}          Trimmed code of each indented block, indent removed
 */
const extractIndentedBlocks = (markdown) => [...(markdown ?? '').matchAll(INDENTED_BLOCK_REGEX)]
    .map(([, block]) => block?.replace(INDENT_REGEX, '')?.trim() ?? '')
    .filter(Boolean);

/**
 * Checks if a block only loads modules (e.g. `var bigInt = require("big-integer");`) without using them.
 *
 * @param   {string}  codeBlock - Code to check
 * @returns {boolean}           True if every non-empty line is an import or require
 */
const isSetupOnly = (codeBlock) => codeBlock?.split('\n')?.every((line) => !line?.trim() || IMPORT_REGEX.test(line) || REQUIRE_REGEX.test(line)) ?? false;

/**
 * Joins a setup-only block with the usage example that follows it, so the editor gets runnable code.
 *
 * @param   {string[]} blocks - Code blocks in order of appearance
 * @returns {string[]}        Blocks with setup-only blocks merged into their next block
 */
const mergeSetupBlocks = (blocks) => {
    const merged = [];

    for (let index = 0; index < (blocks?.length ?? 0); index += 1) {
        const block = blocks?.[index];
        const nextBlock = blocks?.[index + 1];
        const nextHasModules = IMPORT_REGEX.test(nextBlock ?? '') || REQUIRE_REGEX.test(nextBlock ?? '');

        if (nextBlock && isSetupOnly(block) && !nextHasModules) {
            merged.push(`${block}\n\n${nextBlock}`);
            index += 1;
        } else {
            merged.push(block);
        }
    }

    return merged;
};

/**
 * Extract JavaScript/TypeScript code blocks (fenced with a JS/TS tag or untagged, or indented) that contain either:
 * - At least one ES module `import` statement (priority) or, if no imports exist in any block, CommonJS `require('package')` statements
 *
 * @param   {string}   markdown - The README markdown
 * @returns {string[]}          Array of JS code blocks containing imports first, then requires
 */
export const extractJsImportCode = (markdown) => {
    const normalized = (markdown ?? '').replace(/\r\n?/g, '\n');

    const fencedBlocks = extractFencedBlocks(normalized);
    const indentedBlocks = extractIndentedBlocks(normalized.replace(FENCED_BLOCK_REGEX, '\n'));

    const importBlocks = [];
    const requireBlocks = [];

    for (const codeBlock of [...mergeSetupBlocks(fencedBlocks), ...mergeSetupBlocks(indentedBlocks)]) {
        if (IMPORT_REGEX.test(codeBlock)) {
            importBlocks.push(codeBlock);
        } else if (REQUIRE_REGEX.test(codeBlock)) {
            requireBlocks.push(codeBlock);
        }
    }

    // --| Return imports first, then requires
    return [...importBlocks, ...requireBlocks];
};
