import { extractJsImportCode } from './extractJsImportCode';

describe('🏖️ extractJsImportCode', () => {
    let markdown;

    it('Returns empty array when markdown has no JS code blocks', () => {
        markdown = `
            # Title

            Some text here.

            \`\`\`html
            <div>Hello</div>
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toEqual([]);
    });

    it('Extracts JS code blocks with ES module imports', () => {
        markdown = `
            \`\`\`js
            import React from 'react';
            console.log(React);
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toHaveLength(1);
        expect(result[0]).toContain('import React from \'react\'');
    });

    it('Prioritizes import blocks over require blocks', () => {
        markdown = `
            \`\`\`js
            const fs = require('fs');
            \`\`\`

            \`\`\`javascript
            import path from 'path';
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toHaveLength(2);
        expect(result[0]).toContain('import path from \'path\'');
        expect(result[1]).toContain('require(\'fs\')');
    });

    it('Returns require blocks if no import blocks exist', () => {
        markdown = `
            \`\`\`js
            const fs = require('fs');
            \`\`\`

            \`\`\`javascript
            const path = require("path");
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toHaveLength(2);
        expect(result[0]).toContain('require(\'fs\')');
        expect(result[1]).toContain('require("path")');
    });

    it('Ignores JS code blocks without import or require', () => {
        markdown = `
            \`\`\`js
            console.log('hello world');
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toEqual([]);
    });

    it('Handles mixed JS and non-JS code blocks', () => {
        markdown = `
            \`\`\`js
            import lodash from 'lodash';
            \`\`\`

            \`\`\`python
            import os
            \`\`\`

            \`\`\`javascript
            const fs = require('fs');
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toHaveLength(2);
        expect(result[0]).toContain('import lodash from \'lodash\'');
        expect(result[1]).toContain('require(\'fs\')');
    });

    it('Trims extracted code blocks', () => {
        markdown = `
            \`\`\`js

                import x from 'y';

            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result[0].startsWith('import')).toBe(true);
        expect(result[0].endsWith(';')).toBe(true);
    });

    it('Handles null or undefined markdown safely', () => {
        expect(extractJsImportCode(null)).toEqual([]);
        // eslint-disable-next-line no-undefined
        expect(extractJsImportCode(undefined)).toEqual([]);
    });

    it('Extracts multiple import blocks in order of appearance', () => {
        markdown = `
            \`\`\`js
            import a from 'a';
            \`\`\`

            \`\`\`javascript
            import b from 'b';
            \`\`\`
        `;

        const result = extractJsImportCode(markdown);

        expect(result).toEqual(['import a from \'a\';', 'import b from \'b\';']);
    });

    it('Triggers empty string fallback for code block with undefined capture', () => {
        const markdownTest = '```js\n```';
        const result = extractJsImportCode(markdownTest);

        expect(result).toEqual([]);
    });

    it.each(['ts', 'typescript', 'tsx', 'jsx', 'mjs'])('Extracts code blocks tagged as %s', (tag) => {
        const result = extractJsImportCode(`\`\`\`${tag}\nimport x from 'y';\n\`\`\``);

        expect(result).toEqual(['import x from \'y\';']);
    });

    it('Extracts untagged and tilde fenced code blocks', () => {
        const result = extractJsImportCode('```\nimport a from \'a\';\n```\n\n~~~\nconst b = require(\'b\');\n~~~');

        expect(result).toEqual(['import a from \'a\';', 'const b = require(\'b\');']);
    });

    it('Detects multi-line and type-only imports', () => {
        const multiLine = extractJsImportCode('```ts\nimport {\n  first,\n  second\n} from \'pkg\';\n```');
        const typeOnly = extractJsImportCode('```ts\nimport type { Options } from \'pkg\';\n```');

        expect(multiLine).toHaveLength(1);
        expect(typeOnly).toHaveLength(1);
    });

    it('Extracts indented code blocks with CRLF line endings', () => {
        const markdownTest = 'Then you can include it in your code:\r\n\r\n\tvar bigInt = require("big-integer");\r\n\r\nUsage text.';

        expect(extractJsImportCode(markdownTest)).toEqual(['var bigInt = require("big-integer");']);
    });

    it('Ignores indented lines that are not preceded by a blank line', () => {
        const markdownTest = 'Some text\n    const a = require(\'a\');';

        expect(extractJsImportCode(markdownTest)).toEqual([]);
    });

    it('Does not extract indented content from inside fenced blocks twice', () => {
        const markdownTest = '```python\n\n    import os\n    x = require("y")\n```';

        expect(extractJsImportCode(markdownTest)).toEqual([]);
    });

    it('Merges a setup-only block with the usage example that follows it', () => {
        const markdownTest = [
            '    npm install big-integer',
            '',
            'Include it:',
            '',
            '\tvar bigInt = require("big-integer");',
            '',
            'Examples:',
            '',
            '    var zero = bigInt();',
            '    var googol = bigInt("1e100");'
        ].join('\n');

        expect(extractJsImportCode(markdownTest)).toEqual([
            'var bigInt = require("big-integer");\n\nvar zero = bigInt();\nvar googol = bigInt("1e100");'
        ]);
    });

    it('Does not merge a setup-only block into a block that loads its own modules', () => {
        const markdownTest = '```js\nimport a from \'a\';\n```\n\n```js\nimport b from \'b\';\nb();\n```';

        expect(extractJsImportCode(markdownTest)).toEqual(['import a from \'a\';', 'import b from \'b\';\nb();']);
    });
});
