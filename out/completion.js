"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.LemonCompletionProvider = void 0;
const vscode = __importStar(require("vscode"));
class LemonCompletionProvider {
    constructor() {
        this.keywords = this.createKeywordCompletions();
        this.types = this.createTypeCompletions();
        this.modifiers = this.createModifierCompletions();
        this.builtins = this.createBuiltinCompletions();
    }
    provideCompletionItems(document, position, token, context) {
        const lineText = document.lineAt(position).text;
        const textBeforeCursor = lineText.substring(0, position.character);
        const items = [];
        // Get context from the document
        const documentSymbols = this.extractDocumentSymbols(document);
        // Check if we're after a dot (member access)
        const memberAccessMatch = textBeforeCursor.match(/(\w+)\.$/);
        if (memberAccessMatch) {
            const objectName = memberAccessMatch[1];
            return this.getMemberCompletions(objectName, documentSymbols, document);
        }
        // Check if we're after -> (pointer member access)
        const arrowAccessMatch = textBeforeCursor.match(/(\w+)->$/);
        if (arrowAccessMatch) {
            const objectName = arrowAccessMatch[1];
            return this.getMemberCompletions(objectName, documentSymbols, document);
        }
        // Check if we're in a type position
        if (this.isTypePosition(textBeforeCursor)) {
            items.push(...this.types);
            items.push(...documentSymbols.classes.map(c => new vscode.CompletionItem(c, vscode.CompletionItemKind.Class)));
            items.push(...documentSymbols.interfaces.map(i => new vscode.CompletionItem(i, vscode.CompletionItemKind.Interface)));
            return items;
        }
        // Check if we're in a modifier position
        if (this.isModifierPosition(textBeforeCursor)) {
            items.push(...this.modifiers);
            return items;
        }
        // Default: provide all completions
        items.push(...this.keywords);
        items.push(...this.types);
        items.push(...this.modifiers);
        items.push(...this.builtins);
        // Add document-specific completions
        items.push(...documentSymbols.classes.map(c => {
            const item = new vscode.CompletionItem(c, vscode.CompletionItemKind.Class);
            item.detail = 'Class';
            return item;
        }));
        items.push(...documentSymbols.functions.map(f => {
            const item = new vscode.CompletionItem(f.name, vscode.CompletionItemKind.Function);
            item.detail = `Function: ${f.returnType}`;
            item.documentation = new vscode.MarkdownString(`Parameters: ${f.params.join(', ')}`);
            return item;
        }));
        items.push(...documentSymbols.variables.map(v => {
            const item = new vscode.CompletionItem(v.name, vscode.CompletionItemKind.Variable);
            item.detail = `Variable: ${v.type}`;
            return item;
        }));
        items.push(...documentSymbols.fields.map(f => {
            const item = new vscode.CompletionItem(f.name, vscode.CompletionItemKind.Field);
            item.detail = `Field: ${f.type}`;
            return item;
        }));
        return items;
    }
    getMemberCompletions(objectName, symbols, document) {
        const items = [];
        if (objectName === 'this') {
            const currentClassName = this.findCurrentClassName(document);
            if (currentClassName) {
                const classFields = this.findClassFields(currentClassName, document);
                const classMethods = this.findClassMethods(currentClassName, document);
                for (const field of classFields) {
                    const item = new vscode.CompletionItem(field.name, vscode.CompletionItemKind.Field);
                    item.detail = `Field: ${field.type}`;
                    items.push(item);
                }
                for (const method of classMethods) {
                    const item = new vscode.CompletionItem(method.name, vscode.CompletionItemKind.Method);
                    item.detail = `Method: ${method.returnType}`;
                    item.documentation = new vscode.MarkdownString(`Parameters: ${method.params.join(', ')}`);
                    items.push(item);
                }
            }
            return items;
        }
        const documentSymbols = this.extractDocumentSymbols(document);
        if (documentSymbols.classes.includes(objectName)) {
            const classMethods = this.findClassMethods(objectName, document);
            const classFields = this.findClassFields(objectName, document);
            for (const field of classFields) {
                const item = new vscode.CompletionItem(field.name, vscode.CompletionItemKind.Field);
                item.detail = `Static Field: ${field.type}`;
                items.push(item);
            }
            for (const method of classMethods) {
                const item = new vscode.CompletionItem(method.name, vscode.CompletionItemKind.Method);
                item.detail = `Method: ${method.returnType}`;
                item.documentation = new vscode.MarkdownString(`Parameters: ${method.params.join(', ')}`);
                items.push(item);
            }
            if (objectName === 'String') {
                const stringStaticMethods = [
                    { name: 'intToString', detail: 'Static Method: String', doc: 'Convert int to String' },
                ];
                for (const m of stringStaticMethods) {
                    const item = new vscode.CompletionItem(m.name, vscode.CompletionItemKind.Method);
                    item.detail = m.detail;
                    item.documentation = new vscode.MarkdownString(m.doc);
                    items.push(item);
                }
            }
            return items;
        }
        // Find the type of the object
        const varType = this.findVariableType(objectName, document);
        if (!varType)
            return items;
        // Find fields and methods of the class
        const classFields = this.findClassFields(varType, document);
        const classMethods = this.findClassMethods(varType, document);
        for (const field of classFields) {
            const item = new vscode.CompletionItem(field.name, vscode.CompletionItemKind.Field);
            item.detail = `Field: ${field.type}`;
            items.push(item);
        }
        for (const method of classMethods) {
            const item = new vscode.CompletionItem(method.name, vscode.CompletionItemKind.Method);
            item.detail = `Method: ${method.returnType}`;
            item.documentation = new vscode.MarkdownString(`Parameters: ${method.params.join(', ')}`);
            items.push(item);
        }
        // Add common String methods if the type is String
        if (varType === 'String') {
            const stringMethods = [
                { name: 'length', detail: 'Method: int', doc: 'Returns the length of the string' },
                { name: 'toUpperCase', detail: 'Method: String', doc: 'Converts to uppercase' },
                { name: 'toLowerCase', detail: 'Method: String', doc: 'Converts to lowercase' },
                { name: 'equals', detail: 'Method: bool', doc: 'Compares two strings' },
                { name: 'trim', detail: 'Method: String', doc: 'Removes whitespace' },
                { name: 'substring', detail: 'Method: String', doc: 'Extracts substring' },
                { name: 'indexOf', detail: 'Method: int', doc: 'Finds index of substring' },
                { name: 'replace', detail: 'Method: String', doc: 'Replaces substring' },
            ];
            for (const m of stringMethods) {
                const item = new vscode.CompletionItem(m.name, vscode.CompletionItemKind.Method);
                item.detail = m.detail;
                item.documentation = new vscode.MarkdownString(m.doc);
                items.push(item);
            }
        }
        return items;
    }
    isTypePosition(text) {
        const typePatterns = [
            /^\s*(?:public|private|static|virtual|override|abstract|final|extern)?\s*$/,
            /^\s*(?:public|private|static)?\s+$/,
            /:\s*$/,
            /new\s+$/,
            /extends\s+$/,
            /implements\s+$/,
            /instanceof\s+$/,
            /as\s+$/,
        ];
        return typePatterns.some(p => p.test(text));
    }
    isModifierPosition(text) {
        const modifierPatterns = [
            /^\s*$/,
            /^\s*(?:public|private|static|virtual|override|abstract|final|reflectable)\s+$/,
        ];
        return modifierPatterns.some(p => p.test(text));
    }
    findVariableType(name, document) {
        const text = document.getText();
        const regex = new RegExp(`(?:^|;)\\s*(?:[\\w\\[\\]<>]+)\\s+${name}\\s*(?:=|;|\\)`, 'm');
        const match = text.match(regex);
        if (match) {
            const line = match[0];
            const typeMatch = line.match(/(\w[\w\[\]<>]*)\s+\w+\s*[=;]/);
            if (typeMatch)
                return typeMatch[1];
        }
        return null;
    }
    findCurrentClassName(document) {
        const text = document.getText();
        const lines = text.split('\n');
        let lastClassName = null;
        let braceDepth = 0;
        let classStartDepth = -1;
        for (const line of lines) {
            const classMatch = line.match(/^\s*(?:public\s+)?class\s+(\w+)/);
            if (classMatch) {
                lastClassName = classMatch[1];
                classStartDepth = -1;
            }
            for (const char of line) {
                if (char === '{') {
                    braceDepth++;
                    if (classStartDepth === -1 && lastClassName) {
                        classStartDepth = braceDepth;
                    }
                }
                else if (char === '}') {
                    if (braceDepth === classStartDepth) {
                        lastClassName = null;
                        classStartDepth = -1;
                    }
                    braceDepth--;
                }
            }
        }
        return lastClassName;
    }
    findClassFields(className, document) {
        const fields = [];
        const text = document.getText();
        const classRegex = new RegExp(`class\\s+${className}\\s*\\{`, 'g');
        let match;
        while ((match = classRegex.exec(text)) !== null) {
            const startIdx = match.index;
            const endIdx = this.findMatchingBrace(text, startIdx + match[0].length - 1);
            if (endIdx > 0) {
                const classBody = text.substring(startIdx + match[0].length, endIdx);
                const fieldRegex = /(?:public|private|static|final)?\s*([\w\[\]<>]+)\s+(\w+)\s*;/g;
                let fieldMatch;
                while ((fieldMatch = fieldRegex.exec(classBody)) !== null) {
                    fields.push({ name: fieldMatch[2], type: fieldMatch[1] });
                }
            }
        }
        return fields;
    }
    findClassMethods(className, document) {
        const methods = [];
        const text = document.getText();
        const classRegex = new RegExp(`class\\s+${className}\\s*\\{`, 'g');
        let match;
        while ((match = classRegex.exec(text)) !== null) {
            const startIdx = match.index;
            const endIdx = this.findMatchingBrace(text, startIdx + match[0].length - 1);
            if (endIdx > 0) {
                const classBody = text.substring(startIdx + match[0].length, endIdx);
                const methodRegex = /(?:public|private|static|virtual|override|abstract|final)?\s*([\w\[\]<>]+)\s+(\w+)\s*\(([^)]*)\)/g;
                let methodMatch;
                while ((methodMatch = methodRegex.exec(classBody)) !== null) {
                    methods.push({
                        name: methodMatch[2],
                        returnType: methodMatch[1],
                        params: methodMatch[3].split(',').map(p => p.trim()).filter(p => p)
                    });
                }
            }
        }
        return methods;
    }
    findMatchingBrace(text, openBraceIndex) {
        let depth = 1;
        let inString = false;
        let stringChar = '';
        for (let i = openBraceIndex + 1; i < text.length; i++) {
            const char = text[i];
            const prevChar = i > 0 ? text[i - 1] : '';
            if (!inString && (char === '"' || char === "'")) {
                inString = true;
                stringChar = char;
            }
            else if (inString && char === stringChar && prevChar !== '\\') {
                inString = false;
            }
            else if (!inString) {
                if (char === '{')
                    depth++;
                else if (char === '}') {
                    depth--;
                    if (depth === 0)
                        return i;
                }
            }
        }
        return -1;
    }
    extractDocumentSymbols(document) {
        const symbols = {
            classes: [],
            interfaces: [],
            functions: [],
            variables: [],
            fields: []
        };
        const text = document.getText();
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();
            // Classes
            const classMatch = trimmed.match(/^\s*(?:public\s+)?class\s+(\w+)/);
            if (classMatch)
                symbols.classes.push(classMatch[1]);
            // Interfaces
            const interfaceMatch = trimmed.match(/^\s*interface\s+(\w+)/);
            if (interfaceMatch)
                symbols.interfaces.push(interfaceMatch[1]);
            // Functions
            const funcMatch = trimmed.match(/^\s*(?:public|private|static|virtual|override|abstract|final|extern)?\s*([\w\[\]<>]+)\s+(\w+)\s*\(([^)]*)\)/);
            if (funcMatch && !this.isKeyword(funcMatch[2])) {
                symbols.functions.push({
                    name: funcMatch[2],
                    returnType: funcMatch[1],
                    params: funcMatch[3].split(',').map(p => p.trim()).filter(p => p)
                });
            }
            // Variables
            const varMatch = trimmed.match(/^\s*([\w\[\]<>]+)\s+(\w+)\s*=/);
            if (varMatch && !this.isTypeKeyword(varMatch[1]) && !this.isKeyword(varMatch[2])) {
                symbols.variables.push({ name: varMatch[2], type: varMatch[1] });
            }
            // Fields
            const fieldMatch = trimmed.match(/^\s*(?:public|private|static|final)\s+([\w\[\]<>]+)\s+(\w+)\s*;/);
            if (fieldMatch) {
                symbols.fields.push({ name: fieldMatch[2], type: fieldMatch[1] });
            }
        }
        return symbols;
    }
    createKeywordCompletions() {
        const keywords = [
            'class', 'interface', 'extends', 'implements', 'abstract', 'virtual',
            'override', 'final', 'static', 'public', 'private', 'reflectable',
            'new', 'delete', 'null', 'true', 'false', 'if', 'else', 'for',
            'while', 'return', 'break', 'continue', 'try', 'catch', 'throw',
            'import', 'package', 'extern', 'sizeof', 'typeid', 'this', 'super',
            'instanceof', 'as', 'finally'
        ];
        return keywords.map(kw => {
            const item = new vscode.CompletionItem(kw, vscode.CompletionItemKind.Keyword);
            item.detail = 'Keyword';
            return item;
        });
    }
    createTypeCompletions() {
        const types = [
            'void', 'bool', 'byte', 'char', 'short', 'int', 'long',
            'float', 'double', 'String'
        ];
        return types.map(t => {
            const item = new vscode.CompletionItem(t, vscode.CompletionItemKind.TypeParameter);
            item.detail = 'Primitive Type';
            return item;
        });
    }
    createModifierCompletions() {
        const modifiers = [
            'public', 'private', 'static', 'virtual', 'override',
            'abstract', 'final', 'reflectable', 'extern'
        ];
        return modifiers.map(m => {
            const item = new vscode.CompletionItem(m, vscode.CompletionItemKind.Keyword);
            item.detail = 'Modifier';
            return item;
        });
    }
    createBuiltinCompletions() {
        const builtins = [
            { name: 'printf', detail: 'Function', doc: 'Print formatted output' },
            { name: 'scanf', detail: 'Function', doc: 'Read formatted input' },
            { name: 'malloc', detail: 'Function', doc: 'Allocate memory' },
            { name: 'free', detail: 'Function', doc: 'Free memory' },
            { name: 'exit', detail: 'Function', doc: 'Exit program with code' },
            { name: 'clock', detail: 'Function', doc: 'Get clock ticks' },
            { name: 'strlen', detail: 'Function', doc: 'Get string length' },
            { name: 'strcmp', detail: 'Function', doc: 'Compare strings' },
            { name: 'srand', detail: 'Function', doc: 'Set random seed' },
            { name: 'rand', detail: 'Function', doc: 'Generate random number' },
            { name: 'gc_alloc', detail: 'Function', doc: 'GC allocate' },
            { name: 'gc_mark', detail: 'Function', doc: 'GC mark' },
            { name: 'gc_sweep', detail: 'Function', doc: 'GC sweep' },
            { name: 'type_of', detail: 'Function', doc: 'Get type info' },
        ];
        return builtins.map(b => {
            const item = new vscode.CompletionItem(b.name, vscode.CompletionItemKind.Function);
            item.detail = b.detail;
            item.documentation = new vscode.MarkdownString(b.doc);
            return item;
        });
    }
    isKeyword(name) {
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
    isTypeKeyword(name) {
        const types = new Set([
            'void', 'bool', 'byte', 'char', 'short', 'int', 'long',
            'float', 'double', 'String'
        ]);
        return types.has(name);
    }
}
exports.LemonCompletionProvider = LemonCompletionProvider;
//# sourceMappingURL=completion.js.map