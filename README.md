# vscode-lemon - Lemon Language Support for VS Code

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/Casaer-X/vscode-lemon)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![VS Code](https://img.shields.io/badge/vscode-%5E1.74.0-blue.svg)](https://code.visualstudio.com)

English | [简体中文](README.zh-CN.md)

> Official VS Code extension for the Lemon programming language.

Provides syntax highlighting, IntelliSense, real-time diagnostics, hover information, go-to-definition, document symbols, code snippets, and build commands for Lemon language development.

## Features

### Syntax Highlighting
- Full TextMate grammar support for `.lm` files
- Colorizes keywords, types, strings, comments, operators, annotations
- Distinguishes class names, function names, variables, fields

### IntelliSense (Code Completion)
- Keyword, type, and modifier completion
- Document-aware completion for classes, functions, variables
- Member completion on `.` and `->`
- Built-in function suggestions

### Real-time Diagnostics
- Syntax checking: unmatched braces, parentheses, brackets
- Semantic analysis: duplicate declarations, undefined identifiers
- Optional compiler integration for deeper analysis

### Code Navigation
- **Hover**: Type info and documentation
- **Go to Definition**: `F12` or `Ctrl+Click`
- **Document Symbols**: `Ctrl+Shift+O`

### Code Snippets
- `class` - Class declaration
- `main` - Main method entry point (any class name)
- `scall` - Static method call
- `icall` - Instance method call (this.method())
- `sclass` - Class with static method
- `if` / `ifelse` - Conditional statements
- `for` / `while` - Loops
- `trycatch` - Exception handling
- And more...

### Method Access Rules

Lemon follows Java-style method access conventions:

- **Static methods**: `ClassName.methodName(args)` — e.g., `Math.abs(-42)`
- **Instance methods**: `object.methodName(args)` — e.g., `obj.greet()`
- **Within a class**: `this.methodName(args)` for instance methods, `ClassName.methodName(args)` for static methods
- **Bare method calls are prohibited**: You must use `this.` or `ClassName.` prefix when calling methods within a class

### Commands
| Command | Shortcut | Description |
|---------|----------|-------------|
| Run Lemon Program | `Ctrl+Shift+R` | Compile and run current file |
| Compile Lemon Program | - | Compile to executable |
| Compile to Bytecode | - | Compile to `.lmb` |
| Build Lemon Project | - | Build entire project |
| Compile with Annotation | - | Auto-detect from source annotations |

## Installation

### From VSIX

1. Download `vscode-lemon-1.0.0.vsix` from [Releases](https://github.com/Casaer-X/vscode-lemon/releases)
2. VS Code → Extensions → `...` → Install from VSIX
3. Select the downloaded file

### From Source

```bash
git clone https://github.com/Casaer-X/vscode-lemon.git
cd vscode-lemon
npm install
npm run compile
```

Then copy the folder to your VS Code extensions directory.

## Requirements

- VS Code 1.74.0 or higher
- (Optional) `lemonc` compiler in PATH for compiler-integrated diagnostics

## Configuration

Open VS Code settings (`Ctrl+,`) and search for "Lemon":

| Setting | Default | Description |
|---------|---------|-------------|
| `lemon.languageServer.path` | `""` | Path to `lemonc` executable |
| `lemon.diagnostics.enable` | `true` | Enable diagnostics |
| `lemon.diagnostics.onChange` | `true` | Check on file change |
| `lemon.completion.enable` | `true` | Enable auto-completion |

## Compiler Integration

This extension works best with the [lemonc](https://github.com/Casaer-X/lemonc) compiler installed. The compiler provides:

- Deep semantic analysis
- Project-wide builds
- Annotation-based compilation

## License

MIT License - see [LICENSE](LICENSE) file for details.
