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
exports.runLemonProgram = runLemonProgram;
exports.compileLemonProgram = compileLemonProgram;
exports.compileToBytecode = compileToBytecode;
exports.buildLemonProject = buildLemonProject;
exports.compileWithAnnotation = compileWithAnnotation;
const vscode = __importStar(require("vscode"));
const cp = __importStar(require("child_process"));
const path = __importStar(require("path"));
async function runLemonProgram() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'lemon') {
        vscode.window.showErrorMessage('No Lemon file is currently open');
        return;
    }
    const filePath = editor.document.fileName;
    const config = vscode.workspace.getConfiguration('lemon');
    const lemoncPath = config.get('languageServer.path', '');
    const lemonc = lemoncPath || 'lemonc';
    // Save the file first
    await editor.document.save();
    const terminal = vscode.window.createTerminal('Lemon Run');
    terminal.show();
    // Compile and run (auto-detect target from annotations)
    const outputPath = filePath.replace(/\.lm$/, '.exe');
    terminal.sendText(`${quoteForShell(lemonc)} ${quoteForShell(filePath)} --target exe -o ${quoteForShell(outputPath)}`);
    terminal.sendText(quoteForShell(outputPath));
}
async function compileLemonProgram() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'lemon') {
        vscode.window.showErrorMessage('No Lemon file is currently open');
        return;
    }
    const filePath = editor.document.fileName;
    const config = vscode.workspace.getConfiguration('lemon');
    const lemoncPath = config.get('languageServer.path', '');
    const lemonc = lemoncPath || 'lemonc';
    // Save the file first
    await editor.document.save();
    vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Compiling Lemon program...',
        cancellable: false
    }, async (progress) => {
        return new Promise((resolve, reject) => {
            const outputPath = filePath.replace(/\.lm$/, '.exe');
            const process = cp.spawn(lemonc, [filePath, '--target', 'exe', '-o', outputPath], {
                windowsHide: true
            });
            let stderr = '';
            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage(`Compilation successful: ${path.basename(outputPath)}`);
                    resolve();
                }
                else {
                    vscode.window.showErrorMessage(`Compilation failed:\n${stderr}`);
                    reject(new Error(stderr));
                }
            });
        });
    });
}
async function compileToBytecode() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'lemon') {
        vscode.window.showErrorMessage('No Lemon file is currently open');
        return;
    }
    const filePath = editor.document.fileName;
    const config = vscode.workspace.getConfiguration('lemon');
    const lemoncPath = config.get('languageServer.path', '');
    const lemonc = lemoncPath || 'lemonc';
    // Save the file first
    await editor.document.save();
    vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Compiling to bytecode...',
        cancellable: false
    }, async (progress) => {
        return new Promise((resolve, reject) => {
            const outputPath = filePath.replace(/\.lm$/, '.lmb');
            const process = cp.spawn(lemonc, [filePath, '--target', 'bytecode', '-o', outputPath], {
                windowsHide: true
            });
            let stderr = '';
            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage(`Bytecode compilation successful: ${path.basename(outputPath)}`);
                    resolve();
                }
                else {
                    vscode.window.showErrorMessage(`Bytecode compilation failed:\n${stderr}`);
                    reject(new Error(stderr));
                }
            });
        });
    });
}
async function buildLemonProject() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage('No workspace folder is open');
        return;
    }
    const projectDir = workspaceFolders[0].uri.fsPath;
    const config = vscode.workspace.getConfiguration('lemon');
    const lemoncPath = config.get('languageServer.path', '');
    const lemonc = lemoncPath || 'lemonc';
    vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Building Lemon project...',
        cancellable: false
    }, async (progress) => {
        return new Promise((resolve, reject) => {
            const process = cp.spawn(lemonc, ['--build', projectDir], {
                windowsHide: true
            });
            let stdout = '';
            let stderr = '';
            process.stdout.on('data', (data) => {
                stdout += data.toString();
            });
            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage('Project build successful!');
                    // Show build output in output channel
                    const outputChannel = vscode.window.createOutputChannel('Lemon Build');
                    outputChannel.appendLine(stdout);
                    outputChannel.show();
                    resolve();
                }
                else {
                    vscode.window.showErrorMessage(`Project build failed:\n${stderr}`);
                    const outputChannel = vscode.window.createOutputChannel('Lemon Build');
                    outputChannel.appendLine(stderr);
                    outputChannel.show();
                    reject(new Error(stderr));
                }
            });
        });
    });
}
async function compileWithAnnotation() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'lemon') {
        vscode.window.showErrorMessage('No Lemon file is currently open');
        return;
    }
    const filePath = editor.document.fileName;
    const config = vscode.workspace.getConfiguration('lemon');
    const lemoncPath = config.get('languageServer.path', '');
    const lemonc = lemoncPath || 'lemonc';
    // Save the file first
    await editor.document.save();
    vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: 'Compiling with annotation auto-detect...',
        cancellable: false
    }, async (progress) => {
        return new Promise((resolve, reject) => {
            // 不指定 --target，让编译器自动从注解检测
            const process = cp.spawn(lemonc, [filePath], {
                windowsHide: true
            });
            let stderr = '';
            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage('Annotation-based compilation successful!');
                    resolve();
                }
                else {
                    vscode.window.showErrorMessage(`Compilation failed:\n${stderr}`);
                    reject(new Error(stderr));
                }
            });
        });
    });
}
function quoteForShell(value) {
    return `"${value.replace(/"/g, '\\"')}"`;
}
//# sourceMappingURL=commands.js.map