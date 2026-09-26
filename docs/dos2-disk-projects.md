# DOS2 disk-copy projects

An opt-in `launch.dos2HardDisk: true` project uses the bundled WebMSX DOS2
(Nextor), DISK and RAM128 presets on MSX2. It leaves other projects unchanged.

- A: first FAT12 partition on the project-owned 16 MiB `data/target.dsk`.
- B: project-owned 720 KiB `data/tables.dsk` when `launch.dataDisk` is true.

At project launch the previous A partition is archived as a standalone 720 KiB
image in `data/results/A-<timestamp>-<uuid>.dsk` if it differs from the boot
image. Only after successful archive publication is A reset to the immutable
DOS2 boot/build disk. Thus repeated experiments remain bootable without losing
the preceding result; incomplete/cancelled targets are archived too. Nextor
2.01 in the bundled ROM does not reliably boot our DOS system from C.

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
