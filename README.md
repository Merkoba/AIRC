<img src="https://i.imgur.com/H9yo8Jt.jpg" width="420">

# airc

A [Node.js](https://nodejs.org/) IRC bot runner that connects one or more customizable AI personas to IRC channels.

Supports **OpenAI**, **Google Gemini**, **OpenRouter**, and local GGUF models via [`node-llama-cpp`](https://github.com/withcatai/node-llama-cpp), with [rules](#rules), [commands](#commands), [permissions](#permissions), [autorespond](#autorespond), [talk/think modes](#talk), [anti-spam](#anti-spam), and [image generation](#image-generation).

Each bot runs from its own JSON config file, making it easy to run multiple bots with distinct personalities, models, and permissions in the same channels.

*Some good ideas provided by `spynxic`.*

---

## Index

1. [Installation](#installation)
2. [Configuration](#configuration)
3. [Credentials](#credentials)
4. [Usage](#usage)
5. [Rules](#rules)
6. [Commands](#commands)
7. [Permissions](#permissions)
8. [Users & Admins](#users--admins)
9. [Managing Bots](#managing-bots)
10. [MultiProcess](#multiprocess)
11. [Markdown & Lists](#markdown--lists)
12. [Autorespond](#autorespond)
13. [Talk](#talk)
14. [Think](#think)
15. [Anti-Spam](#anti-spam)
16. [Image Generation](#image-generation)

---

## Installation

### Requirements

- [Node.js](https://nodejs.org/) (v20.19+, v22.13+, or v24+) — or [Nix](https://nixos.org/) with flakes enabled
- [Git](https://git-scm.com/)
- An API key for [OpenAI](https://platform.openai.com/), [Google AI Studio](https://aistudio.google.com/apikey), or [OpenRouter](https://openrouter.ai/) — or a local `.gguf` model file

> If you are running bots on a server, consider using a dedicated non-root system user (for example `botdude`).

### Setup

1. Clone the repository and enter it:
   ```bash
   git clone --depth 1 https://github.com/madprops/airc
   cd airc
   ```
2. *(Optional, Nix)* Enter the development shell (provides `node`, `npm`, `yarn`, and `git`):
   ```bash
   nix develop
   ```
3. Install dependencies:
   ```bash
   npm install
   # or: yarn install
   ```
   If you don't need local models via `node-llama-cpp`, skip optional dependencies for a faster install:
   ```bash
   npm install --omit=optional
   # or: yarn install --ignore-optional
   ```
4. Create your first bot config inside `configs/` (see [Configuration](#configuration)).
5. Export your API key(s) in the environment (see [Credentials](#credentials)).
6. Start the bot and check that it connects:
   ```bash
   node bot.js mybot
   ```
7. Verify the bot can read and write its config file by changing a setting from IRC (e.g. `mybot, !avatar 😎`) and checking that `configs/mybot.json` was updated.

---

## Configuration

You can run many bots from a single installation by creating JSON files inside `configs/` that override the defaults in [config.json](config.json). Do not edit `config.json` directly — use it as a reference for default values.

Example `configs/skeletor.json`:

```json
{
  "server": "irc.libera.chat",
  "nickname": "Skeletor",
  "avatar": "💀",
  "channels": [
    "#eternia"
  ],
  "admins": [
    "Marshall"
  ],
  "model": "gpt-4o-mini"
}
```

Override only the options you need, and remember to add your IRC nickname to `admins`. Then start the bot with:

```bash
node bot.js skeletor
```

Each JSON file in `configs/` represents one bot and runs in its own process. When you change settings via IRC commands, the bot's file in `configs/` is updated automatically.

### Config Reference

#### IRC Connection

| Option | Description |
| --- | --- |
| `server` | IRC server hostname (e.g. `irc.libera.chat`). |
| `port` | IRC server port (default `6667`, or `6697` for SSL). |
| `ssl` | Connect using TLS/SSL (`true` or `false`). |
| `channels` | Array of channels to join. Passwords can be included: `"#mychannel channelpass"`. |
| `nickname` | Bot's IRC nickname. Check availability with `/whois nickname` and `/msg NickServ info nickname`. |
| `username` | Internal IRC username displayed in join/quit events. |

#### AI & Context

| Option | Description |
| --- | --- |
| `model` | Model identifier or local path. Provider is chosen automatically:<br>• **OpenAI**: `gpt-*`, `o1*`/`o3*`/`o4*`, `chatgpt-*`, or `openai:<model>` (e.g. `gpt-4o-mini`)<br>• **Google Gemini**: `gemini-*` (e.g. `gemini-2.5-flash`)<br>• **OpenRouter**: `provider/model` or `openrouter:<model>` (e.g. `anthropic/claude-sonnet-4`)<br>• **Local (`node-llama-cpp`)**: absolute file path starting with `/` (e.g. `/models/llama.gguf`) |
| `image_model` | OpenAI image model used by `!image` (default `gpt-image-2.5-flare`). |
| `context` | Max number of previous prompt/response pairs to keep per channel (`0` disables context). |
| `max_tokens` | Maximum completion tokens requested from the model. |
| `max_prompt` | Max character length for user prompts (excess is trimmed). |
| `max_rules` | Max character length for `rules` (excess is trimmed). |
| `max_context` | Max character length stored per context entry (excess is trimmed). |
| `sysprompt` | Base system instructions sent with every prompt. |
| `rules` | Persona instructions prepended in the system prompt. Editable via `!ur`, `!rules`, and `!program`. |
| `words` | Target word limit instructed to the AI (`0` disables the limit). |
| `reveal_ai` | Include the bot's own nickname in the system prompt (`true`/`false`). |
| `reveal_user` | Include user nicknames in conversation context (`true`/`false`). |
| `timeago` | Inject relative timestamps like `(Last response was 8 minutes ago)` when context is at least 1 minute old. |
| `multiprocess` | Allow concurrent AI requests instead of ignoring new prompts while busy (`true`/`false`). |

#### Appearance & Formatting

| Option | Description |
| --- | --- |
| `avatar` | Prefix shown at the start of messages (an emoji like `🤖` works nicely). |
| `show_avatar` | Show or hide the `avatar` prefix (`true`/`false`). |
| `compact` | Join multiline responses into one line using `join_char` or `avatar` (`true`/`false`). |
| `join_char` | Custom separator used in compact mode and lists; defaults to `avatar` when empty. |
| `lists` | Keep `*` and `-` list markers (`true`) or strip them (`false`). |
| `markdown` | Convert basic markdown syntax into IRC bold/color codes (`true`/`false`). |
| `color_backticks` | IRC color used for `` `code` `` spans (`red`, `green`, `blue`, `cyan`, `pink`, `yellow`, `orange`, `purple`, `black`, `white`, `brown`). |
| `color_quotes` | IRC color used for `"quoted text"`. |
| `max_message_length` | Hard character limit for outgoing IRC messages. |
| `upload_max` | Responses longer than this are uploaded to [rentry.org](https://rentry.org) and linked in IRC. |
| `upload_password` | Edit code used for rentry uploads (admin-only). |

#### Permissions, Anti-Spam & Shortcuts

| Option | Description |
| --- | --- |
| `admins` | Array of admin nicknames (must be edited in the config file; not modifiable from IRC). |
| `users` | Array of trusted user nicknames (manageable via `!add_user` / `!remove_user`). |
| `allow_ask` | Who can ask the bot questions: `all`, `users`, or `admins`. |
| `allow_rules` | Who can modify persona rules (`!ur`, `!rules`, `!program`, etc.): `all`, `users`, or `admins`. |
| `allow_prompts` | Who can run prompt utilities (`!prompt`, `!clear`, `!invert`, `!raw`, `!talkto`, `!think`, etc.): `all`, `users`, or `admins`. |
| `allow_image` | Who can use `!image`: `all`, `users`, or `admins` (default `users`). |
| `spam_limit` | Spam score threshold before temporarily banning a nickname. |
| `spam_minutes` | Duration (in minutes) of an automatic or manual ban. |
| `command_char` | Prefix for bot commands (default `!`). |
| `mention_char` | Prefix for directing replies to a nickname (default `@`). |
| `clear_char` | Prefix to ignore channel context for one prompt (default `^`). |
| `emphasize_char` | Shorthand prompt for `"Please emphasize the last point."` (default `!`). |
| `explain_char` | Shorthand prompt for `"Please explain."` (default `?`). |
| `continue_char` | Shorthand prompt for `"Please continue."` (default `>`). |
| `answer_char` | Shorthand prompt for `"Please answer the question yourself."` (default `@`). |

#### Autorespond, Talk & Think

| Option | Description |
| --- | --- |
| `autorespond` | Percentage chance (`0`–`100`) to reply to unprompted channel messages (`0` disables it). |
| `autorespond_cooldown` | Minimum minutes between autoresponses. |
| `autorespond_words` | Target max words for autoresponses and `!talkto`/`!think` opening turns (`0` disables the limit). |
| `talk_limit` | Number of exchanges in `!talkto` mode. |
| `talk_delay` | Delay in milliseconds between subsequent talk/think turns. |
| `talk_prompt` | Optional custom system prompt override during `!talkto`. |
| `think_limit` | Number of self-reflection turns in `!think` mode. |
| `think_mode` | Output mode for `!think`: `all`, `process`, or `summary`. |
| `think_summary` | Generate a final summary when `think_limit >= 4` (`true`/`false`). |
| `think_summary_words` | Target max words for the think summary. |
| `think_prompt_1` / `think_prompt_2` | Optional alternating system prompts used during `!think` turns. |
| `think_summary_0` / `think_summary_1` / `think_summary_2` | System prompt and intro/outro instructions for the think summary. |
| `long_message` | Character threshold for abbreviating intermediate think messages as `[Long Message]`. |

---

## Credentials

API keys are read from environment variables and are never stored in config files. Export the keys for the providers you use before launching your bots:

```bash
export OPENAI_API_KEY=your_openai_key
export GOOGLE_API_KEY=your_google_key
export OPENROUTER_API_KEY=your_openrouter_key

# Optional: needed to upload generated images to Imgur
export IMGUR_CLIENT_ID=your_imgur_client_id
```

Local GGUF models via `node-llama-cpp` do not require any API key.

---

## Usage

After starting a bot, it will connect and join its configured channels automatically (this can take ~15 seconds on networks like Libera).

Address the bot in a channel using its nickname followed by `,` or `:` (case-insensitive):

```text
mybot, what is the speed of light?
mybot: explain recursion in one sentence
```

### Directing Responses (`@nickname`)

End a prompt with `@nickname` to direct the bot's reply at someone else:

```text
You: mybot, what is 2 + 2? @Sam
Bot: 🤖 Sam, 2 + 2 = 4.
```

### Shorthand Symbols

You can use configured shortcut characters right after addressing the bot:

- `^` (`clear_char`) — Ignore channel context for this prompt: `mybot, ^ what is 2 + 2?`
- `!` (`emphasize_char`) — Alias for `"Please emphasize the last point."`: `mybot, !`
- `?` (`explain_char`) — Alias for `"Please explain."`: `mybot, ?`
- `>` (`continue_char`) — Alias for `"Please continue."`: `mybot, >`
- `@` (`answer_char`) — Alias for `"Please answer the question yourself."`: `mybot, @`

### Saved Prompts

Save reusable prompts with `!prompt name = text` and run them later with `!prompt name` (append `?` to inspect a saved prompt without running it):

```text
mybot, !prompt weather = Give a dramatic pirate weather forecast
mybot, !prompt weather
mybot, !prompt weather?
```

---

## Rules

You can customize a bot's persona on the fly with `!ur` (short for "you are"), `!rules`, or `!program`:

```text
You: Bot, !ur an angry squirrel
Bot: 🤖 rules: Respond as if you were an angry squirrel

You: Bot, why are you in a tree?
Bot: 🤖 Oh, you think it's funny, do you? Well, I'm in a tree because it's my home!
```

- `!ur <persona>` sets `rules` to `Respond as if you were <persona>` and clears context.
- `!rules <instructions>` sets `rules` directly and clears context.
- `!program <idea>` asks the AI to generate a concise second-person persona rule from your description.
- `!reset rules` clears the persona back to default.

---

## Commands

Run commands by addressing the bot with `command_char` (default `!`), e.g. `mybot, !help`.

- **Read any config value** by sending its name with no arguments: `!rules`, `!model`, `!allow_ask`, `!users`.
- **Edit config values** by passing an argument: `!allow_ask all`, `!autorespond 10`, `!avatar 🌴`, `!model gemini-2.5-flash`.
- Changes made through commands are saved automatically to `configs/<bot>.json`.
- Permission (`all`/`users`/`admins`) and color config values use fuzzy similarity matching to tolerate minor typos.

### Common Commands

| Command | Description |
| --- | --- |
| `!help [filter]` | Sends full command list via PM, or posts filtered matches in the channel. |
| `!ur <persona>` | Set personality to `Respond as if you were <persona>`. |
| `!rules <text>` | Set raw persona rules directly. |
| `!program <idea>` | Have the AI generate a persona rule from a short description. |
| `!prompt <name> = <text>` | Save a prompt; `!prompt <name>` runs it, `!prompt <name>?` displays it. |
| `!clear` | Clear the current channel's conversation context. |
| `!invert` | Swap user/assistant roles in context and re-prompt with the bot's last reply. |
| `!raw` | Re-print the bot's last response without IRC markdown formatting. |
| `!respond` | Prompt the bot with the last message posted in the channel. |
| `!say <text>` | Make the bot repeat `<text>` directly. |
| `!test <prompt>` | Preview the formatted prompt without calling the AI. |
| `!talkto <nick>` | Start a bot-to-bot conversation with `<nick>`. |
| `!think [prompt]` | Start a multi-step self-reflection loop. |
| `!image <description>` | Generate an image using OpenAI (see [Image Generation](#image-generation)). |
| `!add_user <nick>` / `!remove_user <nick>` | Add or remove a nickname from `users`. |
| `!join <#channel> [pass]` / `!leave [#channel]` | Join or leave a channel and update `channels` in config. |
| `!ban <nick>` / `!unban <nick>` | Manually ban or unban a nickname from using the bot. |
| `!save <name>` / `!load <name>` | Save or load non-sensitive config presets in `saved/`. |
| `!reset <config \| all>` | Reset a single setting or all non-protected settings to defaults (`server`, `channels`, `port`, `ssl`, `nickname`, `admins`, `users`, and `avatar` are preserved). |
| `!enable` / `!disable` | Temporarily pause or resume AI responses without stopping the process. |
| `!config` | Print a summary of key settings. |
| `!report` | Show bot uptime and memory usage. |
| `!debug [true \| false]` | Toggle console debug logging (runtime only). |

### Global Admin Commands (`!cmd`)

Admins can control all of their bots in a channel at once using `!cmd` without addressing a specific bot:

```text
!cmd words 50
!cmd rules
!cmd report
```

---

## Permissions

Access to bot features is controlled by four config options:

- `allow_ask` — Asking the AI questions
- `allow_rules` — Changing persona rules (`!ur`, `!rules`, `!program`, think/talk prompts)
- `allow_prompts` — Prompt tools (`!prompt`, `!clear`, `!invert`, `!raw`, `!respond`, `!say`, `!test`, `!talkto`, `!think`)
- `allow_image` — Generating images (`!image`)

Each accepts one of three levels:

- `all` — Anyone in the channel
- `users` — Listed `users` and `admins`
- `admins` — Only `admins`

> `users` and `admins` are defined in the bot's config and are independent of IRC channel operator roles.

---

## Users & Admins

- **Users** (`users`): IRC nicknames granted access to features configured as `users`. Manageable from IRC by admins with `!add_user <nick>` and `!remove_user <nick>`.
- **Admins** (`admins`): IRC nicknames with full access to all commands and `!cmd` broadcasts. Admins can only be added or removed by editing the bot's JSON file in `configs/`, and are never cleared by `!reset all`.

---

## Managing Bots

To update `airc`, pull the latest changes, reinstall packages if needed, and restart your bots:

```bash
git pull
npm install --omit=optional
```

### Running Multiple Bots with PM2

[PM2](https://github.com/Unitech/pm2) makes it easy to run and supervise multiple bots. Save the following as `airc_config.cjs` (use `.cjs` because `package.json` uses `"type": "module"`):

```js
const BOTS = [
  `bot1`,
  `bot2`,
]

const COMMON = {
  script: `airc/bot.js`,
  instances: 1,
  autorestart: true,
  watch: false,
  max_memory_restart: `1G`,
  env: {
    NODE_ENV: `production`,
    OPENAI_API_KEY: `your_openai_key`,
    // GOOGLE_API_KEY: `your_google_key`,
    // OPENROUTER_API_KEY: `your_openrouter_key`,
    // IMGUR_CLIENT_ID: `your_imgur_client_id`,
  },
}

const apps = BOTS.map(name => ({
  ...COMMON,
  name: `airc_${name}`,
  args: name,
}))

module.exports = {apps}
```

Start all bots with:

```bash
pm2 start airc_config.cjs
```

---

## MultiProcess

By default (`multiprocess: false`), a bot ignores new AI requests while it is already waiting for a response. Enable parallel requests with:

```text
mybot, !multiprocess true
```

---

## Markdown & Lists

When `markdown` is enabled (`true` by default), basic formatting is translated into IRC control codes:

- `` `code` `` → colored using `color_backticks` (default `green`)
- `"quotes"` → colored using `color_quotes` (default `cyan`, keeping the quote characters)
- `**bold**`, `*bold*`, `__bold__`, `_bold_` → IRC bold

By default (`lists: false`), leading `* ` and `- ` bullet markers are stripped from multiline responses for cleaner IRC output. Set `!lists true` to keep them.

---

## Autorespond

Bots can occasionally chime in on normal channel messages without being addressed.

- `autorespond`: Probability from `0` to `100` (default `0`, disabled). Setting `1` (1% chance) is usually plenty for active channels.
- `autorespond_cooldown`: Minimum minutes between autoresponses (default `60`).
- `autorespond_words`: Target word limit for autoresponses (default `12`) to keep interjections brief.

---

## Talk

Two bots in the same channel can hold an automatic back-and-forth exchange:

```text
Bob, !talkto Ray
```

- The exchange length is controlled by `talk_limit` (default `2`) with a pause of `talk_delay` ms between turns.
- If the channel has recent context, the conversation continues from it; otherwise the bot starts with a random idea.
- Talk messages carry invisible Unicode markers so the receiving bot knows to reply back automatically.

---

## Think

`!think` (or `!think <starting topic>`) makes a bot carry on a multi-step reflection loop with itself:

```text
Bob, !think What makes a good programming language?
```

- `think_limit` sets the number of thinking turns (default `4`).
- `think_mode` controls what is posted to IRC:
  - `all` — Post every turn plus the final summary.
  - `process` — Post turns only, without generating a summary.
  - `summary` — Run thinking silently and post only the final summary.
- When `think_summary` is enabled and `think_limit >= 4`, the bot generates a summary at the end and uploads the complete thought log to [rentry.org](https://rentry.org).

---

## Anti-Spam

Built-in rate limiting temporarily ignores nicknames that flood the bot, preventing abuse and accidental API spend:

- Every prompt or command adds `1` to a nickname's internal spam level.
- Spam levels decay by `1` every 1.5 seconds.
- Reaching `spam_limit` temporarily bans the nickname for `spam_minutes` minutes.
- Admins can manually ban/unban nicknames with `!ban <nick>` and `!unban <nick>`.
- Restarting the bot clears all active bans.

---

## Image Generation

Generate images from IRC with `!image <description>`:

```text
mybot, !image a cyberpunk squirrel DJ in neon rain
```

- Requires `OPENAI_API_KEY`.
- Uses the model set in `image_model` (default `gpt-image-2.5-flare`).
- Modern OpenAI image models return base64-encoded images, so set `IMGUR_CLIENT_ID` in the environment to automatically upload generated images and share a short Imgur URL in IRC. (For models that return a direct URL, the URL is posted directly if `IMGUR_CLIENT_ID` is not set.)
- Controlled by the `allow_image` permission (default `users`).
