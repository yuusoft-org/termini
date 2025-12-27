# rettangoli-tui

TUI framework using YAHTML-style syntax, built on top of ansi-json.

## Status

Work in progress. See [docs/DESIGN.md](docs/DESIGN.md) for architecture.

## Concept

```yaml
# YAML input (same syntax as yahtml)
- rtgl-view d=v w=f h=f bgc=black:
    - rtgl-view w=f bgc=blue ph=2:
        - rtgl-text c=white bold: "My App"
    - rtgl-view flex=1 p=2:
        - rtgl-text: "Hello, World!"
```

Renders to a TUI layout via ansi-json.

## Dependencies

- `yaml` - YAML parser
- `ansi-json` - JSON to ANSI escape sequences
