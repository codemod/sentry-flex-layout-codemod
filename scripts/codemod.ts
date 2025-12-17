import type { Transform, SgNode, Edit } from "codemod:ast-grep";
import type TSX from "codemod:ast-grep/langs/tsx";
import { parse } from "codemod:ast-grep";
import path from "path";
import { addImport } from "@jssg/utils/javascript/imports";

interface FlexProps {
  justify?: string;
  align?: string;
  direction?: string;
  wrap?: string;
  gap?: string;
}

// Map CSS properties to Flex component props
const cssToFlexProps: Record<string, keyof FlexProps> = {
  "justify-content": "justify",
  "align-items": "align",
  "flex-direction": "direction",
  "flex-wrap": "wrap",
  gap: "gap",
};

// Map CSS values to simplified Flex prop values
const valueMappings: Record<string, Record<string, string>> = {
  justify: {
    "flex-start": "start",
    "flex-end": "end",
    center: "center",
    "space-between": "space-between",
    "space-around": "space-around",
    "space-evenly": "space-evenly",
  },
  align: {
    "flex-start": "start",
    "flex-end": "end",
    center: "center",
    stretch: "stretch",
    baseline: "baseline",
  },
  direction: {
    row: "row",
    column: "column",
    "row-reverse": "row-reverse",
    "column-reverse": "column-reverse",
  },
  wrap: {
    wrap: "wrap",
    nowrap: "nowrap",
    "wrap-reverse": "wrap-reverse",
  },
};

// All CSS properties that are flex-related (can be migrated to Flex component)
const flexRelatedProperties = new Set([
  "display",
  "justify-content",
  "align-items",
  "flex-direction",
  "flex-wrap",
  "gap",
  "row-gap",
  "column-gap",
  "align-content",
  "place-content",
  "place-items",
]);

function parseCssWithAstGrep(cssText: string): {
  flexProps: FlexProps;
  hasDisplayFlex: boolean;
  hasNonFlexStyles: boolean;
} {
  const flexProps: FlexProps = {};
  let hasDisplayFlex = false;
  let hasNonFlexStyles = false;

  const cssRoot = parse("css", cssText);
  const rootNode = cssRoot.root();

  const declarations = rootNode.findAll({
    rule: { kind: "declaration" },
  });

  for (const declaration of declarations) {
    const propertyNode = declaration.find({
      rule: { kind: "property_name" },
    });

    if (!propertyNode) continue;

    const propertyName = propertyNode.text().trim();

    const valueNodes = declaration.children().filter((child) => {
      const kind = child.kind();
      return (
        kind === "plain_value" ||
        kind === "integer_value" ||
        kind === "float_value" ||
        kind === "string_value" ||
        kind === "color_value"
      );
    });

    if (valueNodes.length === 0) continue;

    const valueText = valueNodes.map((v) => v.text().trim()).join(" ");

    // Check if this is a non-flex property
    if (!flexRelatedProperties.has(propertyName)) {
      hasNonFlexStyles = true;
      continue;
    }

    if (propertyName === "display" && valueText === "flex") {
      hasDisplayFlex = true;
      continue;
    }

    const flexPropKey = cssToFlexProps[propertyName];
    if (flexPropKey) {
      const mappedValue = valueMappings[flexPropKey]?.[valueText] || valueText;
      flexProps[flexPropKey] = mappedValue;
    }
  }

  return { flexProps, hasDisplayFlex, hasNonFlexStyles };
}

function generateFlexPropsString(props: FlexProps): string {
  const propStrings: string[] = [];

  for (const [key, value] of Object.entries(props)) {
    if (value) {
      propStrings.push(`${key}="${value}"`);
    }
  }

  return propStrings.length > 0 ? ` ${propStrings.join(" ")}` : "";
}

const transform: Transform<TSX> = async (root) => {
  const rootNode = root.root();
  const currentFile = path.resolve(root.filename());

  // Find styled("div") or styled.div calls with template literals
  const styledCalls = rootNode.findAll({
    rule: {
      pattern: {
        context: "styled('$TAG')`$$$`",
        strictness: "relaxed",
      },
    },
  });

  // Collect info about flex styled components
  const flexComponents: Map<
    string,
    { props: FlexProps; declNode: SgNode<TSX>; identifierNode: SgNode<TSX> }
  > = new Map();

  for (const styledCall of styledCalls) {
    const templateString = styledCall.find({
      rule: { kind: "template_string" },
    });

    if (!templateString) continue;

    const hasTemplateSubstitution = templateString.find({
      rule: { kind: "template_substitution" },
    });

    if (hasTemplateSubstitution) continue;

    const stringFragment = templateString.find({
      rule: { kind: "string_fragment" },
    });

    if (!stringFragment) continue;

    const cssText = stringFragment.text();
    const { flexProps, hasDisplayFlex, hasNonFlexStyles } =
      parseCssWithAstGrep(cssText);

    // Skip if not a flex container, has no flex props, or contains non-flex styles
    if (
      !hasDisplayFlex ||
      Object.keys(flexProps).length === 0 ||
      hasNonFlexStyles
    ) {
      continue;
    }

    const variableDeclarator = styledCall
      .ancestors()
      .find((node) => node.is("variable_declarator"));

    if (!variableDeclarator) continue;

    // Get the identifier node - we'll use this for .references()
    const identifier = variableDeclarator.find({
      rule: { kind: "identifier" },
    });

    if (!identifier) continue;

    const varName = identifier.text();

    const lexicalDecl = variableDeclarator
      .ancestors()
      .find(
        (node) =>
          node.is("lexical_declaration") || node.is("variable_declaration")
      );

    if (lexicalDecl) {
      flexComponents.set(varName, {
        props: flexProps,
        declNode: lexicalDecl,
        identifierNode: identifier,
      });
    }
  }

  if (flexComponents.size === 0) {
    return null;
  }

  const edits: Edit[] = [];
  const processedDeclarations = new Set<number>();
  const componentsWithJsxUsages = new Set<string>();

  // Use .references() to find all usages of each flex component
  for (const [varName, { props, identifierNode }] of flexComponents) {
    const propsString = generateFlexPropsString(props);

    // Get all references to this styled component using semantic analysis
    const references = identifierNode.references();

    for (const fileRef of references) {
      const isCurrentFile =
        fileRef.root.filename() === currentFile ||
        fileRef.root.filename() === root.filename();

      const fileEdits: Edit[] = [];

      for (const refNode of fileRef.nodes) {
        // Check if this reference is in a JSX context
        const jsxOpening = refNode
          .ancestors()
          .find((a) => a.is("jsx_opening_element"));

        const jsxClosing = refNode
          .ancestors()
          .find((a) => a.is("jsx_closing_element"));

        const jsxSelfClosing = refNode
          .ancestors()
          .find((a) => a.is("jsx_self_closing_element"));

        if (jsxOpening) {
          // Replace the opening element: <ComponentName> -> <Flex props>
          fileEdits.push(jsxOpening.replace(`<Flex${propsString}>`));
          componentsWithJsxUsages.add(varName);
        } else if (jsxClosing) {
          // Replace closing element: </ComponentName> -> </Flex>
          fileEdits.push(jsxClosing.replace("</Flex>"));
        } else if (jsxSelfClosing) {
          // Replace self-closing: <ComponentName /> -> <Flex props />
          fileEdits.push(jsxSelfClosing.replace(`<Flex${propsString} />`));
          componentsWithJsxUsages.add(varName);
        }
      }

      if (fileEdits.length > 0) {
        if (isCurrentFile) {
          edits.push(...fileEdits);
        } else {
          // Write changes to other files
          const newContent = fileRef.root.root().commitEdits(fileEdits);
          fileRef.root.write(newContent);
        }
      }
    }
  }

  // Add declaration removals for components with JSX usages
  for (const varName of componentsWithJsxUsages) {
    const { declNode } = flexComponents.get(varName)!;
    if (!processedDeclarations.has(declNode.id())) {
      edits.push(declNode.replace(""));
      processedDeclarations.add(declNode.id());
    }
  }

  if (edits.length === 0) {
    return null;
  }

  const importEdit = addImport(rootNode, {
    from: "@sentry/scraps/layout",
    type: "named",
    specifiers: [
      {
        name: "Flex",
      },
    ],
  });

  const newSource = rootNode.commitEdits(
    importEdit ? [...edits, importEdit] : edits
  );
  return newSource;
};

export default transform;
