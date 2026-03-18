import { describe, it, expect } from '@jest/globals';

// Регулярное выражение должно совпадать с KINOPOISK_REGEX из main.ts
const KINOPOISK_REGEX = /https?:\/\/(?:www\.)?kinopoisk\.ru\/(film|series)\/(\d+)(\/)?(\?[^\s]*)?/;
const KINOPOISK_REGEX_EXACT = /^https?:\/\/(?:www\.)?kinopoisk\.ru\/(film|series)\/(\d+)(\/)?(\?[^\s]*)?$/;

// Функции для тестирования (логика из main.ts)
function extractContentId(url: string): { type: string | null; id: string | null } {
	const match = url.match(KINOPOISK_REGEX);
	return match ? { type: match[1], id: match[2] } : { type: null, id: null };
}

function cleanUrl(type: string, id: string): string {
	return `https://www.kinopoisk.ru/${type}/${id}/`;
}

function createMarkdownLink(name: string, url: string): string {
	return `[${name}](${url})`;
}

describe('Kinopoisk Link Converter', () => {
	describe('extractContentId', () => {
		it('должен извлекать ID фильма из стандартной ссылки', () => {
			const result = extractContentId('https://www.kinopoisk.ru/film/2407/');
			expect(result.type).toBe('film');
			expect(result.id).toBe('2407');
		});

		it('должен извлекать ID сериала из ссылки', () => {
			const result = extractContentId('https://www.kinopoisk.ru/series/161252/');
			expect(result.type).toBe('series');
			expect(result.id).toBe('161252');
		});

		it('должен извлекать ID из ссылки с UTM-метками', () => {
			const result = extractContentId('https://www.kinopoisk.ru/film/2407/?utm_referrer=www.google.com');
			expect(result.type).toBe('film');
			expect(result.id).toBe('2407');
		});

		it('должен извлекать ID из ссылки с несколькими параметрами', () => {
			const result = extractContentId('https://www.kinopoisk.ru/series/12345/?utm_source=google&utm_medium=search');
			expect(result.type).toBe('series');
			expect(result.id).toBe('12345');
		});

		it('должен работать с http протоколом', () => {
			const result = extractContentId('http://www.kinopoisk.ru/film/999/');
			expect(result.type).toBe('film');
			expect(result.id).toBe('999');
		});

		it('должен работать без www', () => {
			const result = extractContentId('https://kinopoisk.ru/series/5555/');
			expect(result.type).toBe('series');
			expect(result.id).toBe('5555');
		});

		it('должен возвращать null для невалидной ссылки', () => {
			const result1 = extractContentId('https://www.google.com');
			expect(result1.type).toBeNull();
			expect(result1.id).toBeNull();
			
			const result2 = extractContentId('not a url');
			expect(result2.type).toBeNull();
			expect(result2.id).toBeNull();
		});

		it('должен работать без завершающего слэша', () => {
			const result = extractContentId('https://www.kinopoisk.ru/film/2407');
			expect(result.type).toBe('film');
			expect(result.id).toBe('2407');
		});
	});

	describe('cleanUrl', () => {
		it('должен создавать чистый URL для фильма', () => {
			expect(cleanUrl('film', '2407')).toBe('https://www.kinopoisk.ru/film/2407/');
		});

		it('должен создавать чистый URL для сериала', () => {
			expect(cleanUrl('series', '161252')).toBe('https://www.kinopoisk.ru/series/161252/');
		});

		it('должен работать с разными ID', () => {
			expect(cleanUrl('film', '12345')).toBe('https://www.kinopoisk.ru/film/12345/');
			expect(cleanUrl('series', '1')).toBe('https://www.kinopoisk.ru/series/1/');
		});
	});

	describe('createMarkdownLink', () => {
		it('должен создавать корректный Markdown-линк для фильма', () => {
			expect(createMarkdownLink('Южный Парк: Большой, длинный, необрезанный', 'https://www.kinopoisk.ru/film/2407/'))
				.toBe('[Южный Парк: Большой, длинный, необрезанный](https://www.kinopoisk.ru/film/2407/)');
		});

		it('должен создавать корректный Markdown-линк для сериала', () => {
			expect(createMarkdownLink('Южный Парк', 'https://www.kinopoisk.ru/series/161252/'))
				.toBe('[Южный Парк](https://www.kinopoisk.ru/series/161252/)');
		});

		it('должен работать с названиями на английском', () => {
			expect(createMarkdownLink('The Matrix', 'https://www.kinopoisk.ru/film/100/'))
				.toBe('[The Matrix](https://www.kinopoisk.ru/film/100/)');
		});
	});

	describe('Интеграционный тест', () => {
		it('должен преобразовывать ссылку на фильм с UTM-метками в Markdown-линк', () => {
			const inputUrl = 'https://www.kinopoisk.ru/film/2407/?utm_referrer=www.google.com';
			const { type, id } = extractContentId(inputUrl);

			expect(type).toBe('film');
			expect(id).toBe('2407');

			if (type && id) {
				const url = cleanUrl(type, id);
				const link = createMarkdownLink('Южный Парк: Большой, длинный, необрезанный', url);

				expect(link).toBe('[Южный Парк: Большой, длинный, необрезанный](https://www.kinopoisk.ru/film/2407/)');
				expect(link).not.toContain('utm_referrer');
			}
		});

		it('должен преобразовывать ссылку на сериал в Markdown-линк', () => {
			const inputUrl = 'https://www.kinopoisk.ru/series/161252/';
			const { type, id } = extractContentId(inputUrl);

			expect(type).toBe('series');
			expect(id).toBe('161252');

			if (type && id) {
				const url = cleanUrl(type, id);
				const link = createMarkdownLink('Южный Парк', url);

				expect(link).toBe('[Южный Парк](https://www.kinopoisk.ru/series/161252/)');
			}
		});
	});
});
