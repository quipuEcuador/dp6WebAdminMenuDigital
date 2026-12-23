import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMenuData } from '../hooks/useMenuData';
import { useTheme } from '../hooks/useTheme';
import { useCart } from '../hooks/useCart';
import { useDarkMode } from '../hooks/useDarkMode';
import { useReveal } from '../hooks/useReveal';
import { useScrolled } from '../hooks/useScrolled';
import { groupByCategory, slugify } from '../utils/group';
import { ENABLE_ORDER } from '../config/env';
// NUEVO: configuración que viene de la pantalla "Configurar menú digital" del admin
import { useMenuSettings } from '../hooks/useMenuSettings';
import {
	applyMenuSettings,
	currentLogo,
	stampsForProduct,
	usableStamps,
	categoryOpenNow,
	categorySchedule,
} from '../config/menu-settings';

import Hero from '../components/Hero';
import BrandBar from '../components/BrandBar';
import SearchBar from '../components/SearchBar';
import CategoryNav from '../components/CategoryNav';
import Featured from '../components/Featured';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import CartBar from '../components/CartBar';
import SocialBar from '../components/SocialBar';
import ThemePanel from '../components/ThemePanel';
import Loader from '../components/Loader';

export default function MenuPage() {
	const { slug } = useParams();
	const [searchParams] = useSearchParams();
	const editMode = searchParams.get('theme') === '1';

	const { loading, error, commerce, products, categories } = useMenuData(slug);

	/* ===================================================================
	   CONFIGURACIÓN DEL MENÚ DIGITAL (pantalla del admin de Maki)
	   -------------------------------------------------------------------
	   `baseTheme` se le pasa a useTheme como TEMA BASE. Esa es la clave:
	   en vez de pelear con useTheme escribiendo variables CSS por fuera
	   (que luego él volvía a pisar), la configuración entra por el mismo
	   camino que ya usa todo el proyecto. Así el color, el logo, el
	   título y el tipo de lista llegan a TODOS los componentes sin
	   tocar ninguno.
	   Si el comercio nunca configuró nada, baseTheme === commerce.theme
	   y el menú se ve exactamente igual que antes.
	   =================================================================== */
	const { cfg: menuCfg, baseTheme } = useMenuSettings(commerce, slug);

	const { theme, update, reset } = useTheme(
		(commerce && commerce.commerceId) || 'default',
		baseTheme,
	);
	const { dark, toggle } = useDarkMode();
	const cart = useCart();
	const scrolled = useScrolled(240);

	const [search, setSearch] = useState('');
	const [active, setActive] = useState('all');
	const [selected, setSelected] = useState(null);
	/* sello elegido como filtro (picante, vegano...) */
	const [selloFiltro, setSelloFiltro] = useState(null);
	/* se refresca cada minuto para que el horario de las categorías cambie solo */
	const [ahora, setAhora] = useState(() => new Date());
	const sectionRefs = useRef({});
	const clickScroll = useRef(false);

	/* Refuerzo: además del tema base, se publican las variables --mdx-*
	   en una hoja de estilo con !important, para que ningún otro efecto
	   las pise. Con ?theme=1 se desactiva el !important para poder
	   probar colores a mano desde el panel. */
	useEffect(() => {
		if (!commerce || !menuCfg.configured) return;
		applyMenuSettings(menuCfg, { important: !editMode });
	}, [commerce, menuCfg, editMode]);

	/* El comercio que ven los componentes: si hay configuración, manda el
	   nombre, el logo (con logo de temporada si aplica) y el mensaje de
	   bienvenida de la pantalla del admin. Si no, queda el original. */
	const commerceView = useMemo(() => {
		if (!commerce) return commerce;
		if (!menuCfg.configured) return commerce;
		return {
			...commerce,
			name: menuCfg.menuName || commerce.name,
			urlImage: currentLogo(menuCfg) || commerce.urlImage,
			logo: currentLogo(menuCfg) || commerce.logo,
			welcomeMessage: menuCfg.welcomeMessage || commerce.welcomeMessage,
			menuCfg,
		};
	}, [commerce, menuCfg]);

	// El servicio público ya viene filtrado (showCatalog=true) y products.js
	// descarta lo de otros comercios: aquí ya no se vuelve a filtrar.
	const visible = products;

	const filtered = useMemo(() => {
		const term = search.trim().toLowerCase();
		if (!term) return visible;
		return visible.filter(
			p =>
				p.name.toLowerCase().includes(term) ||
				p.description.toLowerCase().includes(term) ||
				p.code.toLowerCase().includes(term) ||
				p.category.name.toLowerCase().includes(term),
		);
	}, [visible, search]);

	/* Filtro por sello: se aplica ANTES de agrupar para no dejar
	   secciones vacías. */
	const porSello = useMemo(() => {
		if (!selloFiltro) return filtered;
		return filtered.filter(p => stampsForProduct(menuCfg, p).some(s => s.name === selloFiltro));
	}, [filtered, selloFiltro, menuCfg]);

	const todosLosGrupos = useMemo(
		() => groupByCategory(porSello, categories),
		[porSello, categories],
	);

	/* Horario: las secciones fuera de su franja no se muestran. */
	const groups = useMemo(
		() => todosLosGrupos.filter(g => categoryOpenNow(menuCfg, g.name, ahora)),
		[todosLosGrupos, menuCfg, ahora],
	);

	const ocultasPorHorario = todosLosGrupos.length - groups.length;

	/* Solo se ofrecen como filtro los sellos que marcan algún plato */
	const sellosUtiles = useMemo(() => usableStamps(menuCfg, visible), [menuCfg, visible]);

	// Recomendados: los primeros productos con foto, uno por categoría primero
	const featured = useMemo(() => {
		if (!theme.showFeatured || !theme.showImages) return [];
		const withPhoto = visible.filter(product => product.image);
		const seen = new Set();
		const first = [];
		const rest = [];
		withPhoto.forEach(product => {
			const key = product.category.name;
			if (!seen.has(key)) {
				seen.add(key);
				first.push(product);
			} else {
				rest.push(product);
			}
		});
		return [...first, ...rest].slice(0, 10);
	}, [visible, theme.showFeatured, theme.showImages]);

	/* reloj: solo corre si hay horarios configurados */
	useEffect(() => {
		if (!menuCfg.schedule || !menuCfg.schedule.enabled) return undefined;
		const id = setInterval(() => setAhora(new Date()), 60000);
		return () => clearInterval(id);
	}, [menuCfg.schedule]);

	// Aparición suave de secciones y tarjetas
	useReveal([groups, featured, loading]);

	// Resalta la categoría de la sección que se está viendo
	useEffect(() => {
		const observer = new IntersectionObserver(
			entries => {
				if (clickScroll.current) return;
				const visibleEntry = entries
					.filter(entry => entry.isIntersecting)
					.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
				if (visibleEntry) setActive(visibleEntry.target.id);
			},
			{ rootMargin: '-140px 0px -65% 0px', threshold: 0 },
		);

		Object.values(sectionRefs.current).forEach(node => {
			if (node) observer.observe(node);
		});
		return () => observer.disconnect();
	}, [groups]);

	function goTo(key) {
		setActive(key);
		if (key === 'all') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
			return;
		}
		const node = sectionRefs.current[key];
		if (!node) return;
		clickScroll.current = true;
		const top = node.getBoundingClientRect().top + window.scrollY - 124;
		window.scrollTo({ top, behavior: 'smooth' });
		setTimeout(() => {
			clickScroll.current = false;
		}, 700);
	}

	if (loading) return <Loader />;

	if (error) {
		return (
			<div className="mdx-error">
				<div className="mdx-error__icon">!</div>
				<h2>No pudimos cargar el menú</h2>
				<p>{error}</p>
			</div>
		);
	}

	const onAdd = ENABLE_ORDER ? cart.add : null;

	/* Vista de productos elegida en el admin: mixed | grid | list */
	const vista = menuCfg.configured ? menuCfg.products.view : 'mixed';

	/* Estilo de toda la carta: classic (el de siempre) | delivery */
	const estilo = menuCfg.configured ? menuCfg.menuStyle : 'classic';

	return (
		<div
			className={`mdx-app mdx-app--${theme.layout} mdx-app--view-${vista} mdx-app--style-${estilo}`}
			data-mdx-view={vista}
			data-mdx-style={estilo}
			data-mdx-desc={menuCfg.products.description}
		>
			<Hero
				theme={theme}
				commerce={commerceView}
				menuCfg={menuCfg}
				dark={dark}
				onToggleDark={toggle}
				stats={{ products: visible.length, categories: groupByCategory(visible, categories).length }}
			/>

			{menuCfg.configured && menuCfg.welcomeMessage ? (
				<p className="mdx-welcome">{menuCfg.welcomeMessage}</p>
			) : null}

			<div className={`mdx-bar ${scrolled ? 'is-stuck' : ''}`}>
				<div className="mdx-bar__inner">
					<div className="mdx-bar__top">
						<BrandBar theme={theme} commerce={commerceView} show={scrolled} />
						<SearchBar value={search} onChange={setSearch} />
					</div>
					<CategoryNav groups={groups} active={active} onSelect={goTo} />

					{sellosUtiles.length ? (
						<div className="mdx-sellos">
							<button
								type="button"
								className={`mdx-sello ${!selloFiltro ? 'is-active' : ''}`}
								onClick={() => setSelloFiltro(null)}
							>
								Todos
							</button>
							{sellosUtiles.map(s => (
								<button
									type="button"
									key={s.name}
									className={`mdx-sello ${selloFiltro === s.name ? 'is-active' : ''}`}
									style={
										selloFiltro === s.name
											? { background: s.color || undefined, borderColor: s.color || undefined }
											: { borderColor: s.color || undefined, color: s.color || undefined }
									}
									onClick={() => setSelloFiltro(selloFiltro === s.name ? null : s.name)}
								>
									{s.name}
								</button>
							))}
						</div>
					) : null}
				</div>
			</div>

			<main className="mdx-main">
				{ocultasPorHorario > 0 ? (
					<p className="mdx-horario">
						{ocultasPorHorario === 1
							? 'Hay 1 sección que se sirve en otro horario.'
							: `Hay ${ocultasPorHorario} secciones que se sirven en otro horario.`}
					</p>
				) : null}

				{!search && featured.length > 2 ? (
					<Featured products={featured} theme={theme} onOpen={setSelected} />
				) : null}

				{groups.length === 0 ? (
					<div className="mdx-empty">
						{selloFiltro ? (
							<>
								<p>Ningún plato tiene la etiqueta “{selloFiltro}”.</p>
								<button
									type="button"
									className="mdx-btn mdx-btn--ghost"
									onClick={() => setSelloFiltro(null)}
								>
									Ver toda la carta
								</button>
							</>
						) : (
							<>
								<p>
									{search
										? `No encontramos nada con “${search}”.`
										: 'Ahora mismo no hay secciones disponibles. Vuelve más tarde.'}
								</p>
								{search ? (
									<button
										type="button"
										className="mdx-btn mdx-btn--ghost"
										onClick={() => setSearch('')}
									>
										Limpiar búsqueda
									</button>
								) : null}
							</>
						)}
					</div>
				) : (
					groups.map(group => {
						const key = slugify(group.name);
						return (
							<section
								className="mdx-section"
								key={group.name}
								id={key}
								ref={node => {
									sectionRefs.current[key] = node;
								}}
							>
								<div className="mdx-section__head" data-reveal>
									<h2>{group.name}</h2>
									<span>{group.items.length}</span>
									{categorySchedule(menuCfg, group.name) ? (
										<em className="mdx-section__hora">
											{categorySchedule(menuCfg, group.name).from || '00:00'}
											{' a '}
											{categorySchedule(menuCfg, group.name).to || '23:59'}
										</em>
									) : null}
								</div>
								<div className={`mdx-grid mdx-grid--${vista}`}>
									{group.items.map((product, index) => (
										<ProductCard
											key={product.id}
											product={product}
											theme={theme}
											menuCfg={menuCfg}
											index={index}
											onOpen={setSelected}
											onAdd={onAdd}
										/>
									))}
								</div>
							</section>
						);
					})
				)}
			</main>

			<SocialBar menuCfg={menuCfg} />

			<footer className="mdx-footer">
				<strong>{commerceView.name || 'Menú digital'}</strong>
				<span>Menú digital · Maki</span>
			</footer>

			<ProductModal
				product={selected}
				theme={theme}
				menuCfg={menuCfg}
				onClose={() => setSelected(null)}
				onAdd={onAdd}
			/>
			{ENABLE_ORDER ? (
				<CartBar cart={cart} theme={theme} commerce={commerceView} menuCfg={menuCfg} />
			) : null}
			{editMode ? <ThemePanel theme={theme} update={update} reset={reset} /> : null}
		</div>
	);
}