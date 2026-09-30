# AI model configuration — 2026-09-30

MSXLab uses the existing WaveSpeed OpenAI-compatible chat endpoint:
`https://llm.wavespeed.ai/v1`.

The installed configuration now matches LifeStory's production preset in
`supabase/functions/shared/llm-config.ts`:

1. `openai/gpt-6-luna`
2. `openai/gpt-5.6-luna`
3. `anthropic/claude-sonnet-5`
4. `minimax/minimax-m3`

Gemini 3.6 Flash belongs to LifeStory's experimental preset, not its production
chain. Sol and Astra are not part of this fallback chain either.

Models remain editable in Settings → AI. Configuration stays in the user's
local `ai.json`; credentials are never committed or copied from LifeStory.
Fresh installs still require the user's own connection and model selection.

As in LifeStory, HTTP 400/404/422/429 and server errors advance to the next
configured model. Authentication failures (401/403) stop immediately. No prompt,
endpoint or output-contract changes are required for this WaveSpeed setup.

Official model reference: https://developers.openai.com/api/docs/models/gpt-6-luna

Метки имеют отдельные поля `title` (короткий заголовок) и `description` (полное описание). Старое `comment` сохраняется для совместимости. При загрузке старого проекта тексты переносятся без потерь, перед изменением создаётся копия в `research/backups`. Общие комментарии с ролью `summary` объединяются с единственной PROC/AREA на том же адресе и в том же пространстве/слоте. Комментарии действий остаются отдельными. Ответ анализа содержит `title`, `analysis` и предложения с `title`/`description`; итог сохраняется в описании основной метки.

При сохранении и загрузке разметки на одном начальном адресе, в одном пространстве памяти и слоте остаётся одна запись. Приоритет типов: PROC → DATA/SCREEN/MUSIC → AREA → LABEL → COMMENT. Заголовки и описания объединяются; исходные записи сохраняются в `mergedAnnotations`. Комментарии не расширяют доказанные границы PROC или размер DATA. Для LABEL, COMMENT и AREA охватывающий диапазон сохраняется. Пересекающиеся диапазоны с разными началами допустимы. Новые предложения ИИ на уже размеченных адресах отбрасываются независимо от типа.
