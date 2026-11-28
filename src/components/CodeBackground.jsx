/**
 * Code snippets (JS and TS) shown in the background. Each entry is one snippet, one string per line.
 */
const SNIPPETS = [
    [
        'const total = items',
        '  .filter(Boolean)',
        '  .reduce((sum, item) => {',
        '    return sum + item.price;',
        '  }, 0);',
        ''
    ],
    [
        'export const load = async (id) => {',
        '  const res = await fetch(id);',
        '  if (!res.ok) throw new Error(id);',
        '  return res.json();',
        '};',
        ''
    ],
    [
        'interface User {',
        '  id: number;',
        '  name: string;',
        '  roles: string[];',
        '  active?: boolean;',
        '}',
        ''
    ],
    [
        'type Maybe<T> = T | null;',
        'const first = <T,>(list: T[]): Maybe<T> => {',
        '  return list[0] ?? null;',
        '};',
        ''
    ],
    [
        'for (const entry of map) {',
        '  const [key, value] = entry;',
        '  console.log(key, value);',
        '}',
        ''
    ],
    [
        'enum Status {',
        '  Idle,',
        '  Running,',
        '  Done',
        '}',
        'class Store<T> {',
        '  private items: T[] = [];',
        '}',
        ''
    ],
    [
        'const wait = (ms) =>',
        '  new Promise((done) => {',
        '    setTimeout(done, ms);',
        '  });',
        ''
    ],
    [
        'function parse(raw: string): number {',
        '  const value = Number(raw);',
        '  return Number.isNaN(value) ? 0 : value;',
        '}',
        ''
    ],
    [
        'const label = user?.profile?.name',
        '  ?? fallback;',
        'const count = list?.length ?? 0;',
        ''
    ],
    [
        'type Draft = Partial<User>;',
        'type Lookup = Record<string, User>;',
        'type Slim = Omit<User, never>;',
        ''
    ],
    [
        'const cache = new Map();',
        'const get = (key) => {',
        '  if (cache.has(key)) {',
        '    return cache.get(key);',
        '  }',
        '  return null;',
        '};',
        ''
    ],
    [
        'const isText = (v: unknown): v is string => {',
        '  return typeof v === "string";',
        '};',
        ''
    ],
    [
        'import { useState } from "react";',
        'export const useToggle = () => {',
        '  const [on, setOn] = useState(false);',
        '  return [on, () => setOn(!on)];',
        '};',
        ''
    ],
    [
        'try {',
        '  const data = await load(id);',
        '  render(data);',
        '} catch (error) {',
        '  console.error(error);',
        '}',
        ''
    ],
    [
        'abstract class Shape {',
        '  abstract area(): number;',
        '}',
        'class Square extends Shape {',
        '  constructor(private side: number) {',
        '    super();',
        '  }',
        '}',
        ''
    ],
    [
        'const merged = { ...base, ...extra };',
        'const [head, ...rest] = list;',
        'const ok = /^[a-z]+$/.test(text);',
        ''
    ],
    [
        'type Handler = (event: Event) => void;',
        'const on = (name: string, run: Handler) => {',
        '  window.addEventListener(name, run);',
        '};',
        ''
    ]
];

const LAYER_NAMES = ['far', 'mid', 'near'];
const COLUMNS_PER_LAYER = 5;

// --| Minimum lines per loop, so a column is always taller than the viewport
const MIN_LINES_PER_LOOP = 84;

/**
 * Builds the text of one column.
 * Snippets are rotated by `seed` so columns differ, repeated to fill the loop,
 * then doubled so a -50% translate loops seamlessly.
 *
 * @param   {number} seed - Rotation offset into SNIPPETS
 * @returns {string}      The column text
 */
const buildColumnText = (seed) => {
    const offset = seed % SNIPPETS.length;
    const lines = [...SNIPPETS.slice(offset), ...SNIPPETS.slice(0, offset)].flat();
    const loop = [];

    while (loop.length < MIN_LINES_PER_LOOP) {
        loop.push(...lines);
    }

    return `${loop.join('\n')}\n`.repeat(2);
};

// --| Built once at module load, the content never changes
const LAYERS = LAYER_NAMES.map((layerName, layerIndex) => ({
    layerName,
    columns: Array.from({ length: COLUMNS_PER_LAYER }, (_, columnIndex) => buildColumnText((layerIndex * COLUMNS_PER_LAYER) + columnIndex))
}));

/**
 * Decorative backdrop of slowly drifting JS/TS code, split in parallax depth layers.
 * Styling and motion live in index.css. Purely visual: hidden from assistive tech, no pointer events.
 *
 * @component
 * @returns {JSX.Element} The background layers
 */
const CodeBackground = () => (
    <div className="code-bg" aria-hidden="true">
        {LAYERS.map(({ layerName, columns }) => (
            <div key={layerName} className={`code-bg-layer code-bg-layer-${layerName}`}>
                {columns.map((text, index) => (
                    <div key={index} className="code-bg-column">{text}</div>
                ))}
            </div>
        ))}
    </div>
);

export default CodeBackground;
