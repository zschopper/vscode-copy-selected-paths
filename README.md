# Copy Selected Paths

Copy the names or paths of selected Explorer items to the clipboard with a chosen separator.

## Features

- Modes: **Name**, **Relative**, **Full path**
- Separators: **newline**, **space**, **comma**, or **custom**
- Multi-selection aware
- POSIX slash normalization option

## Usage

- Explorer context menu → **Copy Names / Copy Relative / Copy Full / Copy…**
- Or via Command Palette: **Copy… (pick mode & separator)**

## Settings

- `copySelectedPaths.defaultMode`: `name` | `relative` | `absolute`
- `copySelectedPaths.defaultSeparator`: `newline` | `space` | `comma` | `custom`
- `copySelectedPaths.customSeparator`: string
- `copySelectedPaths.usePosixSlashes`: boolean
