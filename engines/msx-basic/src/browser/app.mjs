import { runBasic } from '../basic.mjs';

const program = document.querySelector('#program');
const screen = document.querySelector('#screen');
const file = document.querySelector('#file');

document.querySelector('#run').addEventListener('click', () => {
  try {
    screen.textContent = `${runBasic(program.value)}\nOk`;
  } catch (error) {
    screen.textContent = error.message;
  }
});

file.addEventListener('change', async () => {
  if (!file.files.length) return;
  try {
    program.value = await file.files[0].text();
  } catch (error) {
    screen.textContent = `Не удалось открыть файл: ${error.message}`;
  }
});
