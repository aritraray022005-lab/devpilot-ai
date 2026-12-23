import { createRequire } from "node:module";
import { Parser, Language, type Node } from "web-tree-sitter";

const require = createRequire(import.meta.url);
const grammars = {
  javascript: ["tree-sitter-javascript/tree-sitter-javascript.wasm", /\.(js|jsx|mjs|cjs)$/],
  typescript: ["tree-sitter-typescript/tree-sitter-typescript.wasm", /\.ts$/],
  tsx: ["tree-sitter-typescript/tree-sitter-tsx.wasm", /\.tsx$/],
  python: ["tree-sitter-python/tree-sitter-python.wasm", /\.py$/],
} as const;
type Lang = keyof typeof grammars;
export const languageOf = (path: string) =>
  (Object.keys(grammars) as Lang[]).find((l) => grammars[l][1].test(path));

const kinds: Record<string, string> = {
  function_declaration: "function", generator_function_declaration: "function", function_definition: "function",
  method_definition: "method", class_declaration: "class", abstract_class_declaration: "class",
  class_definition: "class", interface_declaration: "interface",
};
const loaded = new Map<Lang, Promise<Language>>();
let ready: Promise<void> | undefined;

export async function analyze(path: string, source: string) {
  const language = languageOf(path)!;
  await (ready ??= Parser.init());
  if (!loaded.has(language)) loaded.set(language, Language.load(require.resolve(grammars[language][0])));
  const parser = new Parser();
  parser.setLanguage(await loaded.get(language)!);
  const tree = parser.parse(source)!;
  const symbols: { name: string; kind: string; line: number; endLine: number }[] = [];
  const imports: string[] = [];
  const stack: Node[] = [tree.rootNode];
  while (stack.length) {
    const node = stack.pop()!;
    const arrow = node.type === "variable_declarator" &&
      ["arrow_function", "function_expression"].includes(node.childForFieldName("value")?.type ?? "");
    const kind = arrow ? "function" : kinds[node.type];
    const name = node.childForFieldName("name")?.text;
    if (kind && name) symbols.push({ name, kind, line: node.startPosition.row + 1, endLine: node.endPosition.row + 1 });
    if (node.type === "import_statement" || node.type === "import_from_statement") imports.push(node.text.slice(0, 200));
    for (let i = node.namedChildCount - 1; i >= 0; i--) stack.push(node.namedChild(i)!);
  }
  tree.delete();
  parser.delete();
  return { path, language, lines: source ? source.replace(/\n$/, "").split("\n").length : 0, symbols, imports };
}
