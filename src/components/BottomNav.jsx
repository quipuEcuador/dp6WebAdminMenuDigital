/* =====================================================================
 * src/components/BottomNav.jsx
 * ---------------------------------------------------------------------
 * Barra inferior del menú. Las secciones salen de la pestaña
 * "Navegación" del admin: solo se pintan las que están activas.
 * Si no hay configuración, el componente no se dibuja.
 * ===================================================================== */

const ICONOS = {
	menu: (
		<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
			<path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
		</svg>
	),
	orders: (
		<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
			<path d="M6 7h12l-1 12H7L6 7z" strokeLinejoin="round" />
			<path d="M9 7a3 3 0 0 1 6 0" strokeLinecap="round" />
		</svg>
	),
	promos: (
		<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
			<path d="M12 4l2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1L4.5 9.5l5.2-.8L12 4z" strokeLinejoin="round" />
		</svg>
	),
	account: (
		<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
			<circle cx="12" cy="9" r="3.2" />
			<path d="M5.5 19.5c.7-3.2 3.3-5 6.5-5s5.8 1.8 6.5 5" strokeLinecap="round" />
		</svg>
	),
};

export default function BottomNav({ menuCfg, active = 'menu', onSelect, cart }) {
	if (!menuCfg || !menuCfg.configured) return null;

	const items = (menuCfg.navigation || []).filter(n => n && n.active);
	if (items.length < 2) return null;

	return (
		<nav className="mdx-bottomnav">
			{items.map((item) => {
				const esPedidos = item.code === 'orders';
				const cantidad = esPedidos && cart ? cart.count : 0;
				return (
					<button
						type="button"
						key={item.code}
						className={`mdx-bottomnav__item ${active === item.code ? 'is-active' : ''}`}
						onClick={() => onSelect && onSelect(item.code)}
					>
						<span className="mdx-bottomnav__icon">
							{ICONOS[item.code] || ICONOS.menu}
							{cantidad > 0 ? <em className="mdx-bottomnav__badge">{cantidad}</em> : null}
						</span>
						<span className="mdx-bottomnav__label">{item.name}</span>
					</button>
				);
			})}
		</nav>
	);
}