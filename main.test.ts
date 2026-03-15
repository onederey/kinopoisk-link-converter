import { describe, it, expect } from '@jest/globals';

// Функции для тестирования (логика из main.ts)
function extractFilmId(url: string): string | null {
	const kinopoiskRegex = /https?:\/\/(?:www\.)?kinopoisk\.ru\/film\/(\d+)\/?(\?[^\s]*)?/;
	const match = url.match(kinopoiskRegex);
	return match ? match[1] : null;
}

function cleanUrl(filmId: string): string {
	return `https://www.kinopoisk.ru/film/${filmId}/`;
}

function createMarkdownLink(filmName: string, url: string): string {
	return `[${filmName}](${url})`;
}

describe('Kinopoisk Link Converter', () => {
	describe('extractFilmId', () => {
		it('должен извлекать ID фильма из стандартной ссылки', () => {
			expect(extractFilmId('https://www.kinopoisk.ru/film/2407/')).toBe('2407');
		});

		it('должен извлекать ID из ссылки с UTM-метками', () => {
			expect(extractFilmId('https://www.kinopoisk.ru/film/2407/?utm_referrer=www.google.com')).toBe('2407');
		});

		it('должен извлекать ID из ссылки с несколькими параметрами', () => {
			expect(extractFilmId('https://www.kinopoisk.ru/film/12345/?utm_source=google&utm_medium=search')).toBe('12345');
		});

		it('должен работать с http протоколом', () => {
			expect(extractFilmId('http://www.kinopoisk.ru/film/999/')).toBe('999');
		});

		it('должен работать без www', () => {
			expect(extractFilmId('https://kinopoisk.ru/film/5555/')).toBe('5555');
		});

		it('должен возвращать null для невалидной ссылки', () => {
			expect(extractFilmId('https://www.kinopoisk.ru/series/123/')).toBeNull();
			expect(extractFilmId('https://www.google.com')).toBeNull();
			expect(extractFilmId('not a url')).toBeNull();
		});

		it('должен работать без завершающего слэша', () => {
			expect(extractFilmId('https://www.kinopoisk.ru/film/2407')).toBe('2407');
		});
	});

	describe('cleanUrl', () => {
		it('должен создавать чистый URL без параметров', () => {
			expect(cleanUrl('2407')).toBe('https://www.kinopoisk.ru/film/2407/');
		});

		it('должен работать с разными ID', () => {
			expect(cleanUrl('12345')).toBe('https://www.kinopoisk.ru/film/12345/');
			expect(cleanUrl('1')).toBe('https://www.kinopoisk.ru/film/1/');
		});
	});

	describe('createMarkdownLink', () => {
		it('должен создавать корректный Markdown-линк', () => {
			expect(createMarkdownLink('Бойфренд моей мечты', 'https://www.kinopoisk.ru/film/2407/'))
				.toBe('[Бойфренд моей мечты](https://www.kinopoisk.ru/film/2407/)');
		});

		it('должен работать с названиями на английском', () => {
			expect(createMarkdownLink('The Matrix', 'https://www.kinopoisk.ru/film/100/'))
				.toBe('[The Matrix](https://www.kinopoisk.ru/film/100/)');
		});
	});

	describe('Интеграционный тест', () => {
		it('должен преобразовывать ссылку с UTM-метками в Markdown-линк', () => {
			const inputUrl = 'https://www.kinopoisk.ru/film/2407/?utm_referrer=www.google.com';
			const filmId = extractFilmId(inputUrl);
			
			expect(filmId).toBe('2407');
			
			if (filmId) {
				const url = cleanUrl(filmId);
				const link = createMarkdownLink('Бойфренд моей мечты', url);
				
				expect(link).toBe('[Бойфренд моей мечты](https://www.kinopoisk.ru/film/2407/)');
				expect(link).not.toContain('utm_referrer');
			}
		});
	});
});
