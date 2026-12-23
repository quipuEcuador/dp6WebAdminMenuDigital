/* =====================================================================
 * src/config/menu-settings.js
 * ---------------------------------------------------------------------
 * Puente entre la pantalla "Configurar menú digital" del admin (Maki)
 * y este proyecto React.
 *
 * El admin guarda un objeto `menuDigital` dentro del comercio. Este
 * módulo lo encuentra venga donde venga, lo completa con valores por
 * defecto y lo publica como variables CSS --mdx-* (la misma convención
 * que ya usa src/config/theme.js).
 *
 * Uso típico, una sola línea después de resolver el comercio:
 *
 *   import { readMenuSettings, applyMenuSettings } from './config/menu-settings';
 *
 *   const commerce = await resolveCommerce(slug);   // ecommerce-companies/public
 *   const cfg = readMenuSettings(commerce);
 *   applyMenuSettings(cfg);                          // pinta los colores
 *
 * Y luego, en los componentes:
 *   cfg.products.view         -> 'mixed' | 'grid' | 'list'
 *   cfg.products.description  -> 'none' | 'one' | 'two'
 *   cfg.navigation            -> [{ code, name, active }]
 *   cfg.registerFields        -> [{ code, name, visible, required }]
 *   cfg.stamps                -> [...]
 *   cfg.logo / cfg.menuName / cfg.welcomeMessage / cfg.urlQr
 * ===================================================================== */

/* ---------------------------------------------------------------
 * 1. Paletas y tipografías (espejo EXACTO de menu-digital-config.vue)
 *    Solo se usan como respaldo: el admin ya guarda `resolved`.
 * --------------------------------------------------------------- */
export const PALETTES = {
	esmeralda: ['#047857', '#10b981', '#6ee7b7', '#d1fae5'],
	oceano: ['#075985', '#0ea5e9', '#38bdf8', '#bae6fd'],
	indigo: ['#4338ca', '#6366f1', '#ec4899', '#c7d2fe'],
	violeta: ['#6d28d9', '#8b5cf6', '#c084fc', '#ede9fe'],
	coral: ['#be123c', '#f43f5e', '#fb7185', '#fecdd3'],
	material: ['#6a1b9a', '#8e24aa', '#ab47bc', '#e1bee7'],
	ios: ['#0a84ff', '#007aff', '#ff9500', '#d1e9ff'],
	fluent: ['#0b5394', '#0078d4', '#e3008c', '#cfe4fa'],
	bootstrap: ['#0d6efd', '#0a58ca', '#198754', '#cfe2ff'],
	ant: ['#1677ff', '#0958d9', '#fa8c16', '#bae0ff'],
};

export const FONTS = {
	default: 'inherit',
	sans: 'Helvetica, Arial, sans-serif',
	serif: 'Georgia, serif',
	rounded: '"Trebuchet MS", sans-serif',
	mono: '"Courier New", monospace',
};

/* ---------------------------------------------------------------
 * 2. Valores por defecto: lo que se ve si el comercio nunca abrió
 *    la pantalla de configuración. NUNCA debe quedar en blanco.
 * --------------------------------------------------------------- */
/* minúsculas y sin tildes: así se comparan nombres y palabras clave */
export function normalizarTexto(v) {
	return String(v || '')
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.trim();
}

export const DEFAULT_MENU_SETTINGS = {
	version: 1,
	urlQr: null,
	welcomeMessage: null,
	logo: null,
	menuName: null,
	template: 'mixed',
	paletteCode: 'esmeralda',
	fontFamily: 'default',
	fontCss: FONTS.default,
	seasonLogos: [],
	useCustomColors: false,
	colors: {
		primary: '#047857',
		secondary: '#6ee7b7',
		button: '#10b981',
		barText: '#ffffff',
		soft: '#d1fae5',
	},
	products: {
		view: 'mixed',
		description: 'one',
		price: 'left',
		units: 'stacked',
		unitName: 'boldGrid',
	},
	menuStyle: 'classic',
	stamps: [],
	schedule: { enabled: false, items: [] },
	social: [],
	navigation: [
		{ code: 'menu', name: 'Carta', active: true },
		{ code: 'orders', name: 'Pedidos', active: true },
		{ code: 'promos', name: 'Promos', active: false },
		{ code: 'account', name: 'Cuenta', active: true },
	],
	registerFields: [
		{ code: 'name', name: 'Nombre', visible: true, required: true },
		{ code: 'phone', name: 'Teléfono', visible: true, required: true },
		{ code: 'email', name: 'Correo', visible: true, required: false },
		{ code: 'table', name: 'Número de mesa', visible: true, required: false },
		{ code: 'notes', name: 'Observaciones', visible: false, required: false },
	],
};

/* Equivalencias por si quedó algo guardado con el texto en español
   (versiones anteriores de la pantalla). */
const LEGACY = {
	'Cuadrícula y listado': 'mixed',
	'Solo cuadrícula': 'grid',
	'Solo listado': 'list',
	'Sin descripción': 'none',
	'1 línea': 'one',
	'2 líneas': 'two',
	Izquierda: 'left',
	Derecha: 'right',
	Centrado: 'center',
	'Una debajo de otra': 'stacked',
	'En fila': 'inline',
	'Negrilla solo en cuadrícula': 'boldGrid',
	'Siempre en negrilla': 'boldAlways',
	Normal: 'normal',
};

const code = v => (typeof v === 'string' && LEGACY[v]) || v;

/* ---------------------------------------------------------------
 * 3. Dónde buscar el objeto guardado.
 *    El backend puede devolverlo en distintos sitios según cómo
 *    filtre el endpoint público, así que se prueban todos.
 * --------------------------------------------------------------- */
const REDES_INFO = {
	facebook: { name: 'Facebook', color: '#1877f2' },
	instagram: { name: 'Instagram', color: '#d62976' },
	twitter: { name: 'X (Twitter)', color: '#0f1419' },
	tiktok: { name: 'TikTok', color: '#010101' },
};

const esUrl = v => /^https?:\/\/.+\..+/i.test(String(v || '').trim());

function normalizarRedes(raw, res) {
	if (Array.isArray(res.social) && res.social.length) {
		return res.social.filter(r => r && esUrl(r.url)).map(r => ({
			code: r.code,
			name: r.name || (REDES_INFO[r.code] && REDES_INFO[r.code].name) || r.code,
			color: r.color || (REDES_INFO[r.code] && REDES_INFO[r.code].color) || '#444',
			url: String(r.url).trim(),
		}));
	}
	const plano = raw.social || {};
	return Object.keys(REDES_INFO)
		.filter(code2 => esUrl(plano[code2]))
		.map(code2 => ({
			code: code2,
			name: REDES_INFO[code2].name,
			color: REDES_INFO[code2].color,
			url: String(plano[code2]).trim(),
		}));
}

const ok = c => c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length > 0;

/* Rastreo profundo acotado: si useMenuData() ya mapeó el comercio y dejó
   el documento original en otra llave (raw, source, document...), igual
   lo encuentra. Profundidad 4 y sin ciclos: no cuesta nada. */
function deepFind(node, depth, seen) {
	if (!node || typeof node !== 'object' || depth > 4 || seen.has(node)) return null;
	seen.add(node);
	if (ok(node.menuDigital)) return node.menuDigital;
	const keys = Array.isArray(node) ? node.keys() : Object.keys(node);
	for (const k of keys) {
		const found = deepFind(node[k], depth + 1, seen);
		if (found) return found;
	}
	return null;
}

function findRaw(commerce) {
	if (!commerce || typeof commerce !== 'object') return null;
	/* rutas conocidas primero (baratas y predecibles) */
	const s = commerce.settings || {};
	const candidates = [
		commerce.menuDigital,
		s.menuDigital,
		commerce.metadata && commerce.metadata.menuDigital,
		commerce.promotionSettings && commerce.promotionSettings.menuDigital,
		commerce.theme && commerce.theme.menuDigital,
		s.template && s.template.menuDigital,
		s.theme && s.theme.menuDigital,
		commerce.company && commerce.company.settings && commerce.company.settings.menuDigital,
		/* por si el hook guardó el documento original aparte */
		commerce.raw && commerce.raw.settings && commerce.raw.settings.menuDigital,
		commerce.document && commerce.document.settings && commerce.document.settings.menuDigital,
		commerce.source && commerce.source.settings && commerce.source.settings.menuDigital,
	];
	const directo = candidates.find(ok);
	if (directo) return directo;
	return deepFind(commerce, 0, new Set());
}

function normalizarSellos(raw, res) {
	const origen = (Array.isArray(res.stamps) && res.stamps.length) ? res.stamps : (raw.stamps || []);
	return (origen || [])
		.filter(s => s && (s.name || s.label))
		.map(s => ({
			name: String(s.name || s.label).trim(),
			color: typeof s.color === 'string' ? s.color : null,
			keywords: Array.isArray(s.keywords)
				? s.keywords.map(k => String(k).toLowerCase().trim()).filter(Boolean)
				: String(s.keywords || '')
					.split(',')
					.map(k => k.toLowerCase().trim())
					.filter(Boolean),
			/* platos elegidos a mano en el admin */
			productIds: Array.isArray(s.productIds) ? s.productIds.slice() : [],
		}));
}

function normalizarHorario(raw, res) {
	const origen = (res.schedule && typeof res.schedule === 'object')
		? res.schedule
		: (raw.schedule || {});
	const items = (origen.items || [])
		.filter(x => x && (x.from || x.to))
		.map(x => ({
			key: x.key || normalizarTexto(x.name),
			name: x.name || '',
			from: x.from || '',
			to: x.to || '',
		}));
	return { enabled: !!origen.enabled && items.length > 0, items };
}

const isHex = v => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
/* devuelve el color solo si de verdad es un hex; si no, null (para que pick siga) */
const hex = v => (isHex(v) ? v.trim() : null);
const pick = (...vals) => vals.find(v => v !== undefined && v !== null && v !== '' && v !== false) ?? null;

/* ---------------------------------------------------------------
 * 4. Lectura + normalización
 * --------------------------------------------------------------- */
export function readMenuSettings(commerce, documento) {
	/* `documento` es el JSON crudo de ecommerce-companies/public cuando
	   useMenuData ya lo mapeó y se perdió settings. Manda él. */
	const encontrado = findRaw(documento) || findRaw(commerce);
	const raw = encontrado || {};
	const doc = documento || commerce || {};
	const res = raw.resolved && typeof raw.resolved === 'object' ? raw.resolved : {};
	const D = DEFAULT_MENU_SETTINGS;

	const paletteCode = pick(res.palette, raw.paletteCode, D.paletteCode);
	const palette = (Array.isArray(res.paletteColors) && res.paletteColors.length === 4)
		? res.paletteColors
		: (PALETTES[paletteCode] || PALETTES[D.paletteCode]);

	const custom = raw.useCustomColors && raw.colors ? raw.colors : {};
	const resColors = res.colors || {};

	const colors = {
		primary: pick(hex(custom.primary), hex(resColors.primary), palette[0]),
		button: pick(hex(custom.button), hex(resColors.button), palette[1]),
		secondary: pick(hex(custom.secondary), hex(resColors.secondary), palette[2]),
		soft: pick(hex(resColors.soft), palette[3]),
		barText: pick(hex(custom.barText), hex(resColors.barText), D.colors.barText),
	};

	const fontFamily = pick(raw.fontFamily, D.fontFamily);
	const fontCss = pick(res.fontCss, FONTS[fontFamily], FONTS.default);

	const products = { ...D.products, ...(raw.products || {}) };
	Object.keys(products).forEach((k) => { products[k] = code(products[k]); });

	const list = (v, def) => (Array.isArray(v) && v.length ? v : def);

	return {
		version: raw.version || 1,
		configured: !!encontrado,

		/* identidad */
		menuName: pick(raw.menuName, doc.name, commerce && commerce.name, D.menuName),
		logo: pick(raw.logo, doc.urlImage, commerce && commerce.urlImage, D.logo),
		welcomeMessage: pick(raw.welcomeMessage, D.welcomeMessage),
		urlQr: pick(raw.urlQr, doc.urlQr, D.urlQr),
		seasonLogos: list(raw.seasonLogos, D.seasonLogos),

		/* diseño */
		/* El "Template" del admin y el "Tipo de vista" son lo mismo.
		   Si el comercio eligió Template, manda ese; si lo dejó vacío,
		   manda el Tipo de vista de la pestaña Productos. */
		template: code(pick(res.template, raw.template, products.view, D.template)),
		paletteCode,
		palette,
		colors,
		fontFamily,
		fontCss,

		/* contenido */
		products,
		/* redes sociales: ya vienen resueltas desde el admin; si no,
		   se arman desde el objeto plano {facebook, instagram, ...} */
		social: normalizarRedes(raw, res),

		/* estilo de toda la carta: classic | delivery */
		menuStyle: pick(res.menuStyle, raw.menuStyle, D.menuStyle) === 'delivery' ? 'delivery' : 'classic',

		/* la pantalla guarda {label,color,keywords}; aquí siempre
		   {name,color,keywords:[]} */
		stamps: normalizarSellos(raw, res),

		/* horario por categoría */
		schedule: normalizarHorario(raw, res),
		navigation: list(raw.navigation, D.navigation),
		registerFields: list(raw.registerFields, D.registerFields),

		/* útiles del comercio, por si hacen falta */
		commerceId: pick(doc.id, commerce && commerce.commerceId, commerce && commerce.id),
		slug: pick(doc.slug, commerce && commerce.slug),
		whatsappNumber: pick(doc.whatsappNumber, commerce && commerce.whatsappNumber),
		linkMenu: pick(doc.linkMenu, commerce && commerce.linkMenu),
	};
}

/* ---------------------------------------------------------------
 * 5. Logo de temporada: si hoy cae dentro de un rango, manda ese.
 * --------------------------------------------------------------- */
export function currentLogo(cfg, today = new Date()) {
	const t = today.getTime();
	const activo = (cfg.seasonLogos || []).find((s) => {
		if (!s || !s.logo || !s.startDate || !s.endDate) return false;
		const a = new Date(`${s.startDate}T00:00:00`).getTime();
		const b = new Date(`${s.endDate}T23:59:59`).getTime();
		return !Number.isNaN(a) && !Number.isNaN(b) && t >= a && t <= b;
	});
	return (activo && activo.logo) || cfg.logo;
}

/* ---------------------------------------------------------------
 * 6. Publicar como variables CSS --mdx-*
 * --------------------------------------------------------------- */
const STYLE_ID = 'mdx-menu-config-vars';

/*
	Se inyecta una hoja de estilo con !important en lugar de escribir
	root.style.setProperty(). Motivo: useTheme() tambien escribe las
	variables --mdx-* en el style inline del <html>, y cada vez que su
	estado cambia (al leer localStorage, por ejemplo) volvia a pisar las
	nuestras. Una regla de hoja de estilo con !important le gana SIEMPRE
	al style inline sin !important, asi que el color ya no se pierde.

	Se puede desactivar pasando { important: false } (por ejemplo cuando
	esta abierto el panel ?theme=1, para poder probar colores a mano).
*/
export function applyMenuSettings(cfg, opciones) {
	if (typeof document === 'undefined') return cfg;
	const { important = true } = opciones || {};
	const bang = important ? ' !important' : '';

	const vars = {
		'--mdx-primary': cfg.colors.primary,
		/* en rgb para poder usarlo con transparencia: rgba(var(--mdx-primary-rgb), .9) */
		'--mdx-primary-rgb': toRgb(cfg.colors.primary),
		'--mdx-primary-dark': shade(cfg.colors.primary, -0.24),
		'--mdx-primary-deep': shade(cfg.colors.primary, -0.55),
		'--mdx-secondary': cfg.colors.secondary,
		'--mdx-accent': cfg.colors.button,
		'--mdx-button': cfg.colors.button,
		'--mdx-soft': cfg.colors.soft,
		'--mdx-bar-text': cfg.colors.barText,
		'--mdx-font': cfg.fontCss !== 'inherit' ? cfg.fontCss : null,
		'--mdx-font-display': cfg.fontCss !== 'inherit' ? cfg.fontCss : null,
		'--mdx-desc-lines': String(descriptionLines(cfg)),
		'--mdx-price-align': { left: 'flex-start', center: 'center', right: 'flex-end' }[cfg.products.price] || 'flex-start',
	};

	const cuerpo = Object.keys(vars)
		.filter(k => vars[k])
		.map(k => `\t${k}: ${vars[k]}${bang};`)
		.join('\n');

	let tag = document.getElementById(STYLE_ID);
	if (!tag) {
		tag = document.createElement('style');
		tag.id = STYLE_ID;
		document.head.appendChild(tag);
	}
	tag.textContent = `:root {\n${cuerpo}\n}`;

	const root = document.documentElement;
	root.setAttribute('data-mdx-template', cfg.template);
	root.setAttribute('data-mdx-view', cfg.products.view);
	root.setAttribute('data-mdx-desc', cfg.products.description);
	return cfg;
}

export function clearMenuSettings() {
	const tag = typeof document !== 'undefined' && document.getElementById(STYLE_ID);
	if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
}

/* '#be123c' -> '190, 18, 60'  (para usar con rgba) */
export function toRgb(color) {
	if (!isHex(color)) return null;
	let h = color.trim().slice(1);
	if (h.length === 3) h = h.split('').map(c => c + c).join('');
	const n = parseInt(h, 16);
	return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/* aclara u oscurece un hex: shade('#be123c', -0.24) */
export function shade(color, amount) {
	if (!isHex(color)) return null;
	let h = color.trim().slice(1);
	if (h.length === 3) h = h.split('').map(c => c + c).join('');
	const n = parseInt(h, 16);
	const canal = (v) => {
		const nuevo = amount < 0 ? v * (1 + amount) : v + (255 - v) * amount;
		return Math.max(0, Math.min(255, Math.round(nuevo)));
	};
	const r = canal((n >> 16) & 255);
	const g = canal((n >> 8) & 255);
	const b = canal(n & 255);
	return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/* ---------------------------------------------------------------
 * 6.b  Puente hacia useTheme()
 * ---------------------------------------------------------------
 * Esta es la via LIMPIA: en vez de pelear con useTheme, se le pasa
 * esto como tema base (segundo argumento). Asi el layout, el titulo,
 * el logo y los colores entran por el mismo camino que ya usa todo
 * el proyecto, sin tocar ningun componente.
 *
 *   const base  = menuThemeOverrides(menuCfg, commerce && commerce.theme);
 *   const { theme } = useTheme(id, base);
 * --------------------------------------------------------------- */
export function menuThemeOverrides(cfg, temaDelComercio) {
	const base = temaDelComercio && typeof temaDelComercio === 'object' ? { ...temaDelComercio } : {};
	if (!cfg || !cfg.configured) return base;

	const over = {};
	if (cfg.colors.primary) {
		over.primary = cfg.colors.primary;
		over.primaryDark = shade(cfg.colors.primary, -0.24);
	}
	if (cfg.colors.button) over.accent = cfg.colors.button;
	if (cfg.menuName) over.title = cfg.menuName;
	if (cfg.welcomeMessage) over.subtitle = cfg.welcomeMessage;

	const logo = currentLogo(cfg);
	if (logo) {
		over.logo = logo;
		over.coverImage = logo;
	}

	/* "tipo de lista": el proyecto solo maneja grid | list.
	   cfg.template ya trae el Template elegido o, si está vacío, el
	   Tipo de vista de la pestaña Productos. */
	over.layout = cfg.template === 'list' ? 'list' : 'grid';

	if (cfg.fontCss && cfg.fontCss !== 'inherit') over.fontDisplay = cfg.fontCss;
	if (cfg.whatsappNumber) over.whatsapp = cfg.whatsappNumber;
	if (cfg.products.view === 'list') over.showImages = true;

	return { ...base, ...over };
}

/* ---------------------------------------------------------------
 * 7. Atajos de lectura para los componentes
 * --------------------------------------------------------------- */
export const navIsActive = (cfg, code2) =>
	(cfg.navigation || []).some(n => n.code === code2 && n.active);

export const fieldIsVisible = (cfg, code2) =>
	(cfg.registerFields || []).some(f => f.code === code2 && f.visible);

export const fieldIsRequired = (cfg, code2) =>
	(cfg.registerFields || []).some(f => f.code === code2 && f.visible && f.required);

/* ---------------------------------------------------------------
 * Sellos que le tocan a un producto, según las palabras clave.
 * No hace falta marcarlos uno por uno: si el nombre o la descripción
 * contiene alguna palabra, el sello se pone solo.
 * --------------------------------------------------------------- */
export function stampsForProduct(cfg, product) {
	if (!cfg || !cfg.stamps || !cfg.stamps.length || !product) return [];
	const texto = normalizarTexto(`${product.name || ''} ${product.description || ''}`);
	return cfg.stamps.filter((s) => {
		/* 1. elegido a mano en el admin: manda siempre */
		if (s.productIds && s.productIds.length) {
			if (s.productIds.indexOf(product.id) > -1) return true;
			/* si el sello tiene lista, las palabras clave son un extra,
			   no un reemplazo: igual se revisan abajo */
		}
		/* 2. palabras clave */
		return s.keywords.some(k => texto.includes(normalizarTexto(k)));
	});
}

/* Sellos que de verdad se usan en la carta: los que no marcan ningún
   plato no se muestran como filtro (un chip que no filtra nada es
   peor que no tenerlo). */
export function usableStamps(cfg, productos) {
	if (!cfg || !cfg.stamps || !cfg.stamps.length) return [];
	if (!Array.isArray(productos) || !productos.length) return cfg.stamps;
	return cfg.stamps.filter(s => productos.some(
		p => stampsForProduct(cfg, p).some(x => x.name === s.name),
	));
}

/* ---------------------------------------------------------------
 * Horario de una categoría. Soporta rangos que cruzan medianoche
 * (18:00 a 02:00). Sin horario configurado, siempre visible.
 * --------------------------------------------------------------- */
const minutos = (hhmm) => {
	const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
	return m ? (Number(m[1]) * 60) + Number(m[2]) : null;
};

export function categoryOpenNow(cfg, nombreCategoria, fecha) {
	if (!cfg || !cfg.schedule || !cfg.schedule.enabled) return true;
	const clave = normalizarTexto(nombreCategoria);
	const item = cfg.schedule.items.find(x => x.key === clave);
	if (!item) return true;

	const desde = minutos(item.from);
	const hasta = minutos(item.to);
	if (desde === null && hasta === null) return true;

	const d = fecha instanceof Date ? fecha : new Date();
	const ahora = (d.getHours() * 60) + d.getMinutes();
	if (desde !== null && hasta === null) return ahora >= desde;
	if (desde === null && hasta !== null) return ahora <= hasta;
	/* cruza medianoche */
	if (desde > hasta) return ahora >= desde || ahora <= hasta;
	return ahora >= desde && ahora <= hasta;
}

export function categorySchedule(cfg, nombreCategoria) {
	if (!cfg || !cfg.schedule || !cfg.schedule.enabled) return null;
	return cfg.schedule.items.find(x => x.key === normalizarTexto(nombreCategoria)) || null;
}

export const descriptionLines = cfg =>
	({ none: 0, one: 1, two: 2 }[cfg.products.description] ?? 1);

/* ---------------------------------------------------------------
 * 8. Respaldo: traer el documento crudo del comercio
 * ---------------------------------------------------------------
 * useMenuData() devuelve el comercio YA MAPEADO y en ese mapeo se
 * pierde `settings` (ahi vive menuDigital). Si no aparece por ningun
 * lado, se vuelve a pedir el documento original. Es la MISMA llamada
 * que ya hace el proyecto, asi que el backend la responde igual.
 * --------------------------------------------------------------- */
const ENV = (typeof import.meta !== 'undefined' && import.meta.env) || {};

export function menuDomainFor(commerce, slug) {
	if (commerce && commerce.urlDomain) return commerce.urlDomain;
	const base = (ENV.VITE_RESOLVE_DOMAIN_BASE || '').replace(/\/+$/, '');
	const s = (commerce && commerce.slug) || slug || ENV.VITE_DEV_SLUG;
	if (!s) return null;
	if (base) return `${base}/c/${s}`;
	if (typeof window !== 'undefined') return `${window.location.origin}/c/${s}`;
	return null;
}

export async function fetchCommerceDocument(commerce, slug) {
	const domain = menuDomainFor(commerce, slug);
	const api = (ENV.VITE_API_SALES || '').replace(/\/+$/, '');
	if (!domain || !api) return null;
	const res = await fetch(`${api}/ecommerce-companies/public`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ domain }),
	});
	if (!res.ok) return null;
	return res.json();
}

export default readMenuSettings;