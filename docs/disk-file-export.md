# Export mounted disk files

The Screen panel has “Files A → Downloads” and “Files B → Downloads”. Each
exports the currently inserted disk from the running WebMSX session, not the
original project image. The snapshot is copied synchronously without resetting
or changing the machine or disk. Export works while paused or running; finish
filesystem writes first if the filesystem is currently inconsistent.

Files and subdirectories are written into a new `MSX-Disk-A-*` or
`MSX-Disk-B-*` folder under the OS Downloads directory, then opened in Finder.
Existing folders are never reused. Empty files and binary bytes are preserved.
FAT12/FAT16 short names are used (long-name entries are ignored); filesystem
attributes and timestamps are not applied to host files. Corrupt chains, shared
clusters, mismatched FAT copies, duplicate/unsafe names and unsupported media
are rejected before creating the export folder. Failed writes clean up only
the newly created folder.

Ordinary launches map A/B to floppy slots 0/1. The laboratory DOS2 hard-disk
configuration maps A to the hard disk (slot 2, one FAT primary partition) and B
to floppy slot 0. Multiple FAT partitions are rejected instead of guessing.

Automation: `exportDiskFiles {drive: "A" | "B"}` returns the destination path,
file count and directory count. It performs the same export and opens the folder.

Validation: `node tests/disk-export.cjs` covers FAT12/FAT16, nested and empty
files, corruption, path safety, partition bounds, unique destinations and
current-disk selection. `npm run build` checks the UI integration.
