import { Plugin, Editor, MarkdownView, requestUrl, Notice } from 'obsidian';

export default class KinopoiskLinkConverterPlugin extends Plugin {
	private pasteHandler: (evt: ClipboardEvent) => void;

	async onload() {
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
		this.pasteHandler = (evt: ClipboardEvent) => {
			const clipboardData = evt.clipboardData;
			if (!clipboardData) return;

			const text = clipboardData.getData('text/plain').trim();
			const kinopoiskRegex = /^https?:\/\/(?:www\.)?kinopoisk\.ru\/film\/(\d+)\/?(\?[^\s]*)?$/;
			const match = text.match(kinopoiskRegex);

			if (match) {
				evt.preventDefault();
				const filmId = match[1];
				const cleanUrl = `https://www.kinopoisk.ru/film/${filmId}/`;
				const editor = this.app.workspace.activeEditor?.editor;

				if (!editor) {
					return;
				}

				this.getFilmName(filmId)
					.then(filmName => {
						const markdownLink = `[${filmName}](${cleanUrl})`;
						editor.replaceSelection(markdownLink);
					})
					.catch(error => {
						console.error('Failed to fetch film name:', error);
						editor.replaceSelection(cleanUrl);
					});
			}
		};

		// Регистрируем обработчик вставки
		document.addEventListener('paste', this.pasteHandler);
	}

	onunload() {
		// Очищаем обработчик при выгрузке
		document.removeEventListener('paste', this.pasteHandler);
	}

	async getFilmName(filmId: string): Promise<string> {
		try {
			const response = await requestUrl({
				url: `https://www.kinopoisk.ru/film/${filmId}/`,
				method: 'GET',
				headers: {
					'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
					'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
					'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
				},
			});

			const parser = new DOMParser();
			const doc = parser.parseFromString(response.text, 'text/html');

			const titleSelectors = [
				'h1[data-qa="title"]',
				'[data-qa="title"]',
				'.title',
				'title',
			];

			for (const selector of titleSelectors) {
				const element = doc.querySelector(selector);
				if (element && element.textContent) {
					const title = element.textContent.trim();
					if (title) {
						return title;
					}
				}
			}

			return `Фильм ${filmId}`;
		} catch (error) {
			console.error('Error fetching film name:', error);
			throw new Error('Failed to fetch film name');
		}
	}
}
