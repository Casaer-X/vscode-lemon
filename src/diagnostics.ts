import * as vscode from 'vscode';
import * as cp from 'child_process';
import * as path from 'path';

export class LemonDiagnosticsProvider {
    private diagnosticCollection: vscode.DiagnosticCollection;

    constructor(diagnosticCollection: vscode.DiagnosticCollection) {
        this.diagnosticCollection = diagnosticCollection;
    }

    public updateDiagnostics(document: vscode.TextDocument): void {
        if (document.languageId !== 'lemon') {
            return;
        }

        const config = vscode.workspace.getConfiguration('lemon.diagnostics');
        if (!config.get('enable', true)) {
            this.diagnosticCollection.delete(document.uri);
            return;
        }

        const diagnostics: vscode.Diagnostic[] = [];
        const text = document.getText();
        const lines = text.split('\n');

        // Built-in syntax checking (fast, no external dependency)
        diagnostics.push(...this.checkSyntax(document, lines));
        diagnostics.push(...this.checkSemantics(document, lines));

        // Try to use lemonc compiler for deeper analysis
        this.runCompilerDiagnostics(document, diagnostics);
    }

    private checkSyntax(document: vscode.TextDocument, lines: string[]): vscode.Diagnostic[] {
        const diagnostics: vscode.Diagnostic[] = [];
        const braceStack: { line: number; char: number }[] = [];
        const parenStack: { line: number; char: number }[] = [];
        const bracketStack: { line: number; char: number }[] = [];
        let inBlockComment = false;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            let inString = false;
            let stringChar = '';

            for (let j = 0; j < line.length; j++) {
                const char = line[j];
                const prevChar = j > 0 ? line[j - 1] : '';

                // Handle block comments
                if (!inString && char === '*' && prevChar === '/') {
                    inBlockComment = true;
                    continue;
                }
                if (inBlockComment && char === '/' && prevChar === '*') {
                    inBlockComment = false;
                    continue;
                }
                if (inBlockComment) continue;

                // Handle strings
                if (!inString && (char === '"' || char === "'")) {
                    inString = true;
                    stringChar = char;
                    continue;
                }
                if (inString && char === stringChar && prevChar !== '\\') {
                    inString = false;
                    continue;
                }
                if (inString) continue;

                // Handle line comments
                if (char === '/' && prevChar === '/') break;

                // Check braces
                if (char === '{') {
                    braceStack.push({ line: i, char: j });
                } else if (char === '}') {
                    if (braceStack.length === 0) {
                        diagnostics.push(this.createDiagnostic(
                            document, i, j, i, j + 1,
                            'Unexpected closing brace',
                            vscode.DiagnosticSeverity.Error
                        ));
                    } else {
                        braceStack.pop();
                    }
                }

                // Check parentheses
                if (char === '(') {
                    parenStack.push({ line: i, char: j });
                } else if (char === ')') {
                    if (parenStack.length === 0) {
                        diagnostics.push(this.createDiagnostic(
                            document, i, j, i, j + 1,
                            'Unexpected closing parenthesis',
                            vscode.DiagnosticSeverity.Error
                        ));
                    } else {
                        parenStack.pop();
                    }
                }

                // Check brackets
                if (char === '[') {
                    bracketStack.push({ line: i, char: j });
                } else if (char === ']') {
                    if (bracketStack.length === 0) {
                        diagnostics.push(this.createDiagnostic(
                            document, i, j, i, j + 1,
                            'Unexpected closing bracket',
                            vscode.DiagnosticSeverity.Error
                        ));
                    } else {
                        bracketStack.pop();
                    }
                }
            }

            // Check for unterminated strings
            if (inString) {
                diagnostics.push(this.createDiagnostic(
                    document, i, 0, i, line.length,
                    'Unterminated string literal',
                    vscode.DiagnosticSeverity.Error
                ));
            }
        }

        // Report unclosed braces
        for (const pos of braceStack) {
            diagnostics.push(this.createDiagnostic(
                document, pos.line, pos.char, pos.line, pos.char + 1,
                'Unclosed opening brace',
                vscode.DiagnosticSeverity.Error
            ));
        }

        // Report unclosed parentheses
        for (const pos of parenStack) {
            diagnostics.push(this.createDiagnostic(
                document, pos.line, pos.char, pos.line, pos.char + 1,
                'Unclosed opening parenthesis',
                vscode.DiagnosticSeverity.Error
            ));
        }

        // Report unclosed brackets
        for (const pos of bracketStack) {
            diagnostics.push(this.createDiagnostic(
                document, pos.line, pos.char, pos.line, pos.char + 1,
                'Unclosed opening bracket',
                vscode.DiagnosticSeverity.Error
            ));
        }

        return diagnostics;
    }

    private checkSemantics(document: vscode.TextDocument, lines: string[]): vscode.Diagnostic[] {
        const diagnostics: vscode.Diagnostic[] = [];
        const declaredClasses = new Set<string>();
        const declaredFunctions = new Map<string, number>();
        const declaredVariables = new Map<string, number>();
        const declaredFields = new Set<string>();
        const currentClassMethods = new Set<string>();
        let currentClass: string | null = null;
        let braceDepth = 0;
        let classBraceDepth = -1;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            // Skip comments and empty lines
            if (trimmed.startsWith('//') || trimmed === '') continue;

            // Track brace depth
            for (const char of line) {
                if (char === '{') braceDepth++;
                if (char === '}') {
                    braceDepth--;
                    if (braceDepth === classBraceDepth) {
                        currentClass = null;
                        classBraceDepth = -1;
                        declaredFields.clear();
                        currentClassMethods.clear();
                    }
                }
            }

            // Check for class declarations
            const classMatch = trimmed.match(/^\s*(?:public\s+)?class\s+(\w+)/);
            if (classMatch) {
                const className = classMatch[1];
                if (declaredClasses.has(className)) {
                    const idx = line.indexOf(className);
                    diagnostics.push(this.createDiagnostic(
                        document, i, idx, i, idx + className.length,
                        `Class '${className}' is already declared`,
                        vscode.DiagnosticSeverity.Error
                    ));
                }
                declaredClasses.add(className);
                currentClass = className;
                classBraceDepth = braceDepth;
            }

            // Check for interface declarations
            const interfaceMatch = trimmed.match(/^\s*interface\s+(\w+)/);
            if (interfaceMatch) {
                declaredClasses.add(interfaceMatch[1]);
            }

            // Check for function/method declarations
            const funcMatch = trimmed.match(/^\s*(?:public|private|static|virtual|override|abstract|final|extern)?\s*([\w\[\]<>]+)\s+(\w+)\s*\(/);
            if (funcMatch && !this.isKeyword(funcMatch[2])) {
                const funcName = funcMatch[2];
                if (declaredFunctions.has(funcName) && !this.isOverloadAllowed(funcName)) {
                    const idx = line.indexOf(funcName);
                    diagnostics.push(this.createDiagnostic(
                        document, i, idx, i, idx + funcName.length,
                        `Function '${funcName}' is already declared`,
                        vscode.DiagnosticSeverity.Error
                    ));
                }
                declaredFunctions.set(funcName, i);
                if (currentClass && braceDepth > classBraceDepth) {
                    currentClassMethods.add(funcName);
                }
            }

            // Check for field declarations
            if (currentClass && braceDepth > classBraceDepth) {
                const fieldMatch = trimmed.match(/^\s*(?:public|private|static|final)\s+([\w\[\]<>]+)\s+(\w+)\s*;/);
                if (fieldMatch) {
                    const fieldName = fieldMatch[2];
                    if (declaredFields.has(fieldName)) {
                        const idx = line.indexOf(fieldName);
                        diagnostics.push(this.createDiagnostic(
                            document, i, idx, i, idx + fieldName.length,
                            `Field '${fieldName}' is already declared in class '${currentClass}'`,
                            vscode.DiagnosticSeverity.Error
                        ));
                    }
                    declaredFields.add(fieldName);
                }
            }

            // Check for variable declarations
            const varMatch = trimmed.match(/^\s*([\w\[\]<>]+)\s+(\w+)\s*=/);
            if (varMatch && !this.isTypeKeyword(varMatch[1]) && !this.isKeyword(varMatch[2])) {
                const varName = varMatch[2];
                if (declaredVariables.has(varName) && declaredVariables.get(varName) === i) {
                    // Same line, skip
                } else if (declaredVariables.has(varName)) {
                    const idx = line.indexOf(varName);
                    diagnostics.push(this.createDiagnostic(
                        document, i, idx, i, idx + varName.length,
                        `Variable '${varName}' is already declared`,
                        vscode.DiagnosticSeverity.Warning
                    ));
                }
                declaredVariables.set(varName, i);
            }

            // Check for undefined variable usage (basic)
            const undefinedVarMatch = trimmed.match(/\b([a-z_]\w*)\b/g);
            if (undefinedVarMatch) {
                for (const varName of undefinedVarMatch) {
                    if (this.isKeyword(varName) || this.isBuiltin(varName)) continue;
                    if (!declaredVariables.has(varName) && 
                        !declaredFunctions.has(varName) && 
                        !declaredClasses.has(varName) &&
                        !declaredFields.has(varName) &&
                        !varName.match(/^[0-9]/)) {
                        // Only warn for potential undefined variables in expressions
                        if (trimmed.includes(varName + '.') || trimmed.includes(varName + '(')) {
                            const idx = line.indexOf(varName);
                            if (idx >= 0) {
                                diagnostics.push(this.createDiagnostic(
                                    document, i, idx, i, idx + varName.length,
                                    `Undefined identifier '${varName}'`,
                                    vscode.DiagnosticSeverity.Warning
                                ));
                            }
                        }
                    }
                }
            }

            // Check for bare method calls (must use this.method() or ClassName.method())
            if (currentClass && braceDepth > classBraceDepth) {
                const bareCallMatches = trimmed.match(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g);
                if (bareCallMatches) {
                    for (const match of bareCallMatches) {
                        const methodNameMatch = match.match(/^([a-zA-Z_][a-zA-Z0-9_]*)/);
                        if (!methodNameMatch) continue;
                        const methodName = methodNameMatch[1];
                        if (!this.isKeyword(methodName) && !this.isBuiltin(methodName) && !this.isTypeKeyword(methodName)) {
                            if (declaredFunctions.has(methodName) && !declaredVariables.has(methodName) && currentClassMethods.has(methodName)) {
                                const idx = line.indexOf(methodName);
                                if (idx >= 0) {
                                    diagnostics.push(this.createDiagnostic(
                                        document, i, idx, i, idx + methodName.length,
                                        `Method '${methodName}' must be called as 'this.${methodName}()' or '${currentClass}.${methodName}()'`,
                                        vscode.DiagnosticSeverity.Error
                                    ));
                                }
                            }
                        }
                    }
                }
            }
        }

        return diagnostics;
    }

    private runCompilerDiagnostics(document: vscode.TextDocument, diagnostics: vscode.Diagnostic[]): void {
        const config = vscode.workspace.getConfiguration('lemon');
        const lemoncPath = config.get<string>('languageServer.path', '');
        const lemonc = lemoncPath || 'lemonc';

        // Try to run lemonc for deeper analysis
        try {
            const result = cp.spawnSync(lemonc, [document.fileName, '--parse-only'], {
                encoding: 'utf-8',
                timeout: 5000,
                windowsHide: true
            });

            if (result.stderr) {
                const lines = result.stderr.split('\n');
                for (const line of lines) {
                    const match = line.match(/Error.*line\s+(\d+),\s*col\s+(\d+):\s*(.+)/);
                    if (match) {
                        const lineNum = parseInt(match[1]) - 1;
                        const colNum = parseInt(match[2]) - 1;
                        const message = match[3];
                        diagnostics.push(this.createDiagnostic(
                            document, lineNum, colNum, lineNum, colNum + 1,
                            message,
                            vscode.DiagnosticSeverity.Error
                        ));
                    }
                }
            }
        } catch (error) {
            // lemonc not available, use built-in diagnostics only
        }

        this.diagnosticCollection.set(document.uri, diagnostics);
    }

    private createDiagnostic(
        document: vscode.TextDocument,
        startLine: number,
        startChar: number,
        endLine: number,
        endChar: number,
        message: string,
        severity: vscode.DiagnosticSeverity
    ): vscode.Diagnostic {
        const range = new vscode.Range(
            new vscode.Position(startLine, startChar),
            new vscode.Position(endLine, endChar)
        );
        const diagnostic = new vscode.Diagnostic(range, message, severity);
        diagnostic.source = 'lemon';
        return diagnostic;
    }

    private isKeyword(name: string): boolean {
        const keywords = new Set([
            'class', 'interface', 'extends', 'implements', 'abstract', 'virtual',
            'override', 'final', 'static', 'public', 'private', 'reflectable',
            'new', 'delete', 'null', 'true', 'false', 'if', 'else', 'for',
            'while', 'return', 'break', 'continue', 'try', 'catch', 'throw',
            'import', 'package', 'extern', 'sizeof', 'typeid', 'this', 'super',
            'instanceof', 'as', 'finally', 'void', 'bool', 'byte', 'char',
            'short', 'int', 'long', 'float', 'double'
        ]);
        return keywords.has(name);
    }

    private isTypeKeyword(name: string): boolean {
        const types = new Set([
            'void', 'bool', 'byte', 'char', 'short', 'int', 'long',
            'float', 'double', 'String'
        ]);
        return types.has(name);
    }

    private isBuiltin(name: string): boolean {
        const builtins = new Set([
            'printf', 'scanf', 'malloc', 'free', 'gc_alloc',
            'gc_mark', 'gc_sweep', 'type_of', 'sizeof',
            'exit', 'clock', 'strlen', 'strcmp', 'srand', 'rand',
            'String', 'Array', 'Map'
        ]);
        return builtins.has(name);
    }

    private isOverloadAllowed(name: string): boolean {
        return false; // Lemon does not support overloading in the basic check
    }
}
