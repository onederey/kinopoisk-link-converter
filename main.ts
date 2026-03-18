import { Plugin, Editor, MarkdownView, requestUrl, Notice, App, PluginSettingTab, Setting } from 'obsidian';
import { EditorView, ViewPlugin } from '@codemirror/view';

interface KinopoiskPluginSettings {
	apiKey: string;
}

const DEFAULT_SETTINGS: KinopoiskPluginSettings = {
	apiKey: '',
}

const KINOPOISK_REGEX = /https?:\/\/(?:www\.)?kinopoisk\.ru\/(film|series)\/(\d+)(\/)?(\?[^\s]*)?/g;
const KINOPOISK_REGEX_EXACT = /^https?:\/\/(?:www\.)?kinopoisk\.ru\/(film|series)\/(\d+)(\/)?(\?[^\s]*)?$/;

export default class KinopoiskLinkConverterPlugin extends Plugin {
	settings: KinopoiskPluginSettings;
	private pasteHandler: ((evt: ClipboardEvent) => void) | null = null;

	async onload() {
		await this.loadSettings();

		this.addSettingTab(new KinopoiskSettingTab(this.app, this));

		// Команда для ручного преобразования
		this.addCommand({
			id: 'convert-kinopoisk-link',
			name: 'Convert Kinopoisk link to markdown',
			editorCallback: async (editor: Editor, view: MarkdownView) => {
				const cursor = editor.getCursor();
				const line = editor.getLine(cursor.line);
				
				console.log('[Kinopoisk Plugin] Line content:', line);
				console.log('[Kinopoisk Plugin] Cursor position:', cursor);

				const matches = [...line.matchAll(KINOPOISK_REGEX)];
				
				console.log('[Kinopoisk Plugin] Matches found:', matches.length);

				if (matches.length === 0) {
					return;
				}

				for (const match of matches) {
					const fullUrl = match[0];
					const type = match[1];
					const id = match[2];
					
					console.log('[Kinopoisk Plugin] Processing match:', { fullUrl, type, id });

					try {
						const name = await this.getContentName(type, id);
						console.log('[Kinopoisk Plugin] Got content name:', name);
						const cleanUrl = `https://www.kinopoisk.ru/${type}/${id}/`;
						const markdownLink = `[${name}](${cleanUrl})`;

						const from = match.index!;
						const startPos = { line: cursor.line, ch: from };
						const endPos = { line: cursor.line, ch: from + fullUrl.length };

						editor.replaceRange(markdownLink, startPos, endPos);
						new Notice(`Преобразовано: ${name}`);
					} catch (error) {
						console.error('[Kinopoisk Plugin] Failed to fetch content name:', error);
						new Notice('Не удалось получить название');
					}
				}
			},
		});

		// Создаём CodeMirror плагин для перехвата вставки
		const kinopoiskPastePlugin = ViewPlugin.fromClass(
			class {
				view: EditorView;
				pluginInstance: KinopoiskLinkConverterPlugin;

				constructor(view: EditorView) {
					this.view = view;
					this.pluginInstance = kinopoiskPastePlugin.pluginInstance;
				}
			},
			{
				eventHandlers: {
					paste: function(event: ClipboardEvent, view: EditorView) {
						const pluginInstance = kinopoiskPastePlugin.pluginInstance;
						if (!pluginInstance) return false;

						const clipboardData = event.clipboardData;
						if (!clipboardData) return false;

						const text = clipboardData.getData('text/plain').trim();
						const match = text.match(KINOPOISK_REGEX_EXACT);

						if (match) {
							event.preventDefault();
							event.stopPropagation();

							const type = match[1];
							const id = match[2];
							const editor = pluginInstance.app.workspace.activeEditor?.editor;

							if (!editor) return false;

							// Получаем название и сразу вставляем Markdown
							pluginInstance.getContentName(type, id)
								.then(name => {
									const cleanUrl = `https://www.kinopoisk.ru/${type}/${id}/`;
									const markdownLink = `[${name}](${cleanUrl})`;
									editor.replaceSelection(markdownLink);
								})
								.catch(error => {
									console.error('Failed to fetch content name:', error);
									const cleanUrl = `https://www.kinopoisk.ru/${type}/${id}/`;
									editor.replaceSelection(cleanUrl);
									new Notice(`Не удалось найти название #${id}`);
								});

							return true;
						}

						return false;
					}
				}
			}
		);

		// Сохраняем ссылку на экземпляр плагина
		(kinopoiskPastePlugin as any).pluginInstance = this;

		// Регистрируем расширение
		this.registerEditorExtension(kinopoiskPastePlugin);
	}

	onunload() {
		if (this.pasteHandler) {
			document.removeEventListener('paste', this.pasteHandler);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async getContentName(type: string, id: string): Promise<string> {
		// Для сериалов используем тот же endpoint /films/, т.к. API kinopoiskapiunofficial
		// не различает фильмы и сериалы в v2.2 API
		if (!this.settings.apiKey) {
			new Notice('Ошибка: API ключ не настроен. Пожалуйста, укажите его в настройках плагина');
			throw new Error('API key not configured');
		}

		const response = await requestUrl({
			url: `https://kinopoiskapiunofficial.tech/api/v2.2/films/${id}`,
			method: 'GET',
			headers: {
				'X-API-KEY': this.settings.apiKey,
				'Content-Type': 'application/json',
			},
		});

		const data = response.json;

		if (data && data.nameRu) {
			return data.nameRu;
		}

		if (data && data.nameOriginal) {
			return data.nameOriginal;
		}

		throw new Error('Content name not found');
	}
}

class KinopoiskSettingTab extends PluginSettingTab {
	plugin: KinopoiskLinkConverterPlugin;

	constructor(app: App, plugin: KinopoiskLinkConverterPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		containerEl.createEl('h2', { text: 'Kinopoisk Link Converter Settings' });

		containerEl.createEl('p', {
			text: 'Получите бесплатный API ключ на:'
		});

		containerEl.createEl('a', {
			href: 'https://kinopoiskapiunofficial.tech/',
			text: 'kinopoiskapiunofficial.tech'
		});

		new Setting(containerEl)
			.setName('API Key')
			.setDesc('Вставьте ваш API ключ')
			.addText(text => text
				.setPlaceholder('Enter your API key')
				.setValue(this.plugin.settings.apiKey)
				.onChange(async (value) => {
					this.plugin.settings.apiKey = value;
					await this.plugin.saveSettings();
				}));
	}
}
