/** Operators. */
JB.module('pg.jsVisualize.parts.InterpreterOperators', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, VPromise, PROTO, isCallable, isObject, isPlain, isError, toStr, toPrim, looseEq } = V;
  const InterpreterFrames = JB.require('pg.jsVisualize.parts.InterpreterFrames');

  class InterpreterOperators extends InterpreterFrames {
    binary(op, a, b, node) {
      const src = this.src;
      switch (op) {
        case '===': return a === b;
        case '!==': return a !== b;
        case '==': return looseEq(a, b, src);
        case '!=': return !looseEq(a, b, src);
        case 'instanceof': return this.instanceOf(a, b, node);
        case 'in': {
          if (!isObject(b)) throw this.thrown('TypeError', 'Cannot use \'in\' operator to search for \'' + toStr(a) + '\' in ' + toStr(b), node);
          const k = this.propKey(a);
          if (Array.isArray(b)) return k === 'length' || (k in b);
          return isPlain(b) ? Object.prototype.hasOwnProperty.call(b, k) : false;
        }
        default: {
          const x = toPrim(a, src), y = toPrim(b, src);
          switch (op) {
            case '+': return x + y;
            case '-': return x - y;
            case '*': return x * y;
            case '/': return x / y;
            case '%': return x % y;
            case '**': return Math.pow(x, y);
            case '<': return x < y;
            case '>': return x > y;
            case '<=': return x <= y;
            case '>=': return x >= y;
            case '&': return x & y;
            case '|': return x | y;
            case '^': return x ^ y;
            case '<<': return x << y;
            case '>>': return x >> y;
            case '>>>': return x >>> y;
            default: throw new Error('op ' + op);
          }
        }
      }
    }

    instanceOf(a, b, node) {
      if (!isCallable(b)) throw this.thrown('TypeError', 'Right-hand side of \'instanceof\' is not callable', node);
      if (b instanceof Native) {
        if (b.name === 'Promise') return a instanceof VPromise;
        if (b.name === 'Array') return Array.isArray(a);
        if (/Error$/.test(b.name)) return isError(a) && (b.name === 'Error' || a.name === b.name);
        if (b.name === 'Object') return isObject(a);
        if (b.name === 'Function') return isCallable(a);
        return false;
      }
      const proto = b.props.prototype;
      for (let p = PROTO.get(a); p; p = PROTO.get(p)) if (p === proto) return true;
      return false;
    }
  }

  return InterpreterOperators;
});
