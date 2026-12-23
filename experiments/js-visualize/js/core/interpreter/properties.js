/** Properties and assignment targets. */
JB.module('pg.jsVisualize.parts.InterpreterProperties', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, VPromise, PROTO, isCallable, isObject, isError, typeOf, toStr, toNum } = V;
  const InterpreterOperators = JB.require('pg.jsVisualize.parts.InterpreterOperators');

  class InterpreterProperties extends InterpreterOperators {
    spread(v, node) {
      if (Array.isArray(v)) return v.slice();
      if (typeof v === 'string') return Array.from(v);
      throw this.thrown('TypeError', this.text(node.arg, 30) + ' is not iterable', node);
    }

    propKey(k) { return typeof k === 'number' ? String(k) : isObject(k) ? toStr(k, this.src) : String(k); }

    *assignTo(target, env, v) {
      if (target.type === 'Ident') { this.setVar(target.name, env, v, target); return; }
      const obj = yield* this.eval(target.object, env);
      const key = target.computed ? this.propKey(yield* this.eval(target.computed, env)) : target.prop;
      this.setProp(obj, key, v, target);
    }

    setVar(name, env, v, node) {
      const b = env.lookup(name);
      if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
      if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
      if (b.kind === 'const') throw this.thrown('TypeError', 'Assignment to constant variable.', node);
      if (b.kind === 'builtin') throw this.thrown('TypeError', 'Cannot assign to read only built-in \'' + name + '\' in this visualizer', node);
      b.value = v;
    }

    getProp(obj, key, node) {
      if (obj == null) throw this.thrown('TypeError', 'Cannot read properties of ' + obj + ' (reading \'' + key + '\')', node);
      const M = this.methods;
      if (typeof obj === 'string') {
        if (key === 'length') return obj.length;
        if (/^\d+$/.test(key)) return obj[key];
        return M.string[key];
      }
      if (typeof obj === 'number') return M.number[key];
      if (typeof obj === 'boolean') return key === 'toString' ? M.number.toString : undefined;
      if (Array.isArray(obj)) {
        if (key === 'length') return obj.length;
        if (/^\d+$/.test(key)) return obj[key];
        return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : M.array[key];
      }
      if (obj instanceof VPromise) return M.promise[key];
      if (isCallable(obj)) {
        if (key in obj.props) return obj.props[key];
        if (key === 'name') return obj.name;
        if (key === 'length') return obj instanceof Closure ? obj.node.params.length : 0;
        if (key === 'prototype' && obj instanceof Closure && !obj.isArrow && !obj.isAsync) {
          const proto = this.alloc(Object.create(null));
          obj.props.prototype = proto;
          return proto;
        }
        return M.fn[key];
      }
      for (let o = obj; o; o = PROTO.get(o)) if (Object.prototype.hasOwnProperty.call(o, key)) return o[key];
      if (isError(obj) && key === 'stack') return toStr(obj) + '\n    at <anonymous>';
      return M.object[key];
    }

    setProp(obj, key, v, node) {
      if (obj == null) throw this.thrown('TypeError', 'Cannot set properties of ' + obj + ' (setting \'' + key + '\')', node);
      if (typeof obj !== 'object' && !isCallable(obj)) throw this.thrown('TypeError', 'Cannot create property \'' + key + '\' on ' + typeOf(obj) + ' \'' + toStr(obj) + '\'', node);
      if (obj instanceof VPromise) return;
      if (isCallable(obj)) { obj.props[key] = v; return; }
      if (Array.isArray(obj) && key === 'length') { obj.length = toNum(v); return; }
      obj[key] = v;
    }
  }

  return InterpreterProperties;
});
