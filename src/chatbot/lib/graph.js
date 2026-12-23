/**
 * Works out the shape of a dependency list.
 * nodes: [{ id, dependsOn?: [id] }]. Unknown ids are ignored and cycles are tolerated.
 */
export function buildGraph(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const parents = new Map();
  const children = new Map(nodes.map((node) => [node.id, []]));
  for (const node of byId.values()) {
    const known = [...new Set(node.dependsOn ?? [])].filter((id) => byId.has(id) && id !== node.id);
    parents.set(node.id, known);
    known.forEach((id) => children.get(id).push(node.id));
  }

  // Depth is the longest route from a start, so every arrow points forwards.
  const depth = new Map();
  const visiting = new Set();
  const measure = (id) => {
    if (depth.has(id)) return depth.get(id);
    if (visiting.has(id)) return 0; // a cycle: stop here
    visiting.add(id);
    const value = Math.max(-1, ...parents.get(id).map(measure)) + 1;
    visiting.delete(id);
    depth.set(id, value);
    return value;
  };
  byId.forEach((_, id) => measure(id));

  let roots = [...byId.keys()].filter((id) => parents.get(id).length === 0);
  if (!roots.length && byId.size) roots = [byId.keys().next().value];

  const walk = (id, edges) => {
    const found = new Set();
    const queue = [...(edges.get(id) ?? [])];
    while (queue.length) {
      const next = queue.pop();
      if (next === id || found.has(next)) continue;
      found.add(next);
      queue.push(...edges.get(next));
    }
    return found;
  };

  return {
    byId, parents, children, depth, roots,
    upstream: (id) => walk(id, parents),
    downstream: (id) => walk(id, children),
    /** One route from a start to this node, following first dependencies. */
    routeTo: (id) => {
      const route = [];
      for (let next = id; next !== undefined && !route.includes(next); next = parents.get(next)?.[0]) route.unshift(next);
      return route;
    },
  };
}

/** Places nodes in columns by depth, ordered so that lines cross less. */
export function layoutColumns(graph) {
  const columns = [];
  graph.depth.forEach((level, id) => { (columns[level] ??= []).push(id); });
  const row = new Map();
  const index = (column) => column.forEach((id, i) => row.set(id, i - (column.length - 1) / 2));
  columns.forEach(index);
  const average = (ids) => (ids.length ? ids.reduce((sum, id) => sum + row.get(id), 0) / ids.length : null);
  const sortBy = (column, edges) => {
    const keys = new Map(column.map((id) => [id, average(edges.get(id)) ?? row.get(id)]));
    column.sort((a, b) => keys.get(a) - keys.get(b));
    index(column);
  };
  for (let pass = 0; pass < 4; pass += 1) {
    columns.forEach((column) => sortBy(column, graph.parents));
    [...columns].reverse().forEach((column) => sortBy(column, graph.children));
  }
  return columns;
}

/**
 * What one job needs and what waits on it, nearest first, up to `limit`.
 * Jobs with no link to it are left out, so a flow of thousands stays readable.
 */
export function connected(graph, id, limit) {
  const found = new Set([id]);
  let before = [id];
  let after = [id];
  const step = (ring, edges) => {
    const next = [];
    ring.forEach((from) => edges.get(from).forEach((to) => {
      if (found.has(to) || found.size >= limit) return;
      found.add(to);
      next.push(to);
    }));
    return next;
  };
  while ((before.length || after.length) && found.size < limit) {
    before = step(before, graph.parents);
    after = step(after, graph.children);
  }
  return [...found].map((key) => graph.byId.get(key));
}
