import { useRef } from 'react';
import { formatMoney, getPrice } from '../utils/price';
import { descriptionLines, stampsForProduct } from '../config/menu-settings';

export default function ProductCard({ product, theme, menuCfg, onOpen, onAdd, index = 0 }) {
	const price = getPrice(product);
	const agotado = theme.showStock && product.stock <= 0;
	const innerRef = useRef(null);

	/* ---------------------------------------------------------------
	   Opciones de la pestaña "Productos" del admin.
	   Si el comercio no configuró nada, cfg === null y la tarjeta se
	   comporta EXACTAMENTE como antes.
	   --------------------------------------------------------------- */
	const cfg = menuCfg && menuCfg.configured ? menuCfg : null;
	const vista = cfg ? cfg.products.view : 'mixed';
	const esDelivery = !!cfg && cfg.menuStyle === 'delivery';
	const lineas = cfg ? descriptionLines(cfg) : null;
	const alinearPrecio = cfg
		? { left: 'flex-start', center: 'center', right: 'flex-end' }[cfg.products.price]
		: null;
	const sellos = cfg ? stampsForProduct(cfg, product) : [];
	const unidadNegrilla = cfg
		? cfg.products.unitName === 'boldAlways'
			|| (cfg.products.unitName === 'boldGrid' && vista !== 'list')
		: false;

	/* "Sin descripción" la oculta; 1 o 2 líneas la recortan */
	const mostrarDesc = product.description && (lineas === null || lineas > 0);
	const estiloDesc = lineas
		? {
			display: '-webkit-box',
			WebkitLineClamp: lineas,
			WebkitBoxOrient: 'vertical',
			overflow: 'hidden',
		}
		: undefined;

	// Inclinación 3D siguiendo al cursor (se escribe directo al DOM, sin re-render)
	function handleMove(event) {
		const node = innerRef.current;
		if (!node || window.matchMedia('(hover: none)').matches) return;
		const box = node.getBoundingClientRect();
		const px = (event.clientX - box.left) / box.width - 0.5;
		const py = (event.clientY - box.top) / box.height - 0.5;
		node.style.setProperty('--ry', `${px * 13}deg`);
		node.style.setProperty('--rx', `${-py * 13}deg`);
		node.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
		node.style.setProperty('--my', `${(py + 0.5) * 100}%`);
	}

	function handleLeave() {
		const node = innerRef.current;
		if (!node) return;
		node.style.setProperty('--ry', '0deg');
		node.style.setProperty('--rx', '0deg');
	}

	return (
		<article
			className={`mdx-card mdx-card--${vista} ${agotado ? 'is-out' : ''}`}
			data-reveal
			data-mdx-view={vista}
			style={{ '--i': index % 12 }}
			onPointerMove={handleMove}
			onPointerLeave={handleLeave}
			onClick={() => onOpen(product)}
		>
			<div className="mdx-card__inner" ref={innerRef}>
				<span className="mdx-card__glow" />

				{theme.showImages ? (
					<div className="mdx-card__media">
						{product.image ? (
							<img src={product.image} alt={product.name} loading="lazy" />
						) : (
							<div className="mdx-card__placeholder">
								<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.3">
									<path d="M3 17l5.5-6 4 4.5L16 12l5 5" strokeLinecap="round" strokeLinejoin="round" />
									<rect x="3" y="4" width="18" height="16" rx="3" />
								</svg>
							</div>
						)}
						{agotado ? <span className="mdx-card__out">Agotado</span> : null}
					</div>
				) : null}

				<div className="mdx-card__body">
					<h3 className="mdx-card__title">{product.name}</h3>
					{mostrarDesc ? (
						<p className="mdx-card__desc" style={estiloDesc}>
							{product.description}
						</p>
					) : null}

					{/* Sellos: solo los que le tocan a ESTE plato según las
					    palabras clave de la pestaña Sellos del admin. */}
					{sellos.length ? (
						<div className="mdx-card__stamps">
							{sellos.map(s => (
								<span
									className="mdx-stamp"
									key={s.name}
									style={s.color ? { background: s.color } : undefined}
								>
									{s.name}
								</span>
							))}
						</div>
					) : null}

					<div className="mdx-card__foot">
						<div
							className="mdx-card__meta"
							style={alinearPrecio ? { justifyContent: alinearPrecio } : undefined}
						>
							{theme.showPrices ? (
								<span className="mdx-card__price">{formatMoney(price)}</span>
							) : null}
							{product.unit ? (
								<span
									className="mdx-card__unit"
									style={unidadNegrilla ? { fontWeight: 700 } : undefined}
								>
									{product.unit}
								</span>
							) : null}
							{theme.showCodes && product.code ? (
								<span className="mdx-card__code">{product.code}</span>
							) : null}
						</div>

						{onAdd && !agotado ? (
							<button
								type="button"
								className={`mdx-add ${esDelivery ? 'mdx-add--wide' : ''}`}
								aria-label={`Agregar ${product.name}`}
								onClick={event => {
									event.stopPropagation();
									onAdd(product, 1);
								}}
							>
								{esDelivery ? (
									'AGREGAR'
								) : (
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
										<path d="M12 5v14M5 12h14" />
									</svg>
								)}
							</button>
						) : null}
					</div>
				</div>
			</div>
		</article>
	);
}