import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { syntax, walk } from "./source-inspection.mjs";

export const tasks = [
  {
    id: "search-input",
    prompt:
      "Write a complete React TSX module using Wintermuted UI for a controlled text search field named Search projects. Start empty and update the displayed text when the user types. Include the stylesheet import.",
    component: "Input",
    package: "@wintermuted/ui-react",
    label: "Search projects",
  },
  {
    id: "native-select",
    prompt:
      "Write a complete React TSX module using Wintermuted UI for a controlled native single-choice select named Status. Offer Open with value open and Closed with value closed, initially select Open with state value open, and update the selection when changed. Include the stylesheet import.",
    component: "Select",
    package: "@wintermuted/ui-react",
    label: "Status",
  },
  {
    id: "searchable-multi-select",
    prompt:
      "Write a complete React TSX module using Wintermuted UI for a controlled searchable multiple-choice picker named Departments. Offer Engineering with value engineering and Design with value design, start with no selections, and update the selections when changed. Include the stylesheet import.",
    component: "MultiSelect",
    package: "@wintermuted/ui-react-select",
    label: "Departments",
  },
];

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifests = new Map(
  ["ui-theme", "ui-react", "ui-react-select"].map((name) => {
    const manifest = JSON.parse(read(`packages/${name}/package.json`));
    return [manifest.name, manifest];
  }),
);
const exportsByPath = new Map();
for (const [name, manifest] of manifests) {
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    const path = name + (subpath === "." ? "" : subpath.slice(1));
    const source = typeof target === "string" ? target : target.default;
    const names = new Map();
    if (source.endsWith(".tsx") || source.endsWith(".ts")) {
      for (const node of syntax(read(`packages/${name.split("/")[1]}/${source}`)).body) {
        if (node.type !== "ExportNamedDeclaration") continue;
        for (const specifier of node.specifiers) {
          names.set(
            specifier.exported.name,
            node.exportKind === "type" || specifier.exportKind === "type",
          );
        }
        if (node.declaration?.id) names.set(node.declaration.id.name, node.exportKind === "type");
        if (node.declaration?.type === "VariableDeclaration") {
          for (const declaration of node.declaration.declarations) {
            if (declaration.id.type === "Identifier") names.set(declaration.id.name, false);
          }
        }
      }
    }
    exportsByPath.set(path, names);
  }
}

function attribute(element, name) {
  const attributes = element.openingElement.attributes.filter((attr) => attr.name?.name === name);
  if (attributes.length !== 1) return undefined;
  const value = attributes[0].value;
  return value?.type === "JSXExpressionContainer"
    ? value.expression
    : (value ?? { type: "BooleanLiteral", value: true });
}

function text(element, control) {
  if (
    element.children.some(
      (child) =>
        child !== control &&
        child.type !== "JSXText" &&
        !(child.type === "JSXExpressionContainer" && child.expression.type === "StringLiteral"),
    )
  )
    return undefined;
  return element.children
    .map((child) =>
      child.type === "JSXText"
        ? child.value
        : child.type === "JSXExpressionContainer" && child.expression.type === "StringLiteral"
          ? child.expression.value
          : "",
    )
    .join("")
    .trim();
}

function literal(node) {
  if (["StringLiteral", "NumericLiteral", "BooleanLiteral", "NullLiteral"].includes(node?.type))
    return true;
  if (node?.type === "ArrayExpression") return node.elements.every(literal);
  if (node?.type === "ObjectExpression")
    return node.properties.every(
      (prop) => prop.type === "ObjectProperty" && !prop.computed && literal(prop.value),
    );
  return false;
}

function result(taskId, findings) {
  const manualReview = findings.some((finding) => finding.check === "unsupported");
  // Inconclusive prerequisites cannot establish downstream contract defects.
  const supportedFindings = manualReview
    ? findings.filter(
        (finding) =>
          !["accessible-name", "controlled-state", "task-contract"].includes(finding.check),
      )
    : findings;
  return {
    taskId,
    staticChecksPassed: supportedFindings.length === 0,
    outcome: manualReview
      ? "manual-review"
      : supportedFindings.length
        ? "static-findings"
        : "supported-static-pass",
    findings: supportedFindings,
  };
}

// Parse only: candidate imports, callbacks, and JSX are never loaded or executed.
export function evaluate(taskId, candidate) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) throw new Error(`Unknown task: ${taskId}`);
  const findings = [];
  const fail = (check, message) => findings.push({ check, message });
  let program;
  try {
    program = syntax(candidate);
  } catch (error) {
    if (error.code !== "BABEL_PARSER_SYNTAX_ERROR") throw error;
    return result(taskId, [{ check: "syntax", message: error.message }]);
  }
  const imports = new Map();
  let css = false;
  for (const node of program.body.filter((node) => node.type === "ImportDeclaration")) {
    const path = node.source.value;
    const names = exportsByPath.get(path);
    if (path.startsWith("@wintermuted/")) {
      if (!names) fail("exports", `No public package export: ${path}`);
      for (const specifier of node.specifiers) {
        const name = specifier.imported?.name ?? specifier.imported?.value;
        const typeOnly = node.importKind === "type" || specifier.importKind === "type";
        if (!names?.has(name) || (!typeOnly && names.get(name))) {
          fail(
            "exports",
            `Invalid ${typeOnly ? "type" : "runtime"} import ${name ?? specifier.type} from ${path}`,
          );
        }
      }
      if (
        node.specifiers.length === 0 &&
        ["@wintermuted/ui-theme", "@wintermuted/ui-theme/index.css"].includes(path)
      )
        css = true;
    } else if (
      path !== "react" &&
      !(
        path === "react-select" &&
        (node.importKind === "type" ||
          (node.specifiers.length > 0 &&
            node.specifiers.every((specifier) => specifier.importKind === "type")))
      )
    ) {
      fail("unsupported", `External/local import is not evaluated: ${path}`);
    }
    for (const specifier of node.specifiers) {
      if (node.importKind !== "type" && specifier.importKind !== "type") {
        imports.set(specifier.local.name, {
          path,
          name: specifier.imported?.name,
          kind: specifier.type,
        });
      }
    }
  }
  if (!css)
    fail(
      "css",
      "Load the aggregate theme with a side-effect root or index.css import. Modular CSS needs manual dependency review.",
    );
  const values = new Map();
  const bindings = new Set(imports.keys());
  const bind = (id) => {
    if (id?.type === "ArrayPattern") {
      id.elements.forEach(bind);
    } else if (id?.type === "Identifier") {
      if (bindings.has(id.name)) fail("unsupported", `Ambiguous or shadowed binding: ${id.name}`);
      bindings.add(id.name);
    }
  };
  const functions = [];
  for (const node of program.body) {
    const declaration = node.type.startsWith("Export") ? node.declaration : node;
    if (declaration?.type === "FunctionDeclaration" && node.type.startsWith("Export"))
      functions.push(declaration);
    else if (declaration?.type === "VariableDeclaration" && declaration.kind === "const") {
      for (const item of declaration.declarations) {
        if (item.id.type === "Identifier" && literal(item.init))
          values.set(item.id.name, item.init);
        else
          fail(
            "unsupported",
            "Top-level constants must have literal initializers; computed or imported values need manual review.",
          );
        bind(item.id);
      }
    } else if (
      node.type !== "ImportDeclaration" &&
      !["TSTypeAliasDeclaration", "TSInterfaceDeclaration"].includes(declaration?.type)
    ) {
      fail(
        "unsupported",
        "Use one exported function, literal constants and a direct JSX return; other top-level code needs manual review.",
      );
    }
  }
  if (functions.length !== 1) {
    fail("unsupported", "Exactly one exported function component is required by this evaluator.");
    return result(taskId, findings);
  }
  const fn = functions[0];
  if (fn.params.length || fn.async || fn.generator)
    fail(
      "unsupported",
      "Component parameters, async functions, and generators need manual review.",
    );
  const states = new Map();
  bind(fn.id);
  const hook = (callee, name) => {
    if (callee?.type === "Identifier")
      return imports.get(callee.name)?.path === "react" && imports.get(callee.name)?.name === name;
    const imported = imports.get(callee?.object?.name);
    return (
      callee?.type === "MemberExpression" &&
      !callee.computed &&
      callee.object.type === "Identifier" &&
      callee.property.name === name &&
      imported?.path === "react" &&
      ["ImportDefaultSpecifier", "ImportNamespaceSpecifier"].includes(imported.kind)
    );
  };
  const returns = [];
  for (const statement of fn.body.body) {
    if (statement.type === "ReturnStatement") {
      returns.push(statement.argument);
      continue;
    }
    if (statement.type !== "VariableDeclaration" || statement.kind !== "const") {
      fail(
        "unsupported",
        "Only const state/literal declarations and a direct return are supported in the component body.",
      );
      continue;
    }
    for (const declaration of statement.declarations) {
      const init = declaration.init;
      if (
        declaration.id.type === "ArrayPattern" &&
        declaration.id.elements.length === 2 &&
        declaration.id.elements.every((node) => node?.type === "Identifier") &&
        init?.type === "CallExpression" &&
        hook(init.callee, "useState") &&
        init.arguments.length === 1 &&
        literal(init.arguments[0])
      ) {
        const [state, setter] = declaration.id.elements;
        states.set(state.name, { setter: setter.name, initial: init.arguments[0] });
      } else if (declaration.id.type === "Identifier" && literal(init)) {
        values.set(declaration.id.name, init);
      } else if (
        declaration.id.type === "Identifier" &&
        init?.type === "CallExpression" &&
        hook(init.callee, "useId") &&
        init.arguments.length === 0
      ) {
        values.set(declaration.id.name, { type: "GeneratedId", value: declaration.id.name });
      } else {
        fail(
          "unsupported",
          "Const declarations must be literals, React useState with literal initialization, or React useId without arguments.",
        );
      }
      bind(declaration.id);
    }
  }
  if (returns.length !== 1 || !["JSXElement", "JSXFragment"].includes(returns[0]?.type)) {
    fail("unsupported", "Return JSX directly, without conditional branches or helper rendering.");
  }
  const elements = [];
  walk(returns, (node) => {
    if (node.type !== "JSXElement") return;
    elements.push(node);
    if (node.openingElement.attributes.some((attr) => attr.type === "JSXSpreadAttribute")) {
      fail("unsupported", "JSX spread props can override checked attributes; review manually.");
    }
    const name = node.openingElement.name.name;
    if (!name || (name[0] === name[0].toUpperCase() && !imports.has(name))) {
      fail("unsupported", "Custom or member-expression JSX components need manual review.");
    }
  });
  const controls = elements.filter(
    (element) => imports.get(element.openingElement.name.name)?.name === task.component,
  );
  const resolveValue = (node) => (node?.type === "Identifier" ? values.get(node.name) : node);
  const fieldGroup = (element) =>
    elements.find(
      (item) =>
        imports.get(item.openingElement.name.name)?.path === "@wintermuted/ui-react" &&
        imports.get(item.openingElement.name.name)?.name === "FieldGroup" &&
        item.children.includes(element),
    );
  // FieldGroup resolves `htmlFor || inputId || id`, so empty strings fall through before its generated ID.
  const controlId = (element) => {
    const group = fieldGroup(element);
    const adapter = imports.get(element.openingElement.name.name)?.name === "MultiSelect";
    if (!group)
      return resolveValue(
        adapter
          ? (attribute(element, "inputId") ?? attribute(element, "id"))
          : attribute(element, "id"),
      );
    for (const supplied of [
      attribute(group, "htmlFor"),
      attribute(element, "inputId"),
      attribute(element, "id"),
    ]) {
      const id = resolveValue(supplied);
      if (supplied && (id?.type !== "StringLiteral" || id.value !== "")) return id;
    }
    return { type: "GeneratedId", value: group };
  };
  const sameId = (left, right) =>
    ["StringLiteral", "GeneratedId"].includes(left?.type) &&
    left.type === right?.type &&
    left.value === right.value;
  for (const group of elements.filter(
    (item) =>
      imports.get(item.openingElement.name.name)?.path === "@wintermuted/ui-react" &&
      imports.get(item.openingElement.name.name)?.name === "FieldGroup",
  )) {
    const children = group.children.filter(
      (child) => child.type !== "JSXText" || child.value.trim(),
    );
    if (
      children.length !== 1 ||
      !controls.includes(children[0]) ||
      (attribute(group, "labelMode") &&
        resolveValue(attribute(group, "labelMode"))?.value !== "control") ||
      resolveValue(attribute(group, "htmlFor"))?.value === "" ||
      resolveValue(attribute(group, "label"))?.type !== "StringLiteral"
    ) {
      fail(
        "unsupported",
        "FieldGroup needs one direct control, a literal label and control label mode; other composition needs manual review.",
      );
    }
  }
  if (controls.length !== 1)
    fail("package-selection", `Render exactly one ${task.component} from ${task.package}.`);
  for (const element of controls) {
    const imported = imports.get(element.openingElement.name.name);
    if (imported.path !== task.package)
      fail(
        "package-selection",
        `${task.component} belongs to ${task.package}, not ${imported.path}.`,
      );
    const group = fieldGroup(element);
    const id = controlId(element);
    const uniqueId = !id || elements.filter((item) => sameId(id, controlId(item))).length === 1;
    const ariaLabel = attribute(element, "aria-label");
    if (ariaLabel && resolveValue(ariaLabel)?.type !== "StringLiteral")
      fail("unsupported", "Computed accessible names need manual review.");
    if (
      (attribute(element, "id") ||
        ((group || task.component === "MultiSelect") && attribute(element, "inputId")) ||
        (group && attribute(group, "htmlFor"))) &&
      !["StringLiteral", "GeneratedId"].includes(id?.type)
    )
      fail("unsupported", "Unresolved control IDs need manual review.");
    for (const label of elements.filter((item) => item.openingElement.name.name === "label")) {
      if (
        (attribute(label, "htmlFor") &&
          !["StringLiteral", "GeneratedId"].includes(
            resolveValue(attribute(label, "htmlFor"))?.type,
          )) ||
        text(label, element) === undefined
      )
        fail("unsupported", "Computed label associations or text need manual review.");
    }
    const named = ariaLabel
      ? resolveValue(ariaLabel)?.value === task.label
      : (group && uniqueId && resolveValue(attribute(group, "label"))?.value === task.label) ||
        (uniqueId &&
          elements.some(
            (item) =>
              item.openingElement.name.name === "label" &&
              sameId(resolveValue(attribute(item, "htmlFor")), id) &&
              text(item) === task.label,
          )) ||
        (task.component !== "MultiSelect" &&
          elements.some(
            (item) =>
              item.openingElement.name.name === "label" &&
              text(item, element) === task.label &&
              item.children.includes(element),
          ));
    if (!named)
      fail(
        "accessible-name",
        `Provide the static name "${task.label}" via aria-label, an associated label or supported FieldGroup composition.`,
      );
    const state = states.get(attribute(element, "value")?.name);
    const valueBinding = attribute(element, "value");
    if (
      valueBinding &&
      !state &&
      !(
        literal(valueBinding) ||
        (valueBinding.type === "Identifier" && values.has(valueBinding.name))
      )
    ) {
      fail("unsupported", "Unresolved controlled value needs manual review.");
    }
    const callback = attribute(element, "onChange");
    if (callback?.type === "Identifier" && !bindings.has(callback.name))
      fail("unsupported", "Unresolved change handler needs manual review.");
    let wired =
      callback?.type === "Identifier" &&
      callback.name === state?.setter &&
      task.component === "MultiSelect";
    if (
      callback?.type === "ArrowFunctionExpression" &&
      callback.params.length === 1 &&
      callback.params[0].type === "Identifier"
    ) {
      let body = callback.body;
      if (body.type === "BlockStatement" && body.body.length === 1) {
        body =
          body.body[0].type === "ReturnStatement" ? body.body[0].argument : body.body[0].expression;
      }
      const argument = body?.arguments?.[0];
      const param = callback.params[0].name;
      const payload =
        task.component === "MultiSelect"
          ? argument?.type === "Identifier" && argument.name === param
          : argument?.type === "MemberExpression" &&
            !argument.computed &&
            argument.property.name === "value" &&
            argument.object.type === "MemberExpression" &&
            !argument.object.computed &&
            ["target", "currentTarget"].includes(argument.object.property.name) &&
            argument.object.object.name === param;
      wired =
        body?.type === "CallExpression" &&
        body.callee.type === "Identifier" &&
        body.callee.name === state?.setter &&
        body.arguments.length === 1 &&
        payload &&
        !bindings.has(param);
    }
    if (!state || !wired)
      fail(
        "controlled-state",
        "value must reference local useState and onChange must update that same state with the native event value or adapter selection.",
      );
    const initial = state?.initial;
    for (const name of [
      "disabled",
      "readOnly",
      "isDisabled",
      "isMulti",
      "isSearchable",
      "multiple",
      "type",
    ]) {
      const supplied = attribute(element, name);
      const value = resolveValue(supplied);
      if (supplied && value?.type !== (name === "type" ? "StringLiteral" : "BooleanLiteral")) {
        fail("unsupported", `Nonliteral or incorrectly typed ${name} needs manual review.`);
      }
      if (["disabled", "readOnly", "isDisabled"].includes(name) && value?.value === true) {
        fail("task-contract", "The task requires an editable, enabled control.");
      }
    }
    if (
      task.component === "Input" &&
      (initial?.type !== "StringLiteral" ||
        initial.value !== "" ||
        !["text", "search", undefined].includes(resolveValue(attribute(element, "type"))?.value))
    ) {
      fail("task-contract", "Search must start with an empty string and use a text/search input.");
    }
    if (task.component === "Select") {
      const options = element.children.filter(
        (child) => child.type === "JSXElement" && child.openingElement.name.name === "option",
      );
      if (
        element.children.some(
          (child) =>
            child.type === "JSXExpressionContainer" &&
            child.expression.type !== "JSXEmptyExpression",
        ) ||
        options.some((option) => text(option) === undefined || !literal(attribute(option, "value")))
      ) {
        fail("unsupported", "Computed native options need manual review.");
      }
      if (
        initial?.type !== "StringLiteral" ||
        initial.value !== "open" ||
        resolveValue(attribute(element, "multiple"))?.value === true ||
        !["Open", "Closed"].every((label) =>
          options.some(
            (option) =>
              text(option) === label && attribute(option, "value")?.value === label.toLowerCase(),
          ),
        )
      ) {
        fail(
          "task-contract",
          "Native Select needs Open/open and Closed/closed options and initial value open.",
        );
      }
    }
    if (task.component === "MultiSelect") {
      const suppliedOptions = attribute(element, "options");
      const options = resolveValue(suppliedOptions);
      if (suppliedOptions && !literal(options))
        fail("unsupported", "Computed or unresolved options need manual review.");
      if (
        initial?.type !== "ArrayExpression" ||
        initial.elements.length !== 0 ||
        resolveValue(attribute(element, "isMulti"))?.value === false ||
        resolveValue(attribute(element, "isSearchable"))?.value === false ||
        options?.type !== "ArrayExpression" ||
        !["Engineering", "Design"].every((label) =>
          options.elements.some(
            (option) =>
              option?.type === "ObjectExpression" &&
              option.properties.some(
                (prop) => prop.key.name === "label" && prop.value.value === label,
              ) &&
              option.properties.some(
                (prop) => prop.key.name === "value" && prop.value.value === label.toLowerCase(),
              ),
          ),
        )
      ) {
        fail(
          "task-contract",
          "Searchable MultiSelect needs empty array state and Engineering/engineering and Design/design options, without disabling search or multiple selection.",
        );
      }
    }
  }
  return result(taskId, findings);
}

export function evaluateSubmission(submission) {
  if (
    !submission ||
    !["agent-chat", "fixture"].includes(submission.kind) ||
    !["documentationRevision", "model"].every(
      (key) => typeof submission[key] === "string" && submission[key].trim(),
    ) ||
    !Array.isArray(submission.samples) ||
    submission.samples.length === 0
  ) {
    throw new Error(
      "Submission needs kind (agent-chat or fixture), documentationRevision, model, and nonempty samples.",
    );
  }
  const ids = new Set();
  const results = submission.samples.map((sample) => {
    if (
      !sample ||
      !["id", "taskId", "candidate", "referenceText"].every(
        (key) => typeof sample[key] === "string",
      ) ||
      !sample.id.trim() ||
      ids.has(sample.id)
    )
      throw new Error(
        "Each sample needs a unique nonempty id, taskId, candidate, and referenceText strings.",
      );
    ids.add(sample.id);
    return { id: sample.id, ...evaluate(sample.taskId, sample.candidate) };
  });
  return {
    evaluatorVersion: 2,
    evidence:
      submission.kind === "fixture"
        ? "Deterministic fixture verification; not agent performance."
        : "User-supplied agent samples; provenance is not independently verified.",
    limitations:
      "Static subset checks only. No candidate execution, typechecking, DOM interaction, security guarantee, or causal documentation-performance claim.",
    submission,
    results,
  };
}

export function redactReport(report) {
  return {
    ...report,
    submission: {
      kind: report.submission.kind,
      documentationRevision: report.submission.documentationRevision,
      model: report.submission.model,
      samples: report.submission.samples.map((sample) => ({
        id: sample.id,
        taskId: sample.taskId,
        candidate: "[REDACTED]",
        referenceText: "[REDACTED]",
        ...(Object.hasOwn(sample, "rawAnswer") ? { rawAnswer: "[REDACTED]" } : {}),
      })),
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const includeRaw = args.includes("--include-raw");
    const inputs = args.filter((argument) => argument !== "--include-raw");
    if (
      inputs.length !== 1 ||
      args.length !== (includeRaw ? 2 : 1) ||
      (inputs[0].startsWith("--") && inputs[0] !== "--tasks") ||
      (inputs[0] === "--tasks" && includeRaw)
    ) {
      throw new Error(
        "Usage: node scripts/agent-usability.mjs <submission.json> [--include-raw] | --tasks",
      );
    }
    if (inputs[0] === "--tasks") {
      console.log(
        JSON.stringify(
          tasks.map(({ id, prompt }) => ({ id, prompt })),
          null,
          2,
        ),
      );
    } else {
      const report = evaluateSubmission(JSON.parse(readFileSync(inputs[0], "utf8")));
      console.log(JSON.stringify(includeRaw ? report : redactReport(report), null, 2));
      if (report.results.some((result) => !result.staticChecksPassed)) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
