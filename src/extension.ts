import * as vscode from 'vscode';
import * as path from 'path';
import { LemonDiagnosticsProvider } from './diagnostics';
import { LemonCompletionProvider } from './completion';
import { LemonDefinitionProvider } from './definition';
import { LemonHoverProvider } from './hover';
import { LemonDocumentSymbolProvider } from './symbols';
import { runLemonProgram, compileLemonProgram, compileToBytecode, buildLemonProject, compileWithAnnotation } from './commands';

export function activate(context: vscode.ExtensionContext) {
    const diagnosticCollection = vscode.languages.createDiagnosticCollection('lemon');
    const diagnosticsProvider = new LemonDiagnosticsProvider(diagnosticCollection);
    const completionProvider = new LemonCompletionProvider();
    const definitionProvider = new LemonDefinitionProvider();
    const hoverProvider = new LemonHoverProvider();
    const symbolProvider = new LemonDocumentSymbolProvider();

    // Register diagnostics
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument(event => {
            if (event.document.languageId === 'lemon') {
                const config = vscode.workspace.getConfiguration('lemon.diagnostics');
                if (config.get('onChange', true)) {
                    diagnosticsProvider.updateDiagnostics(event.document);
                }
            }
        })
    );

    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument(document => {
            if (document.languageId === 'lemon') {
                diagnosticsProvider.updateDiagnostics(document);
            }
        })
    );

    context.subscriptions.push(
        vscode.workspace.onDidCloseTextDocument(document => {
            diagnosticCollection.delete(document.uri);
        })
    );

    // Register completion provider
    context.subscriptions.push(
        vscode.languages.registerCompletionItemProvider(
            'lemon',
            completionProvider,
            '.', '->', ' '
        )
    );

    // Register definition provider
    context.subscriptions.push(
        vscode.languages.registerDefinitionProvider('lemon', definitionProvider)
    );

    // Register hover provider
    context.subscriptions.push(
        vscode.languages.registerHoverProvider('lemon', hoverProvider)
    );

    // Register document symbol provider
    context.subscriptions.push(
        vscode.languages.registerDocumentSymbolProvider('lemon', symbolProvider)
    );

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('lemon.run', runLemonProgram)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('lemon.compile', compileLemonProgram)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('lemon.compileBytecode', compileToBytecode)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('lemon.buildProject', buildLemonProject)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('lemon.compileWithAnnotation', compileWithAnnotation)
    );

    // Initial diagnostics for open documents
    vscode.workspace.textDocuments.forEach(doc => {
        if (doc.languageId === 'lemon') {
            diagnosticsProvider.updateDiagnostics(doc);
        }
    });

    console.log('Lemon language extension activated');
}

export function deactivate() {
    console.log('Lemon language extension deactivated');
}
