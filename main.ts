import { Plugin, Editor, MarkdownView, requestUrl, Notice, App, PluginSettingTab, Setting } from 'obsidian';

interface KinopoiskPluginSettings {
	apiKey: string;
}

const DEFAULT_SETTINGS: KinopoiskPluginSettings = {
	apiKey: '',
}

export default class KinopoiskLinkConverterPlugin extends Plugin {
	settings: KinopoiskPluginSettings;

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

				const kinopoiskRegex = /https?:\/\/(?:www\.)?kinopoisk\.ru\/film\/(\d+)\/?(\?[^\s]*)?/g;
				const matches = [...line.matchAll(kinopoiskRegex)];

				if (matches.length === 0) {
					new Notice('Ссылка на Кинопоиск не найдена в текущей строке');
					return;
				}

				for (const match of matches) {
					const fullUrl = match[0];
					const filmId = match[1];

					try {
						const filmName = await this.getFilmName(filmId);
						const cleanUrl = `https://www.kinopoisk.ru/film/${filmId}/`;
						const markdownLink = `[${filmName}](${cleanUrl})`;

						const from = match.index!;
						const startPos = { line: cursor.line, ch: from };
						const endPos = { line: cursor.line, ch: from + fullUrl.length };

						editor.replaceRange(markdownLink, startPos, endPos);
						new Notice(`Преобразовано: ${filmName}`);
					} catch (error) {
						console.error('Failed to fetch film name:', error);
						new Notice('Не удалось получить название фильма');
					}
				}
			},
		});

		// Обработчик вставки
		this.registerDomEvent(window, 'paste', (evt: ClipboardEvent) => {
			const clipboardData = evt.clipboardData;
			if (!clipboardData) return;

			const text = clipboardData.getData('text/plain').trim();
			const kinopoiskRegex = /^https?:\/\/(?:www\.)?kinopoisk\.ru\/film\/(\d+)\/?(\?[^\s]*)?$/;
			const match = text.match(kinopoiskRegex);

			if (match) {
				evt.preventDefault();
				evt.stopImmediatePropagation();
				
				const filmId = match[1];
				const editor = this.app.workspace.activeEditor?.editor;
				
				if (!editor) {
					return;
				}

				// Получаем название через API
				this.getFilmName(filmId)
					.then(filmName => {
						const cleanUrl = `https://www.kinopoisk.ru/film/${filmId}/`;
						const markdownLink = `[${filmName}](${cleanUrl})`;
						editor.replaceSelection(markdownLink);
					})
					.catch(error => {
						console.error('Failed to fetch film name:', error);
						// Вставляем чистый URL если не удалось получить название
						const cleanUrl = `https://www.kinopoisk.ru/film/${filmId}/`;
						editor.replaceSelection(cleanUrl);
						new Notice(`Не удалось найти название фильма #${filmId}`);
					});
			}
		});
	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async getFilmName(filmId: string): Promise<string> {
		const response = await requestUrl({
			url: `https://kinopoiskapiunofficial.tech/api/v2.2/films/${filmId}`,
			method: 'GET',
			headers: {
				'X-API-KEY': this.settings.apiKey || 'a9c6e0e0-0e0e-0e0e-0e0e-0e0e0e0e0e0e',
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

		throw new Error('Film name not found');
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
