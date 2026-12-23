import { runRomBasic, validatePalRom } from './rom-runtime.mjs';

const program = document.querySelector('#program');
const screen = document.querySelector('#screen');
const file = document.querySelector('#file');
const romFile = document.querySelector('#rom');
const romStatus = document.querySelector('#rom-status');
let rom;

romFile.addEventListener('change', async () => {
  rom = undefined;
  try {
    if (!romFile.files.length) { romStatus.textContent = 'ROM не выбран'; return; }
    const selected = new Uint8Array(await romFile.files[0].arrayBuffer());
    await validatePalRom(selected);
    rom = selected;
    romStatus.textContent = 'ROM MSX1 PAL проверен';
  } catch (error) { romStatus.textContent = error.message; }
});

document.querySelector('#run').addEventListener('click', async () => {
  try {
    if (!rom) throw new Error('Сначала выберите локальный ROM MSX1 PAL.');
    screen.textContent = await runRomBasic(program.value, rom);
  } catch (error) {
    screen.textContent = `Не удалось выполнить: ${error.message}`;
  }
});

file.addEventListener('change', async () => {
  if (!file.files.length) return;
  try { program.value = await file.files[0].text(); }
  catch (error) { screen.textContent = `Не удалось открыть файл: ${error.message}`; }
});
