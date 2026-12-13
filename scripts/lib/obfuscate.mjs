/**
 * 零依赖轻量级编译混淆与压缩器（专为 Velai Pro V2 插件设计）
 * - 100% 兼容 QuickJS (rquickjs 0.14) 与受控 WebView CSP（零 eval / 零 new Function / 零外部脚本）
 * - 去除注释与多余空白，对字符串字面量与模板静态段执行 Hex/Unicode 编码，使 .velai-plugin 产物不易被直接肉眼阅读
 */

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'throw', 'case', 'delete', 'void', 'typeof', 'in',
  'instanceof', 'of', 'new', 'yield', 'await', 'else', 'do',
]);

function encodeLiteralChar(ch) {
  const code = ch.charCodeAt(0);
  if (code > 0x7f) {
    return `\\u${code.toString(16).padStart(4, '0')}`;
  }
  if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) {
    return `\\x${code.toString(16).padStart(2, '0')}`;
  }
  return ch;
}

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || (ch >= '0' && ch <= '9');
}

export function obfuscateJs(source) {
  const src = String(source || '');
  const len = src.length;
  let i = 0;
  let out = '';
  let canStartRegex = true;
  const braceStack = []; // 'block' | 'tpl'

  function scanTemplateChunk() {
    while (i < len) {
      const ch = src[i];
      if (ch === '\\') {
        out += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === '`') {
        out += '`';
        i += 1;
        canStartRegex = false;
        return;
      }
      if (ch === '$' && src[i + 1] === '{') {
        out += '${';
        i += 2;
        braceStack.push('tpl');
        canStartRegex = true;
        return;
      }
      out += encodeLiteralChar(ch);
      i += 1;
    }
  }

  while (i < len) {
    const ch = src[i];
    const next = src[i + 1];

    // Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && src[i] !== '\n') i += 1;
      continue;
    }

    // Multi-line comment
    if (ch === '/' && next === '*') {
      i += 2;
      let hasNewline = false;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') hasNewline = true;
        i += 1;
      }
      i += 2;
      out += hasNewline ? '\n' : ' ';
      continue;
    }

    // String literal ('...' or "...")
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      const start = i;
      i += 1;
      let inner = '';
      while (i < len && src[i] !== quote) {
        if (src[i] === '\\') {
          inner += src.slice(i, i + 2);
          i += 2;
        } else {
          inner += encodeLiteralChar(src[i]);
          i += 1;
        }
      }
      const rawLit = src.slice(start, i + 1);
      i += 1;
      if (rawLit === "'use strict'" || rawLit === '"use strict"') {
        out += rawLit;
      } else {
        out += quote + inner + quote;
      }
      canStartRegex = false;
      continue;
    }

    // Template literal (`...`)
    if (ch === '`') {
      out += '`';
      i += 1;
      scanTemplateChunk();
      continue;
    }

    // Regex literal
    if (ch === '/' && canStartRegex) {
      let body = '/';
      i += 1;
      let inClass = false;
      while (i < len) {
        const c = src[i];
        body += c;
        if (c === '\\' && i + 1 < len) {
          body += src[i + 1];
          i += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i += 1;
          while (i < len && isIdentStart(src[i])) {
            body += src[i];
            i += 1;
          }
          break;
        }
        i += 1;
      }
      out += body;
      canStartRegex = false;
      continue;
    }

    // Identifier or keyword
    if (isIdentStart(ch)) {
      let id = ch;
      i += 1;
      while (i < len && isIdentPart(src[i])) {
        id += src[i];
        i += 1;
      }
      out += id;
      canStartRegex = REGEX_PRECEDING_KEYWORDS.has(id);
      continue;
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      let num = ch;
      i += 1;
      while (i < len && /[0-9a-fA-FxXoObBn._]/.test(src[i])) {
        num += src[i];
        i += 1;
      }
      out += num;
      canStartRegex = false;
      continue;
    }

    // Braces (handle template interpolation closing)
    if (ch === '{') {
      braceStack.push('block');
      out += ch;
      i += 1;
      canStartRegex = true;
      continue;
    }
    if (ch === '}') {
      const kind = braceStack.pop();
      out += ch;
      i += 1;
      if (kind === 'tpl') {
        scanTemplateChunk();
      } else {
        canStartRegex = true;
      }
      continue;
    }

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      out += ch;
      i += 1;
      continue;
    }

    // Punctuators / operators
    out += ch;
    i += 1;
    canStartRegex = '([,;:=!?&|^~+-*%<>'.includes(ch);
  }

  // Strip leading/trailing horizontal spaces per line and drop empty lines
  return out
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
}

function minifyCss(css) {
  return String(css || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function obfuscateHtml(html) {
  let result = String(html || '');

  // Strip HTML comments (velai:workflow has already been injected before this step)
  result = result.replace(/<!--[\s\S]*?-->/g, '');

  // Protect & transform <style>, <script>, <textarea>, <pre> blocks
  const blocks = [];
  const stash = text => {
    const token = `__VELAI_BLK_${blocks.length}__`;
    blocks.push(text);
    return token;
  };

  result = result.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_m, attrs, body) =>
    stash(`<style${attrs}>${minifyCss(body)}</style>`),
  );

  result = result.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, body) => {
    if (/\bsrc\s*=/.test(attrs) || !body.trim()) return stash(m);
    return stash(`<script${attrs}>${obfuscateJs(body)}</script>`);
  });

  result = result.replace(/<(textarea|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, m => stash(m));

  // Compact remaining HTML whitespace cleanly
  result = result
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/>\n+</g, '><');

  return result.replace(/__VELAI_BLK_(\d+)__/g, (_m, idx) => blocks[Number(idx)]);
}
