// Simple expression compiler in TypeScript
// Supports +, -, *, / and parentheses with integer literals.
// It lexes, parses into an AST, emits a tiny IR and evaluates it.

type Token = { type: 'num' | 'op' | 'lparen' | 'rparen'; value: string };

function lexer(input: string): Token[] {
  const tokens: Token[] = [];
  const ops = '+-*/';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') continue;
    if (/[0-9]/.test(ch)) {
      let num = ch;
      while (i + 1 < input.length && /[0-9]/.test(input[i + 1])) {
        num += input[++i];
      }
      tokens.push({ type: 'num', value: num });
    } else if (ops.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
    } else if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch });
    } else if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch });
    } else {
      throw new Error(`Unexpected character: ${ch}`);
    }
  }
  return tokens;
}

// AST node definitions
interface NumNode { type: 'num'; value: number }
interface BinNode { type: 'bin'; op: string; left: ASTNode; right: ASTNode }
type ASTNode = NumNode | BinNode;

// Recursive‑descent parser with precedence handling
function parse(tokens: Token[]): ASTNode {
  let pos = 0;
  function peek(): Token | null { return tokens[pos] || null; }
  function consume(): Token { return tokens[pos++]; }

  function parsePrimary(): ASTNode {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of input');
    if (tok.type === 'num') {
      consume();
      return { type: 'num', value: parseInt(tok.value, 10) };
    }
    if (tok.type === 'lparen') {
      consume();
      const expr = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
      consume();
      return expr;
    }
    throw new Error(`Unexpected token: ${tok.value}`);
  }

  const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

  function parseExpression(minPrec = 0): ASTNode {
    let left = parsePrimary();
    while (true) {
      const next = peek();
      if (!next || next.type !== 'op') break;
      const prec = PRECEDENCE[next.value];
      if (prec < minPrec) break;
      const op = consume().value;
      // for right‑associative operators you would use prec+1
      let right = parseExpression(prec + 1);
      left = { type: 'bin', op, left, right };
    }
    return left;
  }

  const ast = parseExpression();
  if (pos < tokens.length) throw new Error('Unexpected trailing tokens');
  return ast;
}

// Tiny IR representation – each instruction is a string for simplicity
type IR = string[];

function emitIR(node: ASTNode, ir: IR = []): IR {
  if (node.type === 'num') {
    ir.push(`push ${node.value}`);
  } else if (node.type === 'bin') {
    emitIR(node.left, ir);
    emitIR(node.right, ir);
    ir.push(`${node.op}`);
  }
  return ir;
}

// Simple interpreter for the IR
function evaluateIR(ir: IR): number {
  const stack: number[] = [];
  for (const instr of ir) {
    const parts = instr.split(' ');
    if (parts[0] === 'push') {
      stack.push(parseInt(parts[1], 10));
    } else {
      const b = stack.pop()!;
      const a = stack.pop()!;
      let res: number;
      switch (parts[0]) {
        case '+': res = a + b; break;
        case '-': res = a - b; break;
        case '*': res = a * b; break;
        case '/': res = Math.trunc(a / b); break; // integer division
        default: throw new Error(`Unknown op ${parts[0]}`);
      }
      stack.push(res);
    }
  }
  if (stack.length !== 1) throw new Error('Invalid IR');
  return stack[0];
}

// Main function – compiles and runs a hard‑coded expression
export function main(): void {
  const expr = '4+5-3*8/(8-3)';
  const tokens = lexer(expr);
  const ast = parse(tokens);
  const ir = emitIR(ast);
  const result = evaluateIR(ir);
  console.log(`Expression: ${expr}`);
  console.log('IR:', ir.join(' ; '));
  console.log('Result:', result);
}

// If executed directly
if (require.main === module) {
  main();
}
