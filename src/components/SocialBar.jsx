/* =====================================================================
 * src/components/SocialBar.jsx
 * ---------------------------------------------------------------------
 * Íconos de las redes configuradas en el admin. Al tocar uno se abre su
 * código QR para escanearlo con otro teléfono. El QR se genera aquí
 * mismo (utils/qr-mini), sin pedirle nada a ningún servicio externo.
 * ===================================================================== */
import { useState } from 'react';
import { qrDataUri } from '../utils/qr-mini';

const ICONOS = {
	facebook: (
		<svg viewBox="0 0 24 24" width="18" height="18">
			<path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5h1.65V3.63C16.4 3.56 15.6 3.5 14.66 3.5c-1.96 0-3.3 1.2-3.3 3.4v1.99H8.65V12h2.71v9h2.14z" />
		</svg>
	),
	instagram: (
		<svg viewBox="0 0 24 24" width="18" height="18">
			<path fill="currentColor" d="M12 2.9c2.96 0 3.31.01 4.48.06 1.08.05 1.67.23 2.06.38.52.2.89.44 1.28.83.39.39.63.76.83 1.28.15.39.33.98.38 2.06.05 1.17.06 1.52.06 4.49s-.01 3.32-.06 4.49c-.05 1.08-.23 1.67-.38 2.06-.2.52-.44.89-.83 1.28-.39.39-.76.63-1.28.83-.39.15-.98.33-2.06.38-1.17.05-1.52.06-4.48.06s-3.31-.01-4.48-.06c-1.08-.05-1.67-.23-2.06-.38a3.5 3.5 0 0 1-1.28-.83 3.5 3.5 0 0 1-.83-1.28c-.15-.39-.33-.98-.38-2.06C2.91 15.32 2.9 14.97 2.9 12s.01-3.32.06-4.49c.05-1.08.23-1.67.38-2.06.2-.52.44-.89.83-1.28.39-.39.76-.63 1.28-.83.39-.15.98-.33 2.06-.38C8.69 2.91 9.04 2.9 12 2.9zm0 3.78a5.32 5.32 0 1 0 0 10.64 5.32 5.32 0 0 0 0-10.64zm0 8.77a3.45 3.45 0 1 1 0-6.9 3.45 3.45 0 0 1 0 6.9zm6.77-8.98a1.24 1.24 0 1 1-2.49 0 1.24 1.24 0 0 1 2.49 0z" />
		</svg>
	),
	twitter: (
		<svg viewBox="0 0 24 24" width="18" height="18">
			<path fill="currentColor" d="M17.3 3h3.3l-7.2 8.2L21.8 21h-6.6l-5.2-6.6L4.1 21H.8l7.7-8.8L.5 3h6.8l4.7 6.1L17.3 3zm-1.2 16h1.8L6.9 4.8H5L16.1 19z" />
		</svg>
	),
	tiktok: (
		<svg viewBox="0 0 24 24" width="18" height="18">
			<path fill="currentColor" d="M16.1 2h-2.9v13.1a2.3 2.3 0 1 1-2.3-2.3c.22 0 .43.03.63.09V9.9a5.4 5.4 0 0 0-.63-.04 5.3 5.3 0 1 0 5.3 5.3V8.6c.95.7 2.1 1.1 3.3 1.12V6.77a3.86 3.86 0 0 1-3.4-3.77V2z" />
		</svg>
	),
};

export default function SocialBar({ menuCfg }) {
	const [abierta, setAbierta] = useState(null);

	if (!menuCfg || !menuCfg.social || !menuCfg.social.length) return null;

	return (
		<>
			<section className="mdx-social">
				<p className="mdx-social__title">Síguenos</p>
				<div className="mdx-social__row">
					{menuCfg.social.map(red => (
						<button
							type="button"
							key={red.code}
							className="mdx-social__btn"
							style={{ background: red.color }}
							title={red.name}
							aria-label={red.name}
							onClick={() => setAbierta(red)}
						>
							{ICONOS[red.code] || ICONOS.facebook}
						</button>
					))}
				</div>
				<p className="mdx-social__hint">Toca un ícono para ver su código QR</p>
			</section>

			{abierta ? (
				<div className="mdx-qr" onClick={() => setAbierta(null)}>
					<div className="mdx-qr__card" onClick={e => e.stopPropagation()}>
						<button
							type="button"
							className="mdx-qr__close"
							onClick={() => setAbierta(null)}
							aria-label="Cerrar"
						>
							×
						</button>
						<span className="mdx-qr__ico" style={{ background: abierta.color }}>
							{ICONOS[abierta.code] || ICONOS.facebook}
						</span>
						<strong>{abierta.name}</strong>
						<img
							className="mdx-qr__img"
							src={qrDataUri(abierta.url, { margen: 2 })}
							alt={`Código QR de ${abierta.name}`}
						/>
						<p className="mdx-qr__url">{abierta.url}</p>
						<a
							className="mdx-btn mdx-btn--block"
							href={abierta.url}
							target="_blank"
							rel="noopener noreferrer"
						>
							Abrir {abierta.name}
						</a>
					</div>
				</div>
			) : null}
		</>
	);
}