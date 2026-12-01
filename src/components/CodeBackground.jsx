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
    ],
    [
        'export function debounce(callback, delayMs) {',
        '  let timerId;',
        '  return (...args) => {',
        '    clearTimeout(timerId);',
        '    timerId = setTimeout(() => callback(...args), delayMs);',
        '  };',
        '}',
        ''
    ],
    [
        'const groupBy = (records, key) => {',
        '  const groups = {};',
        '  for (const record of records) {',
        '    (groups[record[key]] ??= []).push(record);',
        '  }',
        '  return groups;',
        '};',
        ''
    ],
    [
        'async function fetchUsers(page = 1) {',
        '  const response = await fetch("/api/users?page=" + page);',
        '  const { data, total } = await response.json();',
        '  return { users: data, total };',
        '}',
        ''
    ],
    [
        'const formatPrice = (amount, currency = "EUR") =>',
        '  new Intl.NumberFormat("en-US", {',
        '    style: "currency",',
        '    currency',
        '  }).format(amount);',
        ''
    ],
    [
        'class EventBus {',
        '  #listeners = new Map();',
        '  on(eventName, handler) {',
        '    const handlers = this.#listeners.get(eventName) ?? [];',
        '    this.#listeners.set(eventName, [...handlers, handler]);',
        '  }',
        '}',
        ''
    ],
    [
        'export const useFetch = (url) => {',
        '  const [state, setState] = useState({ loading: true });',
        '  useEffect(() => {',
        '    fetchJson(url).then((data) => setState({ data }));',
        '  }, [url]);',
        '  return state;',
        '};',
        ''
    ],
    [
        'const retry = async (task, attempts = 3) => {',
        '  for (let attempt = 1; attempt <= attempts; attempt += 1) {',
        '    try {',
        '      return await task();',
        '    } catch (error) {',
        '      if (attempt === attempts) throw error;',
        '    }',
        '  }',
        '};',
        ''
    ],
    [
        'const activeUsers = users',
        '  .filter((user) => user.isActive)',
        '  .map(({ id, email }) => ({ id, email }))',
        '  .sort((left, right) => left.id - right.id);',
        ''
    ],
    [
        'function clamp(value, min, max) {',
        '  return Math.min(Math.max(value, min), max);',
        '}',
        'const progress = clamp(loaded / total, 0, 1);',
        ''
    ],
    [
        'const settings = JSON.parse(',
        '  localStorage.getItem("settings") ?? "{}"',
        ');',
        'settings.theme ??= "dark";',
        'localStorage.setItem("settings", JSON.stringify(settings));',
        ''
    ],
    [
        'switch (action.type) {',
        '  case "add":',
        '    return [...state, action.item];',
        '  case "remove":',
        '    return state.filter((item) => item.id !== action.id);',
        '  default:',
        '    return state;',
        '}',
        ''
    ],
    [
        'const results = await Promise.allSettled(requests);',
        'const failed = results.filter(',
        '  (result) => result.status === "rejected"',
        ');',
        'console.warn("Failed requests:", failed.length);',
        ''
    ]
];

const LAYER_NAMES = ['far', 'mid', 'near'];
const COLUMNS_PER_LAYER = 5;

// --| Minimum lines per loop, so a column is always taller than the viewport
const MIN_LINES_PER_LOOP = 84;

/**
 * Returns a shuffled copy of a list (Fisher-Yates).
 *
 * @param   {Array} list - Items to shuffle
 * @returns {Array}      A new, randomly ordered array
 */
const shuffle = (list) => {
    const shuffled = [...list];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));

        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled;
};

/**
 * Builds the text of one column.
 * Snippets are shuffled so every column and page load differs, repeated to fill the loop,
 * then doubled so a -50% translate loops seamlessly.
 *
 * @returns {string} The column text
 */
const buildColumnText = () => {
    const lines = shuffle(SNIPPETS).flat();
    const loop = [];

    while (loop.length < MIN_LINES_PER_LOOP) {
        loop.push(...lines);
    }

    return `${loop.join('\n')}\n`.repeat(2);
};

// --| Built once per page load, in a new random order each time
const LAYERS = LAYER_NAMES.map((layerName) => ({
    layerName,
    columns: Array.from({ length: COLUMNS_PER_LAYER }, () => buildColumnText())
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
