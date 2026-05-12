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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const diagnostics_1 = require("./diagnostics");
const completion_1 = require("./completion");
const definition_1 = require("./definition");
const hover_1 = require("./hover");
const symbols_1 = require("./symbols");
const commands_1 = require("./commands");
function activate(context) {
    const diagnosticCollection = vscode.languages.createDiagnosticCollection('lemon');
    const diagnosticsProvider = new diagnostics_1.LemonDiagnosticsProvider(diagnosticCollection);
    const completionProvider = new completion_1.LemonCompletionProvider();
    const definitionProvider = new definition_1.LemonDefinitionProvider();
    const hoverProvider = new hover_1.LemonHoverProvider();
    const symbolProvider = new symbols_1.LemonDocumentSymbolProvider();
    // Register diagnostics
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(event => {
        if (event.document.languageId === 'lemon') {
            const config = vscode.workspace.getConfiguration('lemon.diagnostics');
            if (config.get('onChange', true)) {
                diagnosticsProvider.updateDiagnostics(event.document);
            }
        }
    }));
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(document => {
        if (document.languageId === 'lemon') {
            diagnosticsProvider.updateDiagnostics(document);
        }
    }));
    context.subscriptions.push(vscode.workspace.onDidCloseTextDocument(document => {
        diagnosticCollection.delete(document.uri);
    }));
    // Register completion provider
    context.subscriptions.push(vscode.languages.registerCompletionItemProvider('lemon', completionProvider, '.', '->', ' '));
    // Register definition provider
    context.subscriptions.push(vscode.languages.registerDefinitionProvider('lemon', definitionProvider));
    // Register hover provider
    context.subscriptions.push(vscode.languages.registerHoverProvider('lemon', hoverProvider));
    // Register document symbol provider
    context.subscriptions.push(vscode.languages.registerDocumentSymbolProvider('lemon', symbolProvider));
    // Register commands
    context.subscriptions.push(vscode.commands.registerCommand('lemon.run', commands_1.runLemonProgram));
    context.subscriptions.push(vscode.commands.registerCommand('lemon.compile', commands_1.compileLemonProgram));
    context.subscriptions.push(vscode.commands.registerCommand('lemon.compileBytecode', commands_1.compileToBytecode));
    context.subscriptions.push(vscode.commands.registerCommand('lemon.buildProject', commands_1.buildLemonProject));
    context.subscriptions.push(vscode.commands.registerCommand('lemon.compileWithAnnotation', commands_1.compileWithAnnotation));
    // Initial diagnostics for open documents
    vscode.workspace.textDocuments.forEach(doc => {
        if (doc.languageId === 'lemon') {
            diagnosticsProvider.updateDiagnostics(doc);
        }
    });
    console.log('Lemon language extension activated');
}
function deactivate() {
    console.log('Lemon language extension deactivated');
}
//# sourceMappingURL=extension.js.map