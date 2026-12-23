import { useMemo, useState } from 'react';
import { formatMoney, getPrice } from '../utils/price';

/* Etiquetas y tipo de cada dato del cliente (pestaña "Registro de
   clientes" del admin). Si el admin manda un código que no está aquí,
   se dibuja como texto normal con el nombre que venga. */
const CAMPOS = {
	name: { label: 'Nombre', type: 'text', placeholder: 'Tu nombre' },
	phone: { label: 'Teléfono', type: 'tel', placeholder: '0990000000' },
	email: { label: 'Correo', type: 'email', placeholder: 'correo@ejemplo.com' },
	table: { label: 'Número de mesa', type: 'text', placeholder: 'Ej: 12' },
	notes: { label: 'Observaciones', type: 'text', placeholder: 'Algo que debamos saber' },
};

export default function CartBar({ cart, theme, commerce, menuCfg }) {
	const [open, setOpen] = useState(false);
	const [datos, setDatos] = useState({});
	const [tocado, setTocado] = useState(false);

	/* Campos que el comercio decidió mostrar. Sin configuración, la lista
	   queda vacía y el carrito funciona igual que antes. */
	const campos = useMemo(() => {
		if (!menuCfg || !menuCfg.configured) return [];
		return (menuCfg.registerFields || [])
			.filter(f => f && f.visible)
			.map(f => ({
				code: f.code,
				required: !!f.required,
				label: f.name || (CAMPOS[f.code] && CAMPOS[f.code].label) || f.code,
				type: (CAMPOS[f.code] && CAMPOS[f.code].type) || 'text',
				placeholder: (CAMPOS[f.code] && CAMPOS[f.code].placeholder) || '',
			}));
	}, [menuCfg]);

	const faltantes = campos.filter(f => f.required && !String(datos[f.code] || '').trim());

	if (!cart.count) return null;

	function buildMessage() {
		const lines = [theme.orderMessage || 'Hola, quiero hacer un pedido:', ''];
		cart.items.forEach(item => {
			lines.push(
				`• ${item.quantity} x ${item.product.name} — ${formatMoney(
					getPrice(item.product) * item.quantity,
				)}`,
			);
			if (item.note) lines.push(`   (${item.note})`);
		});
		lines.push('', `TOTAL: ${formatMoney(cart.total)}`);

		/* Datos del cliente configurados en el admin */
		const conValor = campos.filter(f => String(datos[f.code] || '').trim());
		if (conValor.length) {
			lines.push('', '— Mis datos —');
			conValor.forEach(f => lines.push(`${f.label}: ${String(datos[f.code]).trim()}`));
		}

		if (commerce && commerce.name) lines.push('', `— ${commerce.name}`);
		return lines.join('\n');
	}

	function send() {
		if (faltantes.length) {
			setTocado(true);
			return;
		}
		const phone = (theme.whatsapp || (commerce && commerce.whatsappNumber) || '').replace(/\D/g, '');
		const text = encodeURIComponent(buildMessage());
		const url = phone
			? `https://wa.me/${phone}?text=${text}`
			: `https://wa.me/?text=${text}`;
		window.open(url, '_blank', 'noopener');
	}

	return (
		<>
			{open ? (
				<div className="mdx-sheet" onClick={() => setOpen(false)}>
					<div className="mdx-sheet__card" onClick={event => event.stopPropagation()}>
						<div className="mdx-sheet__head">
							<strong>Tu pedido</strong>
							<button type="button" onClick={() => setOpen(false)}>
								×
							</button>
						</div>
						<div className="mdx-sheet__list">
							{cart.items.map(item => (
								<div className="mdx-sheet__row" key={`${item.product.id}-${item.note}`}>
									<div>
										<p>{item.product.name}</p>
										{item.note ? <small>{item.note}</small> : null}
									</div>
									<div className="mdx-stepper mdx-stepper--sm">
										<button
											type="button"
											onClick={() => cart.setQuantity(item.product.id, item.quantity - 1)}
										>
											−
										</button>
										<span>{item.quantity}</span>
										<button
											type="button"
											onClick={() => cart.setQuantity(item.product.id, item.quantity + 1)}
										>
											+
										</button>
									</div>
									<strong>{formatMoney(getPrice(item.product) * item.quantity)}</strong>
								</div>
							))}
						</div>

						{/* ---- Registro de clientes (configurado en el admin) ---- */}
						{campos.length ? (
							<div className="mdx-sheet__form">
								<p className="mdx-sheet__formTitle">Tus datos</p>
								{campos.map(f => {
									const valor = datos[f.code] || '';
									const falta = tocado && f.required && !String(valor).trim();
									return (
										<label className="mdx-field" key={f.code}>
											<span>
												{f.label}
												{f.required ? <i className="mdx-req">*</i> : null}
											</span>
											<input
												className={`mdx-input ${falta ? 'is-error' : ''}`}
												type={f.type}
												value={valor}
												placeholder={f.placeholder}
												onChange={e =>
													setDatos(d => ({ ...d, [f.code]: e.target.value }))
												}
											/>
										</label>
									);
								})}
								{tocado && faltantes.length ? (
									<p className="mdx-sheet__error">
										Completa los campos marcados con *
									</p>
								) : null}
							</div>
						) : null}

						<div className="mdx-sheet__foot">
							<button type="button" className="mdx-link" onClick={cart.clear}>
								Vaciar
							</button>
							<strong>{formatMoney(cart.total)}</strong>
						</div>
						<button type="button" className="mdx-btn mdx-btn--block" onClick={send}>
							Enviar pedido por WhatsApp
						</button>
					</div>
				</div>
			) : null}

			<button type="button" className="mdx-cartbar" onClick={() => setOpen(true)}>
				<span className="mdx-cartbar__badge">{cart.count}</span>
				<span>Ver pedido</span>
				<strong>{formatMoney(cart.total)}</strong>
			</button>
		</>
	);
}