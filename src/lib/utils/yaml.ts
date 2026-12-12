const BARE_KEY = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const YAML_BOOL = /^(true|false|null|yes|no|on|off|y|n|~)$/i;

function quoteString(value: string): string {
  if (
    value === '' ||
    YAML_BOOL.test(value) ||
    /[:#\n"'&*!|>%@`\\[\],{}]/.test(value) ||
    /^\s|\s$/.test(value) ||
    /^-?\d/.test(value) ||
    value.includes(': ')
  ) {
    return JSON.stringify(value);
  }
  return value;
}

function quoteKey(key: string): string {
  return BARE_KEY.test(key) ? key : JSON.stringify(key);
}

export function toYaml(val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (val === null) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') return quoteString(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        const rendered = toYaml(item, indent + 1);
        if (item && typeof item === 'object') {
          return `${pad}- ${rendered.trimStart()}`;
        }
        return `${pad}- ${rendered}`;
      })
      .join('\n');
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([key, value]) => {
      const name = quoteKey(key);
      if (value && typeof value === 'object') {
        return `${pad}${name}:\n${toYaml(value, indent + 1)}`;
      }
      return `${pad}${name}: ${toYaml(value, indent + 1)}`;
    })
    .join('\n');
}
