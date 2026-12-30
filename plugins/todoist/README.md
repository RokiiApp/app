# Todoist

[Rokii](https://rokii.app) plugin to create and manage Todoist tasks.

⚠️ This plugin is not created by, affiliated with, or supported by Doist.

## Setup

Set your Todoist API token in the settings of the plugin. It is stored encrypted, which needs an OS keyring.

## Commands

- `tds new <text>`: creates a task. Natural language is supported.
- `tds today [text]`: tasks for today, optionally with the overdue ones. Type to filter them by name.
- `tds view <filter>`: tasks matching a [Todoist filter](https://todoist.com/help/articles/introduction-to-filters), such as `tomorrow` or `search: buy`.

Press Enter on a task to complete it. The command names can be changed in the settings.

## Privacy

No user data is collected. The plugin only sends requests to the Todoist API.

## License

MIT © [David Jiménez](https://dubis.dev)
