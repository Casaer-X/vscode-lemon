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
exports.LemonDefinitionProvider = void 0;
const vscode = __importStar(require("vscode"));
class LemonDefinitionProvider {
    provideDefinition(document, position, token) {
        const wordRange = document.getWordRangeAtPosition(position);
        if (!wordRange)
            return undefined;
        const word = document.getText(wordRange);
        const text = document.getText();
        const lines = text.split('\n');
        // Search for definition of the word
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();
            // Skip comments
            if (trimmed.startsWith('//'))
                continue;
            // Check class definition
            const classMatch = line.match(new RegExp(`\\bclass\\s+${word}\\b`));
            if (classMatch) {
                const col = line.indexOf(word);
                return new vscode.Location(document.uri, new vscode.Range(i, col, i, col + word.length));
            }
            // Check interface definition
            const interfaceMatch = line.match(new RegExp(`\\binterface\\s+${word}\\b`));
            if (interfaceMatch) {
                const col = line.indexOf(word);
                return new vscode.Location(document.uri, new vscode.Range(i, col, i, col + word.length));
            }
            // Check function/method definition
            const funcMatch = line.match(new RegExp(`\\b(?:public|private|static|virtual|override|abstract|final|extern)?\\s*(?:[\\w\\[\\]<>]+)\\s+${word}\\s*\\(`));
            if (funcMatch) {
                const col = line.indexOf(word);
                return new vscode.Location(document.uri, new vscode.Range(i, col, i, col + word.length));
            }
            // Check variable/field definition
            const varMatch = line.match(new RegExp(`\\b(?:public|private|static|final)?\\s*(?:[\\w\\[\\]<>]+)\\s+${word}\\s*(?:=|;)`));
            if (varMatch) {
                const col = line.indexOf(word);
                return new vscode.Location(document.uri, new vscode.Range(i, col, i, col + word.length));
            }
        }
        return undefined;
    }
}
exports.LemonDefinitionProvider = LemonDefinitionProvider;
//# sourceMappingURL=definition.js.map