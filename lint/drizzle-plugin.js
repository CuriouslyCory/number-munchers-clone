// Oxlint JS plugin porting `enforce-delete-with-where` and
// `enforce-update-with-where` from eslint-plugin-drizzle, which can't load
// under oxlint without pulling in @typescript-eslint/utils and ESLint itself.

/** @param {any} node */
const calleeName = (node) => {
  if (node.type === "Identifier") return node.name;
  if (node.type === "MemberExpression" && node.property.type === "Identifier")
    return node.property.name;
  if (node.type === "CallExpression") return calleeName(node.callee);
  return undefined;
};

/** @param {any} node @param {any[]} options */
const isDrizzleObj = (node, options) => {
  const names = options[0]?.drizzleObjectName ?? [];
  const name = calleeName(node.object);
  if (name === undefined) return false;
  if (typeof names === "string") return name === names;
  return names.length === 0 || names.includes(name);
};

/** @param {any} node */
const memberPath = (node) => {
  const parts = [];
  let obj = node.object;
  while (obj) {
    if (obj.type === "MemberExpression") {
      if (obj.property.type === "Identifier") parts.unshift(obj.property.name);
      obj = obj.object;
    } else if (obj.type === "CallExpression") {
      const name = calleeName(obj.callee);
      if (name) parts.unshift(`${name}(...)`);
      if (obj.callee.type !== "MemberExpression") break;
      obj = obj.callee.object;
    } else {
      if (obj.type === "Identifier") parts.unshift(obj.name);
      if (obj.type === "ThisExpression") parts.unshift("this");
      break;
    }
  }
  return parts.join(".");
};

const schema = [
  {
    type: "object",
    properties: { drizzleObjectName: { type: ["string", "array"] } },
    additionalProperties: false,
  },
];

/**
 * @param {"delete" | "update"} method
 * @param {(node: any) => any} target member expression for `<db>.<method>`, if `node` ends the chain
 */
const whereRule = (method, target) => ({
  meta: {
    type: "problem",
    schema,
    messages: {
      missingWhere: `Without \`.where(...)\` you will ${method} all the rows in a table. If you didn't want to do it, please use \`{{ obj }}.${method}(...)${method === "update" ? ".set(...)" : ""}.where(...)\` instead. Otherwise you can ignore this rule here`,
    },
  },
  /** @param {any} context */
  create(context) {
    // Member expressions are visited outermost-first, so a trailing `.where`
    // is seen right before the `.delete` / `.set` it guards.
    let lastName = "";
    return {
      /** @param {any} node */
      MemberExpression(node) {
        if (node.property.type !== "Identifier") return;
        const member = lastName !== "where" ? target(node) : undefined;
        if (member && isDrizzleObj(member, context.options)) {
          context.report({
            node,
            messageId: "missingWhere",
            data: { obj: memberPath(member) },
          });
        }
        lastName = node.property.name;
      },
    };
  },
});

export default {
  meta: { name: "drizzle" },
  rules: {
    "enforce-delete-with-where": whereRule("delete", (node) =>
      node.property.name === "delete" ? node : undefined,
    ),
    "enforce-update-with-where": whereRule("update", (node) =>
      node.property.name === "set" &&
      node.object.type === "CallExpression" &&
      node.object.callee.type === "MemberExpression" &&
      node.object.callee.property.type === "Identifier" &&
      node.object.callee.property.name === "update"
        ? node.object.callee
        : undefined,
    ),
  },
};
