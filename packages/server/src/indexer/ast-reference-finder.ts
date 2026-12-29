import { type Identifier, Node, Project, SyntaxKind } from "ts-morph";
import type {
  IReferenceFinder,
  ReferenceDraft,
} from "../interfaces/indexer/reference-finder.interface.js";

export class AstReferenceFinder implements IReferenceFinder {
  private readonly project = new Project({
    useInMemoryFileSystem: true,
    compilerOptions: { allowJs: true },
  });

  find(path: string, text: string, knownNames: ReadonlySet<string>): ReferenceDraft[] {
    const source = this.project.createSourceFile(path, text, { overwrite: true });
    try {
      return source
        .getDescendantsOfKind(SyntaxKind.Identifier)
        .filter((id) => knownNames.has(id.getText()) && !this.isDefinition(id))
        .map((id) => ({
          name: id.getText(),
          ...source.getLineAndColumnAtPos(id.getStart()),
          usage: this.usageOf(id),
          enclosingSymbol: this.enclosingSymbol(id),
        }));
    } finally {
      this.project.removeSourceFile(source);
    }
  }

  private isDefinition(id: Identifier): boolean {
    const parent = id.getParent();
    const isUse =
      Node.isPropertyAccessExpression(parent) ||
      Node.isShorthandPropertyAssignment(parent) ||
      Node.isImportSpecifier(parent) ||
      Node.isExportSpecifier(parent);
    return !isUse && Node.hasName(parent) && parent.getNameNode() === id;
  }

  private usageOf(id: Identifier): ReferenceDraft["usage"] {
    if (id.getFirstAncestorByKind(SyntaxKind.ImportDeclaration)) return "import";

    const parent = id.getParent();
    if (Node.isTypeReference(parent) || Node.isExpressionWithTypeArguments(parent)) return "type";

    const callee =
      Node.isPropertyAccessExpression(parent) && parent.getNameNode() === id ? parent : id;
    const caller = callee.getParent();
    const isCall = Node.isCallExpression(caller) || Node.isNewExpression(caller);
    return isCall && caller.getExpression() === callee ? "call" : "other";
  }

  private enclosingSymbol(id: Identifier): string | null {
    const statement = id.getAncestors().find((node) => Node.isSourceFile(node.getParent()));
    const owner = Node.isVariableStatement(statement)
      ? statement.getDeclarations().find((d) => d.containsRange(id.getStart(), id.getEnd()))
      : statement;
    if (!owner || (!Node.hasName(owner) && !Node.isNameable(owner))) return null;

    const method = id
      .getAncestors()
      .find((n) => Node.isMethodDeclaration(n) && n.getParent() === owner);
    const name = owner.getName() ?? null;
    return Node.isMethodDeclaration(method) ? `${name}.${method.getName()}` : name;
  }
}
