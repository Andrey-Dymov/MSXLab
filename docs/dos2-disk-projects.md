# DOS2 disk-copy projects

An opt-in `launch.dos2HardDisk: true` project uses the bundled WebMSX DOS2
(Nextor), DISK and RAM128 presets on MSX2. It leaves other projects unchanged.

- A: first FAT12 partition on the project-owned 16 MiB `data/target.dsk`.
- B: project-owned 720 KiB `data/tables.dsk` when `launch.dataDisk` is true.
- C: immutable DOS2 boot/build disk from `project.disk`. This remains bootable
  after A has been replaced by an optimized data-only copy.

Prepare `target.dsk` with an MBR partition at sector 1, length 1440 sectors.
DOS2 boot files and a DOS2 boot-sector template must be imported into the project
with the ordinary pinned launch resources; the ROM alone is insufficient.

Both mutable images persist successful emulator sector writes before returning
success to DOS. The destination is updated by bounded positional writes and
synced; B retains its existing atomic image-replacement path. An interrupted
copy can leave A incomplete; no transaction/journal is claimed. The baseline
fragmented test disk is stored separately from both images.

Changing this flag changes the launch fingerprint. DOS2 and DOS1 checkpoints
must not be interchanged. Existing Calc80 projects keep their original setup.
